import "dotenv/config";
import express from "express";
import cors from "cors";
import {
  createMovie,
  deleteMovie,
  getMovies,
  updateMovie,
} from "./repositories/movieRepository.js";
import { isSupabaseConfigured } from "./supabaseClient.js";
import {
  normalizeMovieInput,
  validateMovieInput,
} from "./validation/movieInput.js";
import { analyzeReview } from "./services/aiService.js";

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

// Основний робочий маршрут AI-1 для аналізу відгуку (Кроки 6-7)
app.post("/api/ai/analyze-review", async (req, res) => {
  try {
    const { reviewText } = req.body;
    const result = await analyzeReview(reviewText);
    return res.json(result);
  } catch (error) {
    console.error("AI analyze-review error:", error.message);

    const errorMessages = {
      EMPTY_INPUT: "Введіть текст відгуку для аналізу.",
      AI_TIMEOUT: "Модель відповідає занадто довго. Спробуйте ще раз.",
      AI_INVALID_JSON: "AI повернув некоректні дані. Спробуйте ще раз.",
      AI_UNAVAILABLE: "AI-функція тимчасово недоступна, спробуйте пізніше.",
    };

    const status = error.message === "EMPTY_INPUT" ? 400 : 503;
    return res.status(status).json({
      error: errorMessages[error.message] || errorMessages.AI_UNAVAILABLE,
    });
  }
});

app.get("/api/movies", async (req, res) => {
  try {
    const movies = await getMovies();
    return res.json(movies);
  } catch (error) {
    console.error("Could not load movies:", error);
    return res.status(500).json({ error: error.message });
  }
});

app.post("/api/movies", async (req, res) => {
  const validationError = validateMovieInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const movieInput = normalizeMovieInput(req.body);

  try {
    const movie = await createMovie(movieInput);
    return res.status(201).json(movie);
  } catch (error) {
    console.error("Could not create movie:", error);
    return res.status(500).json({ error: error.message });
  }
});

app.put("/api/movies/:id", async (req, res) => {
  const validationError = validateMovieInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const movieInput = normalizeMovieInput(req.body);

  try {
    const movie = await updateMovie(req.params.id, movieInput);
    if (!movie) {
      return res.status(404).json({ error: "Фільм або серіал не знайдено." });
    }
    return res.json(movie);
  } catch (error) {
    console.error("Could not update movie:", error);
    return res.status(500).json({ error: error.message });
  }
});

app.delete("/api/movies/:id", async (req, res) => {
  try {
    const movie = await deleteMovie(req.params.id);
    if (!movie) {
      return res.status(404).json({ error: "Фільм або серіал не знайдено." });
    }
    return res.json(movie);
  } catch (error) {
    console.error("Could not delete movie:", error);
    return res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});