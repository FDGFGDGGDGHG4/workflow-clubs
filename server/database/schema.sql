
CREATE TABLE IF NOT EXISTS customers (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE IF NOT EXISTS categories (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE IF NOT EXISTS users (
 id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
 password_hash text NOT NULL, role text NOT NULL CHECK(role IN ('Client','Operator','Agent','Admin')),
 active boolean NOT NULL DEFAULT true, customer_id text REFERENCES customers(id),
 CHECK(role <> 'Client' OR customer_id IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE SEQUENCE IF NOT EXISTS request_number START 1043;
CREATE TABLE IF NOT EXISTS requests (
 id text PRIMARY KEY DEFAULT ('WF-' || nextval('request_number')),
 version integer NOT NULL DEFAULT 1, title text NOT NULL, description text NOT NULL,
 status text NOT NULL DEFAULT 'Новая' CHECK(status IN ('Новая','Назначена','В работе','Ожидает ответа','Решена','Закрыта')),
 priority text NOT NULL CHECK(priority IN ('Критический','Высокий','Обычный','Низкий')),
 customer_id text NOT NULL REFERENCES customers(id), creator_id text NOT NULL REFERENCES users(id),
 assignee_id text REFERENCES users(id), category_id text NOT NULL REFERENCES categories(id),
 resolution text, waiting_reason text, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(status NOT IN ('Назначена','В работе','Ожидает ответа','Решена') OR assignee_id IS NOT NULL),
 CHECK(status <> 'Решена' OR (resolution IS NOT NULL AND length(trim(resolution)) > 0)),
 CHECK(status <> 'Ожидает ответа' OR (waiting_reason IS NOT NULL AND length(trim(waiting_reason)) > 0))
);
CREATE INDEX IF NOT EXISTS requests_creator ON requests(creator_id);
CREATE INDEX IF NOT EXISTS requests_assignee ON requests(assignee_id);
CREATE TABLE IF NOT EXISTS comments (
 id text PRIMARY KEY, request_id text NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
 author_id text NOT NULL REFERENCES users(id), text text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS history (
 id text PRIMARY KEY, request_id text NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
 text text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
