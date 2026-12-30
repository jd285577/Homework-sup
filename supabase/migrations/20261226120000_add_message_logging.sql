-- Переименование таблицы telegram_messages → messages для универсальности
-- Добавление поля role (ENUM: user, assistant, system) для совместимости с LLM API
-- Добавление поля created_at с временем отправки Telegram (не обработки)
-- Добавление индекса на (chat_id, telegram_message_id) для защиты от дублей

-- Создание ENUM типа для роли автора сообщения
CREATE TYPE "public"."message_role" AS ENUM ('user', 'assistant', 'system');

-- Создание новой таблицы messages с расширенной структурой
CREATE TABLE IF NOT EXISTS "public"."messages" (
  "id"                  integer                     NOT NULL DEFAULT nextval('public.telegram_messages_id_seq'::regclass),
  "telegram_message_id" bigint,                                             -- Только для входящих сообщений (от Telegram)
  "parent_message_id"   integer,                                            -- FK на входящее сообщение (для ответов бота)
  "chat_id"             bigint                      NOT NULL,
  "text"                text                        NOT NULL,
  "role"                "public"."message_role"     NOT NULL,               -- user (входящее), assistant (ответ), system (инструкция)
  "created_at"          timestamp without time zone NOT NULL,               -- Время отправки в Telegram / создания
  "saved_at"            timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP, -- Время записи в БД
  CONSTRAINT "messages_pkey" PRIMARY KEY (id),
  CONSTRAINT "fk_messages_parent_message_id" FOREIGN KEY (parent_message_id) REFERENCES "public"."messages"(id) ON DELETE CASCADE,
  -- Логическое ограничение: ровно одно из двух полей должно быть NOT NULL
  -- Входящее: telegram_message_id IS NOT NULL, parent_message_id IS NULL
  -- Ответ:    telegram_message_id IS NULL, parent_message_id IS NOT NULL
  CONSTRAINT "ck_messages_xor_ids" CHECK (
    (telegram_message_id IS NOT NULL AND parent_message_id IS NULL) OR
    (telegram_message_id IS NULL AND parent_message_id IS NOT NULL)
  )
);

-- Уникальный индекс на telegram_message_id для защиты от дублей Telegram (NULL значения разрешены)
CREATE UNIQUE INDEX idx_messages_telegram_message_id ON "public"."messages"(telegram_message_id) 
WHERE telegram_message_id IS NOT NULL;

-- Индекс для быстрого поиска ответов на входящее сообщение
CREATE INDEX idx_messages_parent_message_id ON "public"."messages"(parent_message_id);

-- Индекс для поиска по диалогу (chat_id)
CREATE INDEX idx_messages_chat_id ON "public"."messages"(chat_id);

-- Индекс для поиска по диалогу и времени
CREATE INDEX idx_messages_chat_id_created_at ON "public"."messages"(chat_id, created_at);

-- Индекс для поиска по роли (для выделения ответов бота и инструкций ИИ)
CREATE INDEX idx_messages_role ON "public"."messages"(role);

-- Выдача прав доступа
GRANT SELECT, UPDATE ON TABLE "public"."messages" TO "anon", "authenticated";
REVOKE ALL ON TABLE "public"."messages" FROM "postgres";
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."messages" TO "postgres";
GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."messages" TO "service_role";

-- Выдача прав на ENUM тип
GRANT USAGE ON TYPE "public"."message_role" TO "anon", "authenticated", "postgres", "service_role";

-- Миграция данных из старой таблицы (если она ещё существует)
-- Сообщения пользователей переходят с role='user', parent_message_id=NULL (входящие)
INSERT INTO "public"."messages" (id, telegram_message_id, parent_message_id, chat_id, text, role, created_at)
SELECT 
  "id",
  "telegram_message_id",
  NULL,
  "chat_id",
  "message_text",
  'user'::public.message_role,
  "sent_at"
FROM "public"."telegram_messages"
ON CONFLICT DO NOTHING;

-- Удаление старой таблицы (после проверки миграции данных)
-- DROP TABLE IF EXISTS "public"."telegram_messages" CASCADE;
