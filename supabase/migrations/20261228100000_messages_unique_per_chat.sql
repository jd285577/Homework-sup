-- Уникальность telegram_message_id в рамках чата (в Telegram message_id уникален только внутри чата)
-- и разрешение сообщений без родителя для ролей assistant/system.
-- Данные не пересоздаются: меняются только ограничения.
-- Зависит от: 20261228090000_fix_messages_table_id_autogenerate.sql
-- Требует таблицу messages и ENUM message_role

-- FK на родителя зависит от старого UNIQUE, поэтому удаляется первым
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS fk_messages_parent_telegram_message_id;
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS ck_messages_xor_ids;
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS uq_messages_telegram_message_id;

ALTER TABLE public.messages
    ADD CONSTRAINT uq_messages_chat_telegram_message_id
    UNIQUE (chat_id, telegram_message_id);

-- Родитель должен находиться в том же чате
ALTER TABLE public.messages
    ADD CONSTRAINT fk_messages_parent_telegram_message_id
    FOREIGN KEY (chat_id, parent_telegram_message_id)
    REFERENCES public.messages (chat_id, telegram_message_id)
    ON UPDATE NO ACTION
    ON DELETE CASCADE;

-- user: обязателен telegram_message_id, родителя нет
-- assistant/system: telegram_message_id пуст, parent_telegram_message_id необязателен
ALTER TABLE public.messages
    ADD CONSTRAINT ck_messages_role_ids CHECK (
        (role = 'user' AND telegram_message_id IS NOT NULL AND parent_telegram_message_id IS NULL)
        OR
        (role <> 'user' AND telegram_message_id IS NULL)
    );
