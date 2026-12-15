import pg from "pg";
import pgvector from "pgvector";

const { Pool } = pg;
let pool;

function getPool() {
  const connectionString = process.env.RAG_DATABASE_URL;
  if (!connectionString) {
    throw new Error("RAG_DATABASE_URL is not configured.");
  }

  if (!pool) {
    pool = new Pool({ connectionString });
  }

  return pool;
}

export function buildMovieFragment(movie) {
  return [
    `Title: ${movie.title || ""}`,
    `Genre: ${movie.genre || ""}`,
    `Status: ${movie.status || ""}`,
    `Review: ${movie.review || ""}`,
  ].join("\n");
}

export async function saveEmbedding(recordId, content, vector) {
  await getPool().query(
    `INSERT INTO record_embeddings (record_id, content, embedding)
     VALUES ($1, $2, $3)
     ON CONFLICT (record_id) DO UPDATE
     SET content = EXCLUDED.content, embedding = EXCLUDED.embedding`,
    [String(recordId), content, pgvector.toSql(vector)]
  );
}

export async function deleteEmbedding(recordId) {
  await getPool().query(
    "DELETE FROM record_embeddings WHERE record_id = $1",
    [String(recordId)]
  );
}

export async function searchSimilar(questionVector, k = 3) {
  if (!Number.isInteger(k) || k < 1) {
    throw new Error("Search result limit must be a positive integer.");
  }

  const { rows } = await getPool().query(
    `SELECT record_id, content, embedding <=> $1 AS distance
     FROM record_embeddings
     ORDER BY embedding <=> $1
     LIMIT $2`,
    [pgvector.toSql(questionVector), k]
  );

  return rows.map((row) => {
    const distance = Number(row.distance);
    return {
      record_id: row.record_id,
      content: row.content,
      distance,
      similarity: 1 - distance,
    };
  });
}
