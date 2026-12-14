import { Movie } from "../models/Movie.js";
import { supabase } from "../supabaseClient.js";
import {
  getMoviesLocally,
  saveMovieLocally,
  updateMovieLocally,
  deleteMovieLocally,
} from "./localMovieStore.js";

export async function createMovie(movieInput) {
  if (!supabase) {
    return saveMovieLocally(movieInput);
  }

  const { data: movieRecord, error: databaseError } = await supabase
    .from("movies")
    .insert(movieInput)
    .select("id, title, genre, status, review, rating, mood")
    .single();

  if (databaseError) {
    throw new Error(`Could not save movie to Supabase: ${databaseError.message}`);
  }

  return new Movie(movieRecord);
}

export async function getMovies() {
  if (!supabase) {
    return getMoviesLocally();
  }

  const { data: movieRecords, error: databaseError } = await supabase
    .from("movies")
    .select("id, title, genre, status, review, rating, mood");

  if (databaseError) {
    throw new Error(`Could not load movies from Supabase: ${databaseError.message}`);
  }

  return movieRecords.map((movieRecord) => new Movie(movieRecord));
}

export async function updateMovie(movieId, movieInput) {
  if (!supabase) {
    return updateMovieLocally(movieId, movieInput);
  }

  const { data: movieRecord, error: databaseError } = await supabase
    .from("movies")
    .update(movieInput)
    .eq("id", movieId)
    .select("id, title, genre, status, review, rating, mood")
    .maybeSingle();

  if (databaseError) {
    throw new Error(`Could not update movie in Supabase: ${databaseError.message}`);
  }

  return movieRecord ? new Movie(movieRecord) : null;
}

export async function deleteMovie(movieId) {
  if (!supabase) {
    return deleteMovieLocally(movieId);
  }

  const { data: movieRecord, error: databaseError } = await supabase
    .from("movies")
    .delete()
    .eq("id", movieId)
    .select("id, title, genre, status, review, rating, mood")
    .maybeSingle();

  if (databaseError) {
    throw new Error(`Could not delete movie from Supabase: ${databaseError.message}`);
  }

  return movieRecord ? new Movie(movieRecord) : null;
}
