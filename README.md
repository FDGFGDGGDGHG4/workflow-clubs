# WorkFlow — Full-stack Nuxt 4

Nuxt 4, Nitro, PostgreSQL, TypeScript, Zod. Сессии в HttpOnly cookie, роли Client / Operator / Agent / Admin, серверная проверка доступа и переходов статусов.

Подробные правила, API и демо-аккаунты: [docs/level-4.md](docs/level-4.md).

## Локальный запуск

Требуются Node.js 22+ и PostgreSQL 17 либо Docker.

```powershell
npm install
```

```powershell
docker compose up -d db
```

```powershell
Copy-Item .env.example .env
```

При своей БД измените DATABASE_URL в .env.

```powershell
npm run db:migrate
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

Открыть http://localhost:3000/login. Демо: client@workflow.local, operator@workflow.local, agent@workflow.local, admin@workflow.local. Пароль Workflow123! (или SEED_PASSWORD при seed).

## Проверки

```powershell
npm run typecheck
```

```powershell
npm run build
```

Интеграционные проверки прав, статусов и сессий требуют запущенных БД и приложения:

```powershell
npm run test:api
```

## PostgreSQL без Docker

Для локальной разработки установлен embedded-postgres (PostgreSQL 17). Запустите базу в отдельном терминале:

```powershell
node scripts/local-db.mjs
```

Затем выполните `npm run db:seed` и `npm run dev`. Данные сохраняются в `.data/postgres`; Ctrl+C останавливает базу.
