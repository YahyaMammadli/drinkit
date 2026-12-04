# drinkit — сайт кофейни

Next.js (App Router) · PostgreSQL + Prisma 7 · NextAuth (Credentials, JWT) · axios · zod · zustand.
План MVP — [`docs/mvp.md`](docs/mvp.md), макеты — [`design/`](design/).

## Запуск

```bash
npm install
cp .env.example .env        # заполнить секреты и DATABASE_URL
npm run db:up               # PostgreSQL в Docker (порт 5434) — или свой сервер
npx prisma migrate deploy   # применить миграции
npm run db:seed             # суперадмин из .env + демо-кофейня и меню
npm run dev
```

Без `SMTP_HOST` в режиме разработки письма не отправляются — код подтверждения печатается в консоли сервера.

## Авторизация

- Регистрация → письмо с 6-значным кодом (в базе только HMAC-хэш, 10 минут, 5 попыток, повтор раз в 60 с).
- Access-токен (JWT, 15 мин) + refresh-токен (30 дней, сутки без «Запомнить меня»).
  Refresh хранится в базе хэшем и ротируется при каждом обновлении; повторное использование
  старого токена отзывает все сессии пользователя.
- Сайт: токены живут в cookie-сессии NextAuth, ротация — в `jwt`-callback. axios подставляет
  `Authorization: Bearer`, на 401 обновляет сессию и повторяет запрос.
- Внешние клиенты: `POST /api/auth/refresh { refreshToken }`.
- `src/proxy.ts` закрывает `/admin/*` по роли (Next 16: бывший middleware).

| Метод | Путь | Что делает |
|---|---|---|
| POST | `/api/auth/register` | регистрация + письмо с кодом |
| POST | `/api/auth/verify-email` | подтверждение почты кодом |
| POST | `/api/auth/resend-code` | повторная отправка кода |
| POST | `/api/auth/password/forgot` | код для сброса пароля |
| POST | `/api/auth/password/reset` | новый пароль по коду (отзывает все сессии) |
| POST | `/api/auth/refresh` | ротация refresh-токена |
| GET | `/api/auth/me` | текущий пользователь |
