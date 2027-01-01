BEGIN;

-- 1. Пользователи (clients)
-- Используем крупные chat_id (900000001..900000005), чтобы не пересечься с реальными чатами.
INSERT INTO public.clients (
  chat_id,
  first_name,
  last_name,
  username,
  last_message_at,
  last_name_updated_at,
  username_updated_at
)
VALUES
  (900000001, 'Анна',    'Соколова', 'anna_sokolova', '2026-12-31 08:16:05', '2026-12-31 08:15:00', '2026-12-31 08:15:00'),
  (900000002, 'Дмитрий', 'Ковалёв',  'dkovalev',      '2026-12-30 09:06:04', '2026-12-30 09:05:00', '2026-12-30 09:05:00'),
  (900000003, 'Елена',   'Морозова', NULL,            '2026-12-29 14:11:03', '2026-12-29 14:10:00', NULL),
  (900000004, 'Максим',  NULL,       'max_novikov',   '2026-12-30 18:22:05', NULL,                  '2026-12-30 18:20:00'),
  (900000005, 'Ольга',   'Волкова',  'olga_v',        '2026-12-31 06:42:06', '2026-12-31 06:40:00', '2026-12-31 06:40:00')
ON CONFLICT (chat_id) DO NOTHING;

-- 2. Входящие сообщения пользователей (role = 'user')
-- Вставляем первыми, чтобы гарантировать наличие (chat_id, telegram_message_id) для FK ответов бота.
INSERT INTO public.messages (
  chat_id,
  telegram_message_id,
  parent_telegram_message_id,
  text,
  role,
  created_at
)
VALUES
  -- Диалог 1: Анна Соколова (/start, /convert)
  (900000001, 1, NULL, '/start', 'user'::public.message_role, '2026-12-31T08:15:00+00:00'),
  (900000001, 2, NULL, '/convert 100 USD EUR', 'user'::public.message_role, '2026-12-31T08:16:00+00:00'),

  -- Диалог 2: Дмитрий Ковалёв (/weather — успех и неизвестный город)
  (900000002, 1, NULL, '/weather Минск', 'user'::public.message_role, '2026-12-30T09:05:00+00:00'),
  (900000002, 2, NULL, '/weather Атлантида', 'user'::public.message_role, '2026-12-30T09:06:00+00:00'),

  -- Диалог 3: Елена Морозова (/joke, /dog; без username)
  (900000003, 1, NULL, '/joke programming', 'user'::public.message_role, '2026-12-29T14:10:00+00:00'),
  (900000003, 2, NULL, '/dog', 'user'::public.message_role, '2026-12-29T14:11:00+00:00'),

  -- Диалог 4: Максим Новиков (обычный текст -> help, затем /convert; без last_name)
  (900000004, 1, NULL, 'Привет, что ты умеешь?', 'user'::public.message_role, '2026-12-30T18:20:00+00:00'),
  (900000004, 2, NULL, '/convert 50 EUR GBP', 'user'::public.message_role, '2026-12-30T18:22:00+00:00'),

  -- Диалог 5: Ольга Волкова (/start, /joke, /weather)
  (900000005, 1, NULL, '/start', 'user'::public.message_role, '2026-12-31T06:40:00+00:00'),
  (900000005, 2, NULL, '/joke', 'user'::public.message_role, '2026-12-31T06:41:00+00:00'),
  (900000005, 3, NULL, '/weather Алматы', 'user'::public.message_role, '2026-12-31T06:42:00+00:00')
ON CONFLICT (chat_id, telegram_message_id) DO NOTHING;

-- 3. Ответы бота (role = 'assistant')
-- По ck_messages_role_ids: telegram_message_id = NULL, parent_telegram_message_id указывает на сообщение в том же chat_id.
INSERT INTO public.messages (
  chat_id,
  telegram_message_id,
  parent_telegram_message_id,
  text,
  role,
  created_at
)
VALUES
  -- Диалог 1: Анна Соколова
  (
    900000001, NULL, 1,
    E'👋 Привет, Анна! Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.\nПопробуй, например:\n/convert 100 USD EUR\n/weather Минск\n/joke programming\n/dog',
    'assistant'::public.message_role, '2026-12-31T08:15:02+00:00'
  ),
  (
    900000001, NULL, 2,
    E'💱 100 USD = 92.35 EUR\nКурс на 2026-12-31: 1 USD = 0.9235 EUR',
    'assistant'::public.message_role, '2026-12-31T08:16:05+00:00'
  ),

  -- Диалог 2: Дмитрий Ковалёв
  (
    900000002, NULL, 1,
    E'🌤 Minsk, Belarus (2026-12-30 12:05)\nLight snow, -3°C (ощущается как -7°C)\nВетер 14 км/ч, влажность 86%',
    'assistant'::public.message_role, '2026-12-30T09:05:03+00:00'
  ),
  (
    900000002, NULL, 2,
    E'❌ Не нашёл город «Атлантида».\nФормат: /weather <город>\nНапример: /weather Минск',
    'assistant'::public.message_role, '2026-12-30T09:06:04+00:00'
  ),

  -- Диалог 3: Елена Морозова
  (
    900000003, NULL, 1,
    E'😄 Why do programmers prefer dark mode?\n\nBecause light attracts bugs.',
    'assistant'::public.message_role, '2026-12-29T14:10:02+00:00'
  ),
  (
    900000003, NULL, 2,
    '[фото] https://images.dog.ceo/breeds/retriever-golden/n02099601_100.jpg',
    'assistant'::public.message_role, '2026-12-29T14:11:03+00:00'
  ),

  -- Диалог 4: Максим Новиков
  (
    900000004, NULL, 1,
    E'Рад буду помочь, выбери команду:\n/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR\n/weather <город> — погода сейчас, например /weather Минск\n/joke [категория] — шутка, например /joke programming\n/dog — случайное фото собаки',
    'assistant'::public.message_role, '2026-12-30T18:20:02+00:00'
  ),
  (
    900000004, NULL, 2,
    E'💱 50 EUR = 42.15 GBP\nКурс на 2026-12-30: 1 EUR = 0.843 GBP',
    'assistant'::public.message_role, '2026-12-30T18:22:05+00:00'
  ),

  -- Диалог 5: Ольга Волкова
  (
    900000005, NULL, 1,
    E'👋 Привет, Ольга! Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.\nПопробуй, например:\n/convert 100 USD EUR\n/weather Минск\n/joke programming\n/dog',
    'assistant'::public.message_role, '2026-12-31T06:40:02+00:00'
  ),
  (
    900000005, NULL, 2,
    E'😄 Parallel lines have so much in common. It is a shame they will never meet.',
    'assistant'::public.message_role, '2026-12-31T06:41:03+00:00'
  ),
  (
    900000005, NULL, 3,
    E'🌤 Almaty, Kazakhstan (2026-12-31 11:42)\nPartly cloudy, -1°C (ощущается как -4°C)\nВетер 7 км/ч, влажность 68%',
    'assistant'::public.message_role, '2026-12-31T06:42:06+00:00'
  );
END;

-- DELETE FROM public.clients WHERE chat_id BETWEEN 900000001 AND 900000005;