-- Переименование поля parent_message_id → parent_telegram_message_id
-- для явного отличия входящих сообщений (telegram_message_id) от ответов (parent_telegram_message_id)
-- Зависит от: 20261226120001_link_messages_to_clients.sql

-- Сохранение существующего ограничения с переименованием
ALTER TABLE "public"."messages"
RENAME CONSTRAINT "fk_messages_parent_message_id" TO "fk_messages_parent_telegram_message_id";

-- Переименование столбца
ALTER TABLE "public"."messages"
RENAME COLUMN "parent_message_id" TO "parent_telegram_message_id";

-- Переименование индекса
ALTER INDEX IF EXISTS idx_messages_parent_message_id RENAME TO idx_messages_parent_telegram_message_id;
