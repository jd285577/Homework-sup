-- Fix messages table: change id to BIGSERIAL and unify parent_telegram_message_id type to BIGINT
-- Depends on: 20261228081001_fix_parent_telegram_message_id_fk.sql

-- Drop dependent view
DROP VIEW IF EXISTS public.chat_history CASCADE;

-- Drop existing constraints and table
ALTER TABLE IF EXISTS public.messages DROP CONSTRAINT IF EXISTS fk_messages_parent_telegram_message_id;
ALTER TABLE IF EXISTS public.messages DROP CONSTRAINT IF EXISTS ck_messages_xor_ids;
ALTER TABLE IF EXISTS public.messages DROP CONSTRAINT IF EXISTS uq_messages_telegram_message_id;

-- Drop old table and recreate with correct schema
DROP TABLE IF EXISTS public.messages;

CREATE TABLE IF NOT EXISTS public.messages
(
    id BIGSERIAL PRIMARY KEY,
    telegram_message_id BIGINT,
    parent_telegram_message_id BIGINT,
    chat_id BIGINT NOT NULL,
    text TEXT NOT NULL,
    role message_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    saved_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_messages_telegram_message_id UNIQUE (telegram_message_id),
    CONSTRAINT fk_messages_chat_id FOREIGN KEY (chat_id)
        REFERENCES public.clients (chat_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT fk_messages_parent_telegram_message_id FOREIGN KEY (parent_telegram_message_id)
        REFERENCES public.messages (telegram_message_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT ck_messages_xor_ids CHECK (
        (telegram_message_id IS NOT NULL AND parent_telegram_message_id IS NULL) OR
        (telegram_message_id IS NULL AND parent_telegram_message_id IS NOT NULL)
    )
)
TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.messages OWNER to postgres;
GRANT ALL ON TABLE public.messages TO anon, authenticated, postgres, service_role;

-- Recreate indices
CREATE INDEX IF NOT EXISTS idx_messages_chat_id
    ON public.messages USING btree
    (chat_id ASC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_messages_chat_id_created_at
    ON public.messages USING btree
    (chat_id ASC NULLS LAST, created_at ASC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_messages_parent_telegram_message_id
    ON public.messages USING btree
    (parent_telegram_message_id ASC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_messages_role
    ON public.messages USING btree
    (role ASC NULLS LAST);
