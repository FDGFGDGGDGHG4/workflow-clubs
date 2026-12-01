# Уровень 4: PostgreSQL и серверная авторизация

## Запуск
Требуются Node.js 22+ и PostgreSQL 17 (или Docker).
1. npm install
2. docker compose up -d db (либо запустить свой PostgreSQL).
3. Скопировать .env.example в .env и задать DATABASE_URL.
4. npm run db:migrate
5. npm run db:seed
6. npm run dev

Production: DATABASE_URL или NUXT_DATABASE_URL; npm run build; node .output/server/index.mjs.
Production использует Secure-cookie, требуется HTTPS.
Миграция идемпотентна и не удаляет данные. Seed добавляет записи без перезаписи существующих.
Демо-пароль Workflow123!, можно задать SEED_PASSWORD перед seed.

## Аккаунты
client@workflow.local — Client; other@workflow.local — другой Client.
operator@workflow.local — Operator; agent@workflow.local — Agent.
admin@workflow.local — Admin; inactive@workflow.local — деактивированный Agent.

## Права
Client видит только созданные им заявки, создаёт заявки и комментирует свои.
Agent видит только назначенные ему заявки, комментирует и выполняет разрешённые переходы.
Operator видит все заявки, назначает активных Agent, меняет приоритет и закрывает решённые заявки.
Admin дополнительно меняет роли/активность пользователей, создаёт клиентов и категории.
Смена роли и деактивация отзывают сессии. Свой доступ Admin изменять не может.
API не возвращает пароли и хеши. Чужая заявка возвращает 404.
Назначение блокирует запись пользователя; изменение заявки использует транзакцию и version.

## Статусы
Новая → Назначена (только назначением активного Agent).
Назначена → В работе.
В работе → Ожидает ответа (обязательна причина) или Решена (обязателен результат).
Ожидает ответа → В работе.
Решена → В работе или Закрыта (Operator/Admin).
Закрыта — конечный статус. Для переназначения решённую заявку нужно открыть.
Снятие исполнителя с открытой заявки возвращает статус Новая.

## API
POST /api/auth/register, /login, /logout; GET /api/auth/session.
GET/POST /api/requests; GET/PATCH /api/requests/:id.
GET /api/requests/:id/activity; POST /api/requests/:id/comments.
GET /api/comments?requestId=...; POST /api/comments?requestId=...
GET /api/users; PATCH /api/users/:id (Admin).
GET/POST /api/customers; GET/POST /api/categories (POST только Admin).
PATCH заявки: version и ровно одно из priority/status/assigneeId.
Для статуса передаются resolution/waitingReason; при назначении можно передать comment.
Ошибки: 401 сессия, 403 права/Origin, 404 отсутствие/недоступность, 409 конфликт, 415 формат, 422 валидация.
Cookie HttpOnly/SameSite=Lax; токен хранится в БД только как SHA-256; пароли scrypt.
Общие контракты и переходы находятся в shared; app/server не импортируют друг друга.

## Проверка
npm run typecheck
npm run build
npm run test:api (после запуска PostgreSQL, миграции, seed и dev-сервера).
Интеграционный тест создаёт временные записи и удаляет их после проверки.
