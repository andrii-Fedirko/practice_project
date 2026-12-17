# WatchLog

Застосунок для глядачів, які дивляться фільми та серіали і хочуть вести їхній облік. Допомагає не забувати, що хотів подивитися, зберігати свої відгуки в одному місці та швидко вибирати кіно на вечір.

## MVP features
- Додавання фільму або серіалу (назва, жанр, статус, відгук)
- Перегляд списку доданих фільмів і серіалів
- Редагування запису (зміна статусу, оновлення відгуку)
- Видалення запису зі списку
- Фільтрація списку за статусом перегляду
- Автоматичне визначення оцінки (1–5) та настрою за текстом відгуку за допомогою AI (AI-1)

## AI features
- **Реалізовано (AI-1):** визначення оцінки від 1 до 5 та настрою (`positive`, `neutral`, `negative`) за текстом відгуку з можливістю ручного редагування перед збереженням.
- **Реалізовано (AI-2):** векторні embeddings для фільмів і серіалів, автоматичне оновлення індексу під час CRUD та `POST /api/ai/reindex` для повної переіндексації.
- **Реалізовано (AI-2):** відповіді на запитання за збереженими фільмами й відгуками через локальний RAG (`POST /api/ai/ask`).
- **Реалізовано (AI-3):** агент підбирає записи з колекції та змінює статус за запитом (`POST /api/ai/agent`); дії агента показуються в інтерфейсі. Агент може читати записи й оновлювати статус, але не має інструмента видалення.
- **Заплановано:**
  - Автоматична рекомендація на вечір без окремого запиту (AI-3 уже підбирає записи на прохання користувача).

## Надійність і безпека AI
- **Крок 3 — надійність:** запити до Ollama мають таймаут 90 секунд, до 2 ретраїв із наростаючою затримкою та безпечну обробку `503` на сервері й клієнті.
- **Крок 4 — контроль витрат:** відповідь моделі обмежена 500 токенами, вхідні тексти мають ліміти довжини, а AI-ендпоінти — до 10 запитів за хвилину на джерело.
- **Крок 5 — спостережуваність:** для AI-викликів структуровано логуються тривалість, токени та статус без тексту користувача чи секретів.
- **Крок 6 — захист від prompt injection:** дані користувача, контекст, запитання та результати інструментів обгорнуті тегами й екрановані в системних промптах.
- **Крок 7 — оцінювання:** AI-1 перевіряється набором із 5 українських кейсів за правилами `rating` і `mood`, а dev-only `/api/ai/eval` повертає звіт і `pass rate`.

## Technologies
- Client: React
- Server: Node.js, Express, Zod
- Database: Supabase (або локальний `movies.json` за замовчуванням)
- Local AI: Ollama (`qwen3:4b-instruct`, `embeddinggemma`)

## Embedding index
Start PostgreSQL with pgvector:

```powershell
docker run --name ragdb `
  -e POSTGRES_USER=raguser `
  -e POSTGRES_PASSWORD=replace-with-a-local-password `
  -e POSTGRES_DB=ragdb `
  -p 5433:5432 `
  -d pgvector/pgvector:pg16

docker exec -it ragdb psql -U raguser -d ragdb -c "CREATE EXTENSION IF NOT EXISTS vector;"
docker exec -it ragdb psql -U raguser -d ragdb -c "CREATE TABLE IF NOT EXISTS record_embeddings (record_id text PRIMARY KEY, content text NOT NULL, embedding vector(768) NOT NULL);"
```

Download both local Ollama models:

```powershell
ollama pull embeddinggemma
ollama pull qwen3:4b-instruct
```

Set `OLLAMA_ENDPOINT`, `OLLAMA_EMBEDDING_MODEL`, `OLLAMA_CHAT_MODEL`, and `RAG_DATABASE_URL` in the server process environment or `src/server/.env`. Replace the sample database password with your local value. The embedding model must return 768 dimensions. A new local WatchLog store is initialized with 12 diverse demo records, including positively reviewed comedies.

### Ask about your records
Send a question as JSON to `POST /api/ai/ask`:
```json
{ "question": "Які комедії мені сподобалися?" }
```
The response contains an `answer` and numbered `sources` from the matched records.

The React app includes the same Q&A flow and an optional index-rebuild button.

### AI-3 agent
Send a natural-language request to `POST /api/ai/agent`:
```json
{ "message": "Що подивитися ввечері? Познач вибраний фільм «У планах»." }
```
The response contains the agent's `answer` and an `actions` list with each tool call, its arguments, and result. The agent uses `get_today` for the current date, `list_movies` to read and filter the collection, and `update_status` to update an existing entry's status. It reads the collection before updating, uses only the app's supported statuses, and has no delete tool. Its tool-calling loop is limited to five iterations.

## How to run

### AI (Ollama)
1. Встановіть [Ollama](https://ollama.com/) та завантажте модель:
   ```powershell
   ollama pull qwen3:4b-instruct
   ollama pull embeddinggemma
   ```

### Backend and client
From the project root, run the backend and client in separate terminals:

```powershell
Set-Location .\src\server
npm install
npm run dev
```

```powershell
Set-Location .\src\client
npm install
npm run dev
```