import { Movie } from "../models/Movie.js";
import { supabase } from "../supabaseClient.js";

export async function getMovies() {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) in src/server/.env."
    );
  }

  const { data, error } = await supabase
    .from("movies")
    .select("id, title, genre, status, review");

  if (error) {
    throw new Error(`Could not load movies from Supabase: ${error.message}`);
  }

  return data.map((movie) => new Movie(movie));
}
