-- Добавление внешнего ключа на таблицу clients
-- Расширение clients для хранения информации о последней активности и версии профиля

-- Добавление поля для отслеживания обновлений профиля пользователя (для будущих уведомлений)
ALTER TABLE "public"."clients"
ADD COLUMN IF NOT EXISTS "last_name_updated_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS "username_updated_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP;

-- Добавление внешнего ключа на таблицу messages для целостности данных
ALTER TABLE "public"."messages"
ADD CONSTRAINT fk_messages_chat_id
FOREIGN KEY (chat_id) REFERENCES "public"."clients"(chat_id) ON DELETE CASCADE;

-- Создание представления (view) для истории переписки по диалогу (для админки)
CREATE OR REPLACE VIEW "public"."chat_history" AS
SELECT 
  m."id",
  m."chat_id",
  c."first_name",
  c."last_name",
  c."username",
  m."text",
  m."role",
  m."created_at",
  m."saved_at"
FROM "public"."messages" m
LEFT JOIN "public"."clients" c ON m."chat_id" = c."chat_id"
ORDER BY m."chat_id", m."created_at" ASC;

-- Выдача прав на представление
GRANT SELECT ON "public"."chat_history" TO "anon", "authenticated";
GRANT SELECT ON "public"."chat_history" TO "service_role";
