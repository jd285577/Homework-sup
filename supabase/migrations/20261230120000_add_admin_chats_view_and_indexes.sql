-- Зависит от: 20261228100000_messages_unique_per_chat.sql
-- Требует таблицы public.clients и public.messages (и ENUM public.message_role)
--
-- Добавляет:
-- 1. VIEW public.admin_chats_view для списка диалогов с последним сообщением от любого автора
--    (без функций, хранимых процедур и триггеров — вся логика на бэкенде).
-- 2. Индексы на public.messages для экономной постраничной выборки (NFR-2).

CREATE INDEX IF NOT EXISTS idx_messages_created_at_id_desc
  ON public.messages (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_messages_chat_id_created_at_id_desc
  ON public.messages (chat_id, created_at DESC, id DESC);

CREATE OR REPLACE VIEW public.admin_chats_view
WITH (security_invoker = true) AS
SELECT
  c.chat_id,
  c.first_name,
  c.last_name,
  c.username,
  lm.id AS last_message_id,
  lm.text AS last_message_text,
  lm.role AS last_message_role,
  lm.created_at AS last_message_created_at
FROM (
  SELECT DISTINCT ON (chat_id)
    id,
    chat_id,
    text,
    role,
    created_at
  FROM public.messages
  ORDER BY chat_id, created_at DESC, id DESC
) AS lm
INNER JOIN public.clients AS c
  ON c.chat_id = lm.chat_id
ORDER BY lm.created_at DESC, lm.id DESC;

GRANT SELECT ON public.admin_chats_view TO "anon", "authenticated", "postgres", "service_role";
