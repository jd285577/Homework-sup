-- Удаление таблицы telegram_messages (данные мигрированы в messages)
-- Зависит от: 20261226120002_rename_parent_message_id_to_parent_telegram_message_id.sql

-- Удаление таблицы
DROP TABLE IF EXISTS "public"."telegram_messages" CASCADE;

-- Удаление последовательности
DROP SEQUENCE IF EXISTS "public"."telegram_messages_id_seq";
