-- Создание таблицы clients для хранения информации о клиентах
CREATE TABLE IF NOT EXISTS "public"."clients" (
  "chat_id"           bigint                      NOT NULL PRIMARY KEY,
  "first_name"        character varying(255),
  "last_name"         character varying(255),
  "username"          character varying(255),
  "last_message_at"   timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Добавление ограничения уникальности на (first_name, last_name, username) для отслеживания изменений профиля
CREATE INDEX idx_clients_chat_id ON "public"."clients"(chat_id);

-- Выдача прав доступа
GRANT SELECT, UPDATE ON TABLE "public"."clients" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."clients" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clients" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clients" TO "service_role";

-- Миграция данных: заполнение таблицы clients из telegram_messages (уникальные chat_id)
INSERT INTO "public"."clients" (chat_id, first_name, last_name, username, last_message_at)
SELECT DISTINCT ON (chat_id)
  chat_id,
  first_name,
  last_name,
  username,
  MAX(sent_at) OVER (PARTITION BY chat_id) as last_message_at
FROM "public"."telegram_messages"
ON CONFLICT (chat_id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  username = EXCLUDED.username,
  last_message_at = EXCLUDED.last_message_at;

-- Удаление столбцов из telegram_messages
ALTER TABLE "public"."telegram_messages"
DROP COLUMN IF EXISTS first_name,
DROP COLUMN IF EXISTS last_name,
DROP COLUMN IF EXISTS username;

-- Добавление внешнего ключа на clients (для целостности данных)
ALTER TABLE "public"."telegram_messages"
ADD CONSTRAINT fk_telegram_messages_chat_id
FOREIGN KEY (chat_id) REFERENCES "public"."clients"(chat_id) ON DELETE CASCADE;
