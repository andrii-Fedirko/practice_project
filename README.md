# WatchLog

Застосунок для глядачів, які дивляться фільми та серіали і хочуть вести їхній облік. Допомагає не забувати, що хотів подивитися, зберігати свої відгуки в одному місці та швидко вибирати кіно на вечір.

## MVP features
- Додавання фільму або серіалу (назва, жанр, статус, відгук)
- Перегляд списку доданих фільмів і серіалів
- Редагування запису (зміна статусу, оновлення відгуку)
- Видалення запису зі списку
- Фільтрація списку за статусом перегляду
- Автоматичне визначення оцінки (1–5) та настрою за текстом відгуку за допомогою AI

## AI features (planned)
- Визначення оцінки від 1 до 5 та настрою за текстом відгуку (входить у MVP)
- Відповіді на запитання користувача за збереженими відгуками
- Підбір фільму з непереглянутих і додавання в план на вечір за запитом «Що подивитися ввечері?»

## Technologies
- Client: React
- Server: Node.js
- Database: Supabase

## How to run

### Server
1. Copy `src/server/.env.example` to `src/server/.env` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. In `src/server`, run `npm install` once and then `npm start`.

When Supabase credentials are configured, create a `movies` table with the
columns `id`, `title`, `genre`, `status`, and `review`; `id` should have a
database-generated default value. Without credentials, new records are saved
locally in `src/server/data/movies.json`.

The client form sends new records to `POST /api/movies`. `GET /api/movies`
returns saved records from the configured storage, and the client displays them
in Ukrainian alphabetical order. The server trims the title and accepts only
the statuses `хочу подивитися` and `переглянуто`.

Edit a saved record with `PUT /api/movies/:id`, sending its `title`, `genre`,
`status`, and `review`. The endpoint returns `404` when the ID is not found and
`400` when the title or status is invalid.

Delete a record with `DELETE /api/movies/:id`; it returns `200` with the deleted
record or `404` when the ID is not found. The client asks for confirmation and
keeps the card visible if the request fails.

### Client
In `src/client`, run `npm install` once and then `npm run dev`.