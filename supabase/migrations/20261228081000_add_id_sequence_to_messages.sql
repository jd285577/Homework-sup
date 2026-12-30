-- Добавление auto-increment для messages.id
-- Зависит от: 20261226120003_drop_telegram_messages_table.sql
-- Требует таблицы messages с column id

-- Создаём sequence для auto-increment
CREATE SEQUENCE IF NOT EXISTS "public"."messages_id_seq" AS integer START WITH 1 INCREMENT BY 1;

-- Устанавливаем default для существующего столбца id
ALTER TABLE "public"."messages"
ALTER COLUMN "id" SET DEFAULT nextval('public.messages_id_seq'::regclass);

-- Привязываем sequence к таблице
ALTER SEQUENCE "public"."messages_id_seq" OWNED BY "public"."messages"."id";
