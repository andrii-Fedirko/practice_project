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

  const { data, error } = await supabase
    .from("movies")
    .insert(movieInput)
    .select("id, title, genre, status, review")
    .single();

  if (error) {
    throw new Error(`Could not save movie to Supabase: ${error.message}`);
  }

  return new Movie(data);
}

export async function getMovies() {
  if (!supabase) {
    return getMoviesLocally();
  }

  const { data, error } = await supabase
    .from("movies")
    .select("id, title, genre, status, review");

  if (error) {
    throw new Error(`Could not load movies from Supabase: ${error.message}`);
  }

  return data.map((movie) => new Movie(movie));
}

export async function updateMovie(id, movieInput) {
  if (!supabase) {
    return updateMovieLocally(id, movieInput);
  }

  const { data, error } = await supabase
    .from("movies")
    .update(movieInput)
    .eq("id", id)
    .select("id, title, genre, status, review")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update movie in Supabase: ${error.message}`);
  }

  return data ? new Movie(data) : null;
}

export async function deleteMovie(id) {
  if (!supabase) {
    return deleteMovieLocally(id);
  }

  const { data, error } = await supabase
    .from("movies")
    .delete()
    .eq("id", id)
    .select("id, title, genre, status, review")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not delete movie from Supabase: ${error.message}`);
  }

  return data ? new Movie(data) : null;
}
