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
import {
  saveMovieEmbedding,
  saveMovieEmbeddingSafely,
  deleteMovieEmbeddingSafely,
} from "./services/movieIndexingService.js";
import { answerQuestion } from "./services/ragService.js";
import { runAiAgent } from "./services/aiAgentService.js";
import {
  AI_LONG_INPUT_LIMIT,
  AI_SHORT_INPUT_LIMIT,
  createAiRateLimiter,
  exceedsTextLimit,
} from "./services/aiLimits.js";
import { runAi1Evaluation } from "./services/aiEvaluation.js";

const app = express();
const PORT = process.env.PORT || 5000;
const AI_UNAVAILABLE_MESSAGE =
  "AI-функція тимчасово недоступна, спробуйте пізніше.";

function logAiFailure(route, error) {
  console.error("AI endpoint failed", {
    route,
    errorCode: error?.code || error?.name || "unknown",
  });
}

app.use(cors());
app.use(express.json());
app.use("/api/ai", createAiRateLimiter());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    project: "WatchLog",
    databaseConfigured: isSupabaseConfigured,
  });
});

app.post("/api/ai/eval", async (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({ error: "Маршрут недоступний." });
  }

  try {
    const report = await runAi1Evaluation(analyzeReview);
    return res.json(report);
  } catch (error) {
    logAiFailure("eval", error);
    return res.status(503).json({ error: AI_UNAVAILABLE_MESSAGE });
  }
});

// Основний робочий маршрут AI-1 для аналізу відгуку (Кроки 6-7)
app.post("/api/ai/analyze-review", async (req, res) => {
  if (exceedsTextLimit(req.body?.reviewText, AI_LONG_INPUT_LIMIT)) {
    return res.status(400).json({
      error: "Текст відгуку має бути не довшим за 4000 символів.",
    });
  }

  try {
    const { reviewText } = req.body;
    const result = await analyzeReview(reviewText);
    return res.json(result);
  } catch (error) {
    logAiFailure("analyze-review", error);
    const status = error.message === "EMPTY_INPUT" ? 400 : 503;
    return res.status(status).json({
      error:
        status === 400
          ? "Введіть текст відгуку для аналізу."
          : AI_UNAVAILABLE_MESSAGE,
    });
  }
});

app.post("/api/ai/reindex", async (req, res) => {
  try {
    const movies = await getMovies();
    for (const movie of movies) {
      await saveMovieEmbedding(movie);
    }

    return res.json({ indexed: movies.length });
  } catch (error) {
    logAiFailure("reindex", error);
    return res.status(503).json({ error: AI_UNAVAILABLE_MESSAGE });
  }
});

app.post("/api/ai/ask", async (req, res) => {
  if (exceedsTextLimit(req.body?.question, AI_SHORT_INPUT_LIMIT)) {
    return res.status(400).json({
      error: "Запитання має бути не довшим за 1000 символів.",
    });
  }

  try {
    const result = await answerQuestion(req.body?.question);
    return res.json(result);
  } catch (error) {
    logAiFailure("ask", error);
    const status = error.message === "EMPTY_QUESTION" ? 400 : 503;

    return res.status(status).json({
      error:
        status === 400
          ? "Введіть запитання про ваші фільми або серіали."
          : AI_UNAVAILABLE_MESSAGE,
    });
  }
});

app.post("/api/ai/agent", async (req, res) => {
  if (exceedsTextLimit(req.body?.message, AI_SHORT_INPUT_LIMIT)) {
    return res.status(400).json({
      error: "Запит до AI-агента має бути не довшим за 1000 символів.",
    });
  }

  try {
    const result = await runAiAgent(req.body?.message);
    return res.json(result);
  } catch (error) {
    logAiFailure("agent", error);
    const status = error.message === "AI_EMPTY_INPUT" ? 400 : 503;
    return res.status(status).json({
      error:
        status === 400
          ? "Введіть запит для AI-агента."
          : AI_UNAVAILABLE_MESSAGE,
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
    saveMovieEmbeddingSafely(movie);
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
    saveMovieEmbeddingSafely(movie);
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
    deleteMovieEmbeddingSafely(movie.id);
    return res.json(movie);
  } catch (error) {
    console.error("Could not delete movie:", error);
    return res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});