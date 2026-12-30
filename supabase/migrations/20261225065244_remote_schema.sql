CREATE SEQUENCE "public"."telegram_messages_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE TABLE "public"."telegram_messages" (
  "id"                  integer                     NOT NULL DEFAULT nextval('public.telegram_messages_id_seq'::regclass),
  "telegram_message_id" bigint                      NOT NULL,
  "chat_id"             bigint                      NOT NULL,
  "first_name"          character varying(255),
  "last_name"           character varying(255),
  "username"            character varying(255),
  "message_text"        text                        NOT NULL,
  "sent_at"             timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "telegram_messages_pkey" PRIMARY KEY (id),
  CONSTRAINT "telegram_messages_telegram_message_id_key" UNIQUE (telegram_message_id)
);

ALTER SEQUENCE "public"."telegram_messages_id_seq" OWNED BY "public"."telegram_messages"."id";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."telegram_messages_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."telegram_messages_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."telegram_messages_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."telegram_messages_id_seq" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."telegram_messages" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."telegram_messages" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."telegram_messages" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."telegram_messages" TO "service_role";

