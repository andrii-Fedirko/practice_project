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
- **Заплановано:**
  - Підбір фільму з непереглянутих і додавання в план на вечір за запитом «Що подивитися ввечері?»

## Technologies
- Client: React
- Server: Node.js, Express, Zod
- Database: Supabase (або локальний `movies.json` за замовчуванням)
- Local AI: Ollama (`qwen3:4b-instruct`)

## Embedding index
Set `OLLAMA_ENDPOINT`, `OLLAMA_EMBEDDING_MODEL`, and `RAG_DATABASE_URL` in the server process environment (or `src/server/.env`). The embedding model must return 768 dimensions. The PostgreSQL database must provide the `record_embeddings` table with a `vector(768)` column. A new local store is initialized with 12 diverse demo records, including positively reviewed comedies.

### Ask about your records
Send a question as JSON to `POST /api/ai/ask`:
```json
{ "question": "Які комедії мені сподобалися?" }
```
The response contains an `answer` and numbered `sources` from the matched records.

## How to run

### AI (Ollama)
1. Встановіть [Ollama](https://ollama.com/) та завантажте модель:
   ```bash
   ollama pull qwen3:4b-instruct