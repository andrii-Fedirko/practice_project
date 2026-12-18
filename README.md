# WatchLog

WatchLog is a movie and TV-series tracker that helps viewers organize their
watchlist, save reviews, and choose something to watch tonight.

![Main screen](docs/screenshots/main.png)

## Features

- Full CRUD for movies and TV series, including title, genre, watch status,
  and review.
- Filter the collection by watch status.
- **AI-1 - Review analysis:** assess a review from 1 to 5 and classify its mood
  as positive, neutral, or negative.
- **AI-2 - RAG search:** ask questions about saved movies and reviews using
  vector embeddings and retrieval-augmented generation.
- **AI-3 - Evening agent:** request a movie recommendation for the evening;
  the agent reads the collection and can update a selected record's status.

## Tech stack

- **Frontend:** React 19, Vite, JavaScript
- **Backend:** Node.js, Express 5, Zod
- **Database:** PostgreSQL with pgvector for RAG embeddings; Supabase is
  supported, while a local `movies.json` store is used by default
- **AI:** Ollama with `qwen3:4b-instruct` for chat and
  `embeddinggemma` for embeddings
- **Testing:** Node.js built-in test runner

## How to run

### Prerequisites

- Node.js
- Ollama, with both models installed:

```powershell
ollama pull qwen3:4b-instruct
ollama pull embeddinggemma
```

For RAG, start PostgreSQL with pgvector and create the vector table:

```powershell
docker run --name ragdb `
  -e POSTGRES_USER=raguser `
  -e POSTGRES_PASSWORD=replace-with-a-local-password `
  -e POSTGRES_DB=ragdb `
  -p 5433:5432 `
  -d pgvector/pgvector:pg16

docker exec -it ragdb psql -U raguser -d ragdb `
  -c "CREATE EXTENSION IF NOT EXISTS vector;"

docker exec -it ragdb psql -U raguser -d ragdb `
  -c "CREATE TABLE IF NOT EXISTS record_embeddings (record_id text PRIMARY KEY, content text NOT NULL, embedding vector(768) NOT NULL);"
```

Copy `src/server/.env.example` to `src/server/.env` and set the values needed
by your environment. The server uses `RAG_DATABASE_URL` for pgvector,
`OLLAMA_ENDPOINT` for Ollama, and `OLLAMA_CHAT_MODEL` and
`OLLAMA_EMBEDDING_MODEL` for model selection. Supabase variables are optional
when using the local JSON store.

### Install dependencies

From the project root, install the shared PostgreSQL/pgvector dependencies:

```powershell
npm install
```

Then install the server dependencies:

```powershell
Set-Location .\src\server
npm install
```

Install the client dependencies in a separate terminal:

```powershell
Set-Location .\src\client
npm install
```

### Start the server

From `src/server`:

```powershell
npm run dev
```

The API runs at `http://localhost:5000`.

### Start the client

From `src/client`, in a second terminal:

```powershell
npm run dev
```

Open the URL printed by Vite.

## Tests

Run the server tests:

```powershell
Set-Location .\src\server
npm test
```

Run the client tests:

```powershell
Set-Location .\src\client
npm test
```

## What I learned

- Integrating local AI services requires explicit timeouts, retries, input
  limits, and clear fallback behavior so the application remains usable when
  Ollama is unavailable.
- Prompt injection protection and safe handling of user data are essential
  when combining LLM output with retrieval context and tool calls.
- AI behavior should be evaluated with repeatable test cases and telemetry,
  not judged only by a successful demo response.

## Author

Andrii Fedirko

- [GitHub](https://github.com/andrii-Fedirko)
- [Portfolio](https://andrii-fedirko.github.io)
