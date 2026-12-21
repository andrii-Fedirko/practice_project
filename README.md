# WatchLog

WatchLog (variant 19) is a movie and TV-series tracker by Andrii Fedirko. It
helps you maintain a personal collection, keep reviews and ratings, and use
local AI to analyze reviews, search your saved notes, and choose something to
watch.

![WatchLog main screen](docs/screenshots/image.png)

## Features

- Create, view, edit, and delete movie and TV-series records with a title,
  genre, watch status, review, rating, and mood.
- Filter and sort the collection.
- **AI-1 — Review analysis:** estimate a 1–5 rating and classify review mood as
  positive, neutral, or negative.
- **AI-2 — RAG Q&A:** search saved records semantically and answer questions
  using retrieved records as context, with sources shown in the UI.
- **AI-3 — Evening agent:** recommend what to watch from your collection. The
  agent can read records and update a selected record's status when asked.

## Tech stack

- **UI:** React 19 and Vite
- **API:** Node.js and Express 5
- **AI:** local Ollama; `qwen3:4b-instruct` for chat, analysis, and agent
  requests; `embeddinggemma` for semantic-search embeddings
- **Storage:** local JSON by default or Supabase for movie records; PostgreSQL
  with pgvector for RAG embeddings
- **Tests:** Node.js built-in test runner

## Architecture

```mermaid
flowchart LR
    UI["React UI<br/>(Vite)"] --> API["Node.js / Express API"]
    API --> AIS["AI services<br/>AI-1 · AI-2 · AI-3"]
    AIS -->|"chat, analysis, agent tools"| CHAT["Local Ollama<br/>qwen3:4b-instruct"]
    AIS -->|"create/query embeddings"| EMB["Local Ollama<br/>embeddinggemma"]
    AIS -->|"similarity search / saved embeddings"| PG["PostgreSQL + pgvector<br/>(Docker, RAG)"]
    API --> REPO["Movie repository"]
    REPO -->|"default"| JSON["Local movies.json"]
    REPO -. "optional, when configured" .-> SB["Supabase<br/>(movie records)"]
```

The local Docker database is PostgreSQL with the pgvector extension and stores
RAG embeddings. Movie records use the local JSON store unless Supabase is
configured. Supabase is an optional service; this repository does not include
a Docker Compose setup for a local Supabase stack.

## AI features

| Feature | What it does | Model and data sent to the model | Limitations |
|---|---|---|---|
| **AI-1 — Review analysis** | Estimates a rating from 1 to 5 and detects positive, neutral, or negative mood. | `qwen3:4b-instruct` receives the review text (`reviewText`). | Rating and mood are subjective interpretations of free text; irony, mixed opinions, or missing context can lead to a different result than the user's intent. |
| **AI-2 — RAG search and answers** | Embeds a question, retrieves up to three similar saved records, and answers using that context. | `embeddinggemma` receives the question (with related search terms added for selected query types). `qwen3:4b-instruct` receives the question and retrieved record content: title, genre, status, and review. | Answers depend on the quality, coverage, and number of saved reviews. Retrieval may miss relevant records, and the language model can still produce unsupported or hallucinated details; check the displayed sources. |
| **AI-3 — Evening agent** | Uses the collection to suggest what to watch and can update the status of a selected record when requested. | `qwen3:4b-instruct` receives the user's request and, through tools, the current date and matching records (ID, title, genre, status, review, rating, and mood). | Recommendations are limited to available records and their data. Sparse or outdated reviews can make suggestions less useful, and model-generated explanations may be inaccurate or hallucinated. |

All models run locally through Ollama. AI results are suggestions, not guaranteed
judgments or facts.

## Installation and run

### Prerequisites

- **Node.js:** 20.19+ or 22.12+ (required by the Vite version in this project)
- **Docker:** Docker Engine/Desktop 24+
- **Git:** 2.40+
- **Ollama:** 0.40.22 or newer

From the repository root, install dependencies:

```powershell
npm install
Set-Location .\src\server
npm install
Set-Location ..\client
npm install
Set-Location ..\..
```

Pull the local Ollama models:

```powershell
ollama pull qwen3:4b-instruct
ollama pull embeddinggemma
```

Keep Ollama running while using AI features.

### Start PostgreSQL with pgvector

In PowerShell, provide a local PostgreSQL password when prompted, then start a
pgvector container. The password is not included in this README:

```powershell
$env:POSTGRES_PASSWORD = Read-Host "Enter a local PostgreSQL password"
docker run --name watchlog-rag `
  -e POSTGRES_USER=raguser `
  -e POSTGRES_PASSWORD=$env:POSTGRES_PASSWORD `
  -e POSTGRES_DB=ragdb `
  -p 5433:5432 `
  -d pgvector/pgvector:pg16
```

Create the vector extension and embeddings table:

```powershell
docker exec watchlog-rag psql -U raguser -d ragdb `
  -c "CREATE EXTENSION IF NOT EXISTS vector;"
docker exec watchlog-rag psql -U raguser -d ragdb `
  -c "CREATE TABLE IF NOT EXISTS record_embeddings (record_id text PRIMARY KEY, content text NOT NULL, embedding vector(768) NOT NULL);"
```

### Configure environment

Create `src/server/.env` locally. Set only the variables needed for your chosen
configuration; do not commit this file.

Variable names used by the server:

- `PORT`
- `OLLAMA_ENDPOINT`
- `OLLAMA_CHAT_MODEL`
- `OLLAMA_EMBEDDING_MODEL`
- `RAG_DATABASE_URL`
- `SUPABASE_URL` (optional)
- `SUPABASE_ANON_KEY` or `SUPABASE_SERVICE_ROLE_KEY` (optional)

`RAG_DATABASE_URL` is needed for RAG. Configure it for the PostgreSQL container
started above. Supabase variables are only needed if movie records should use
Supabase instead of the default local JSON store. Do not put actual keys or
passwords in source control.

### Run the application

Start the API in one terminal:

```powershell
Set-Location .\src\server
npm run dev
```

The API listens at `http://localhost:5000`.

Start the React UI in another terminal:

```powershell
Set-Location .\src\client
npm run dev
```

Open the local URL printed by Vite.

### Run tests

Run the server and client tests from their respective directories:

```powershell
Set-Location .\src\server
npm test
Set-Location ..\client
npm test
Set-Location ..\..
```

## What I learned

- Integrating local AI services requires explicit timeouts, retries, input
  limits, and clear error handling so the application remains usable when
  Ollama is unavailable.
- Prompt-injection protection and safe handling of user data are essential
  when combining language models with retrieval context and tool calls.
- AI behavior should be evaluated with repeatable test cases and telemetry,
  not judged only by a successful demo response.

## Author

Andrii Fedirko

- [GitHub](https://github.com/andrii-Fedirko)
- [Portfolio](https://andrii-fedirko.github.io)
