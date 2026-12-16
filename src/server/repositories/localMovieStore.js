import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Movie } from "../models/Movie.js";
import { demoMovies } from "../data/demoMovies.js";

const storageFilePath = fileURLToPath(
  new URL("../data/movies.json", import.meta.url)
);
let writeQueue = Promise.resolve();

async function readStoredMovies() {
  try {
    const movies = JSON.parse(await readFile(storageFilePath, "utf8"));
    if (!Array.isArray(movies)) {
      throw new Error("Local movie storage must contain a JSON array.");
    }
    return movies;
  } catch (error) {
    if (error.code === "ENOENT") {
      await writeStoredMovies(demoMovies);
      return demoMovies;
    }

    throw new Error(`Could not read local movie storage: ${error.message}`);
  }
}

async function writeStoredMovies(movies) {
  await mkdir(dirname(storageFilePath), { recursive: true });

  try {
    await writeFile(storageFilePath, JSON.stringify(movies, null, 2), "utf8");
  } catch (error) {
    throw new Error(`Could not save movie locally: ${error.message}`);
  }
}

async function persistMovie(movieInput) {
  const movies = await readStoredMovies();
  const movie = new Movie({ id: randomUUID(), ...movieInput });
  movies.push(movie);
  await writeStoredMovies(movies);

  return movie;
}

async function persistMovieUpdate(id, movieInput) {
  const movies = await readStoredMovies();
  const movieIndex = movies.findIndex(
    (movie) => String(movie.id) === id
  );
  if (movieIndex === -1) {
    return null;
  }

  const updatedMovie = new Movie({
    ...movies[movieIndex],
    ...movieInput,
    id: movies[movieIndex].id,
  });
  movies[movieIndex] = updatedMovie;
  await writeStoredMovies(movies);

  return updatedMovie;
}

async function persistMovieDelete(id) {
  const movies = await readStoredMovies();
  const movieIndex = movies.findIndex((movie) => String(movie.id) === id);
  if (movieIndex === -1) {
    return null;
  }

  const [deletedMovie] = movies.splice(movieIndex, 1);
  await writeStoredMovies(movies);

  return new Movie(deletedMovie);
}

function queueWrite(operation) {
  const pendingWrite = writeQueue.then(operation);
  writeQueue = pendingWrite.then(
    () => undefined,
    () => undefined
  );
  return pendingWrite;
}

export function saveMovieLocally(movieInput) {
  return queueWrite(() => persistMovie(movieInput));
}

export function updateMovieLocally(id, movieInput) {
  return queueWrite(() => persistMovieUpdate(id, movieInput));
}

export function deleteMovieLocally(id) {
  return queueWrite(() => persistMovieDelete(id));
}

export async function getMoviesLocally() {
  const movies = await readStoredMovies();
  return movies.map((movie) => new Movie(movie));
}
