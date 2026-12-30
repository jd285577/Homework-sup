-- Исправление FK constraint для parent_telegram_message_id
-- Зависит от: 20261228081000_add_id_sequence_to_messages.sql
-- Проблема: FK должен ссылаться на telegram_message_id, а не на id
-- Требует UNIQUE constraint на telegram_message_id для FK

-- Удаление старого constraint
ALTER TABLE "public"."messages"
DROP CONSTRAINT IF EXISTS "fk_messages_parent_telegram_message_id";

-- Удаление частичного индекса (не подходит для FK)
DROP INDEX IF EXISTS "public"."idx_messages_telegram_message_id";

-- Создание UNIQUE constraint для telegram_message_id (необходимо для FK)
-- NULL значения разрешены (для ответов бота, где telegram_message_id IS NULL)
ALTER TABLE "public"."messages"
ADD CONSTRAINT "uq_messages_telegram_message_id" UNIQUE (telegram_message_id);

-- Добавление правильного constraint: parent_telegram_message_id ссылается на telegram_message_id
ALTER TABLE "public"."messages"
ADD CONSTRAINT "fk_messages_parent_telegram_message_id" 
  FOREIGN KEY (parent_telegram_message_id) 
  REFERENCES "public"."messages"(telegram_message_id) 
  ON DELETE CASCADE;
