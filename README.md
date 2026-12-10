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

The server starts without Supabase credentials, but `/api/movies` responds with
a clear configuration error until they are provided. Create a Supabase table
named `movies` with the columns `id`, `title`, `genre`, `status`, and `review`
to use the read-only `GET /api/movies` endpoint.

### Client
In `src/client`, run `npm install` once and then `npm run dev`.