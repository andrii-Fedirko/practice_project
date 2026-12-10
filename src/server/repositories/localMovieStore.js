import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Movie } from "../models/Movie.js";

const storageFilePath = fileURLToPath(
  new URL("../data/movies.json", import.meta.url)
);
let writeQueue = Promise.resolve();

async function persistMovie(movieInput) {
  await mkdir(dirname(storageFilePath), { recursive: true });

  let movies = [];
  try {
    movies = JSON.parse(await readFile(storageFilePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new Error(`Could not read local movie storage: ${error.message}`);
    }
  }

  if (!Array.isArray(movies)) {
    throw new Error("Local movie storage must contain a JSON array.");
  }

  const movie = new Movie({ id: randomUUID(), ...movieInput });
  movies.push(movie);

  try {
    await writeFile(storageFilePath, JSON.stringify(movies, null, 2), "utf8");
  } catch (error) {
    throw new Error(`Could not save movie locally: ${error.message}`);
  }

  return movie;
}

export function saveMovieLocally(movieInput) {
  const pendingWrite = writeQueue.then(() => persistMovie(movieInput));
  writeQueue = pendingWrite.then(
    () => undefined,
    () => undefined
  );
  return pendingWrite;
}

export async function getMoviesLocally() {
  let movies;
  try {
    movies = JSON.parse(await readFile(storageFilePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw new Error(`Could not read local movie storage: ${error.message}`);
  }

  if (!Array.isArray(movies)) {
    throw new Error("Local movie storage must contain a JSON array.");
  }

  return movies.map((movie) => new Movie(movie));
}
