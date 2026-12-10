import express from "express";
import cors from "cors";
import { getMovies } from "./repositories/movieRepository.js";
import { isSupabaseConfigured } from "./supabaseClient.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    project: "WatchLog",
    databaseConfigured: isSupabaseConfigured,
  });
});

app.get("/api/movies", async (req, res) => {
  if (!isSupabaseConfigured) {
    return res.status(503).json({
      error:
        "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) in src/server/.env.",
    });
  }

  try {
    const movies = await getMovies();
    res.json(movies);
  } catch (error) {
    console.error("Could not load movies:", error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});