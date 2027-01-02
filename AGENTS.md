# AGENTS.md

## Назначение

Этот документ фиксирует архитектурные договорённости проекта для автоматических и человеческих изменений в соответствии с текущей реализацией на TypeScript / Deno (Supabase Edge Functions).

Проект временно реализован в упрощённой трёхслойной архитектуре в `supabase/src/` с точками входа в `supabase/functions/`:

| Слой | Папка | Ответственность | Примеры |
|---|---|---|---|
| Edge Functions | `supabase/functions/` | HTTP-точки входа Deno/Supabase, проверка метода и `X-Telegram-Bot-Api-Secret-Token`, вызов presentation-handler; admin-функции (`pipeline` из `@supabase/middleware`: `withCors` + `withSupabase({ auth: "none" })`) вызывают admin use cases | `telegram-webhook/index.ts`, `set-webhook/index.ts`, `health/index.ts`, `admin-chats/index.ts`, `admin-messages/index.ts`, `_shared/admin-http.ts`, `database.types.ts` |
| Presentation | `supabase/src/presentation/` | Фильтровать неактуальные Telegram updates, разбирать текст команды в простые данные, передавать управление в `telegramWebhookUseCase`, формировать текст ответа через presenters | `telegram-webhook-update-handler.ts`, `convert-currency-presenter.ts` |
| Application | `supabase/src/application/` | Координировать обработку webhook (включая решения о логировании и дублях), выполнять бизнес-сценарии, выбирать presenter-метод, отправлять и логировать ответы | `telegram-webhook-use-case.ts`, `convert-currency-use-case.ts`, `save-incoming-message-use-case.ts`, `save-bot-response-use-case.ts`, `send-and-log-message.ts` |
| Adapters | `supabase/src/adapters/` | Выполнять I/O с Telegram, внешними API и Supabase PostgreSQL | `telegram-api-bot-clients.ts`, `frankfurter-api-client.ts`, `weather-api-client.ts`, `joke-api-client.ts`, `dog-api-client.ts`, `supabase-db-client.ts`, `clients-db-adapter.ts`, `messages-db-adapter.ts`, `admin-chats-db-adapter.ts`, `admin-messages-db-adapter.ts` |
| Config | `supabase/src/config.ts` | Хранить и валидировать обязательные переменные окружения | `config` |

## Правило зависимостей

Текущие разрешённые зависимости:

- `presentation/` не импортирует `adapters/` (только `telegramWebhookUseCase` из `application/`).
- `adapters/` не импортирует `presentation/` или `application/`.
- `application/` не импортирует `presentation/`.
- Единственное временное исключение: командный use case может импортировать свой presenter из `presentation/` и передать ему результат.
- Временный компромисс: `application/` напрямую импортирует нужные adapters и использует `sendAndLogMessage`.

Это исключение не отменяет separation of concerns внутри presentation:

- presenter не выполняет I/O;
- presenter не вызывает внешние API;
- presenter не принимает решения о курсе, погоде или валидности сценария;
- presenter принимает простые прикладные данные и возвращает строку ответа;
- use case принимает решение о выбранном сценарии и передаёт presenter соответствующий результат.

## Presenter-контракты

Каждый presenter относится к одному командному use case и находится в `supabase/src/presentation/`.

### Именование файлов и экспортов

- Файл: `<scenario>-presenter.ts` (kebab-case);
- Экспорт: `<scenario>Presenter` (camelCase);
- Допустимые presenters: `startBotPresenter`, `convertCurrencyPresenter`, `weatherPresenter`, `jokePresenter`, `dogPresenter`, `requestHelpPresenter`, `getAdminChatsPresenter`, `getAdminMessagesPresenter`;
- Не создаётся неиспользуемый общий универсальный форматтер.

### Методы presenter

Методы именуются по прикладному результату, а не по HTTP, Telegram или внешнему API:

- `convertCurrencyPresenter`: `converted`, `invalidRequest`, `unknownCurrency`, `currencyUnavailable`, `currencyInvalidResponse`;
- `weatherPresenter`: `weatherSuccess`, `invalidWeatherRequest`, `weatherCityNotFound`, `weatherUnavailable`, `weatherInvalidResponse`;
- `jokePresenter`: `jokeSuccess`, `invalidJokeRequest`, `jokeCategoryNotFound`, `jokeUnavailable`;
- `dogPresenter`: `dogUnavailable`, `photoSendFailed`;
- `startBotPresenter`: `started`;
- `requestHelpPresenter`: `helpRequested`;
- `getAdminChatsPresenter`: `chatsLoaded`, `chatsUnavailable`;
- `getAdminMessagesPresenter`: `messagesLoaded`, `invalidChatId`, `invalidPage`, `chatNotFound`, `messagesUnavailable`.

Методы принимают примитивы или простые данные от use case. Они не принимают Telegram update и не выполняют отправку.

## Application layer

### Координация и логирование (`telegramWebhookUseCase`)

Ответственность за логирование принадлежит Application layer, не Presentation:

```
Presentation (handleTelegramUpdate)
  └─→ telegramWebhookUseCase (Application)
        ├─→ saveIncomingMessageUseCase (до маршрутизации)
        ├─→ route to command use case (convert / weather / joke / dog / start / help)
        └─→ sendAndLogMessage / saveBotResponseUseCase (только при успешной отправке)
```

Поведение `telegramWebhookUseCase`:

- при непустом `messageText` вызывает `saveIncomingMessageUseCase.execute(...)` до маршрутизации;
- при `{ duplicate: true }` логирует `info` и завершает обработку без ответа;
- при ошибке сохранения входящего сообщения логирует `error` и продолжает обработку без `parentTelegramMessageId` (ответ бота в этом случае не сохраняется);
- маршрутизирует команду в `convertCurrencyUseCase`, `checkWeatherUseCase`, `getJokeUseCase`, `getDogUseCase`, `startBotUseCase` или `requestHelpUseCase` (для `help` и неизвестных команд).

### Отправка и логирование ответов

- Текстовые ответы отправляются через helper `sendAndLogMessage(chatId, text, parentTelegramMessageId)`:
  - отправляет сообщение через `telegramApiBotClient.sendMessage`;
  - вызывает `saveBotResponseUseCase` (`role: 'assistant'`) только при `result.ok` и наличии `parentTelegramMessageId`;
  - ошибки записи в БД логируются и не прерывают работу бота.
- `getDogUseCase` отправляет фото через `telegramApiBotClient.sendPhoto`; после успешной отправки (при наличии `parentTelegramMessageId`) логирует `[фото] <imageUrl>` через `saveBotResponseUseCase`; при ошибках отправки/получения фото отправляет текст ошибки через `sendAndLogMessage`.

### Командные use cases

Use case:

- валидирует прикладные аргументы, если валидация относится к сценарию;
- вызывает необходимые external adapters;
- определяет прикладной результат;
- передаёт данные своему presenter-методу;
- временно получает `chatId` и опциональный `parentTelegramMessageId`.

Use case не разбирает Telegram-синтаксис `/convert`, `/weather`, имена ботов и прочие presentation-only детали, и не содержит строк форматирования пользовательского ответа при наличии presenter.

## Presentation

- `supabase/functions/telegram-webhook/index.ts`:
  - принимает `POST` (иначе `405`);
  - проверяет заголовок `X-Telegram-Bot-Api-Secret-Token` (иначе `403`);
  - вызывает `handleTelegramUpdate(update)` и возвращает `200 { ok: true }` (ошибки обработки логируются).
- `supabase/src/presentation/telegram-webhook-update-handler.ts`:
  - игнорирует update без непустого `message.text` (фото, стикеры, голос, `edited_message`);
  - вычисляет `sentAt = new Date(message.date * 1000)`;
  - нормализует Telegram-команду с учётом регистра и суффикса `@botName` (`parseTelegramCommand`);
  - для обычного текста и неизвестных команд передаёт `command: 'help'`;
  - вызывает `telegramWebhookUseCase.execute(...)` и не содержит логики внешних сервисов или логирования в БД.

## Adapters

Adapter:

- работает с одним внешним сервисом или таблицей;
- преобразует HTTP/SDK/Telegram API в простые прикладные объекты или строки результата;
- не разбирает пользовательские Telegram-команды;
- не форматирует пользовательские ответы bot-сценарием;
- скрывает детали внешнего API от use cases.

Актуальные адаптеры:

- `telegram-api-bot-clients.ts` (экспорт `telegramApiBotClient`) — `sendMessage`, `sendPhoto`, `setWebhook`;
- `frankfurter-api-client.ts` (`frankfurterApiClient`) — курсы валют;
- `weather-api-client.ts` (`weatherApiClient`) — погода;
- `joke-api-client.ts` (`jokeApiClient`) — безопасные шутки;
- `dog-api-client.ts` (`dogApiClient`) — случайное фото собаки;
- `supabase-db-client.ts` (`supabaseClient`) — типизированный `createClient<Database>` для PostgreSQL;
- `clients-db-adapter.ts` (`clientsDbAdapter`) — `ensureClientExists` (`upsert` по `chat_id`), `updateClient`;
- `messages-db-adapter.ts` (`messagesDbAdapter`) — `saveMessage` (`insert`; код ошибки PostgreSQL `23505` возвращает `{ duplicate: true }`);
- `admin-chats-db-adapter.ts` (`adminChatsDbAdapter`) — чтение списка чатов (VIEW);
- `admin-messages-db-adapter.ts` (`adminMessagesDbAdapter`) — постраничное чтение сообщений чата.

### Admin Edge Functions

- `admin-chats` и `admin-messages` собираются через `pipeline([withCors(getWithCorsHeaders()), withSupabase({ auth: "none", cors: "disabled" })], handler)`; CORS и preflight `OPTIONS` обрабатывает middleware, ручных проверок метода нет;
- `_shared/admin-http.ts` содержит `getAllowedOrigin` (`ADMIN_ALLOWED_ORIGIN`, по умолчанию `*`), `getWithCorsHeaders` (конфигурация CORS), `jsonResponse` и `errorResponse`;
- вызывают `getAdminChatsUseCase` / `getAdminMessagesUseCase`; сырые `chatId` и `page` валидируются в use case.

### Правила работы с БД

- Для запросов к БД используется **только SDK `supabase-js`** (через типизированный `supabaseClient`).
- В БД **не создаются** функции (включая RPC), хранимые процедуры и триггеры — вся логика реализуется на бэкенде.
- Допускается использование **`VIEW`** (только для чтения/проекций, без процедурной логики).
- При построении запросов используются **только параметризованные методы SDK** (`.eq("chat_id", chatId)`, `.in(...)`, `.order(...)`, `.range(from, to)` и т.д.). **Склейка и интерполяция строк** для запросов и фильтров запрещена (пример правила S1 — защита от инъекций).

## Planned evolution

Сознательно принятые текущие компромиссы:

- use case знает про Telegram и временно получает `chatId` и `parentTelegramMessageId`;
- командный use case временно импортирует свой presenter из `presentation/`;
- `application/` напрямую импортирует `adapters/`;
- `supabase/src/config.ts` читает `process.env`, тогда как Edge Functions используют `Deno.env.get`.

Позднее архитектура должна перейти к ports и dependency inversion:

- в `application/` определить нейтральные ports отправки сообщений, хранилища и presenter;
- реализовать Telegram-specific presenter и sender adapter за пределами `application/`;
- заменить `chatId` на нейтральный `recipientId`;
- убрать прямые импорты `presentation/` и `adapters/` из `application/`;
- собирать зависимости только в composition root.

До выполнения Planned evolution запрещено использовать временное исключение `application → presentation` как основание для появления лишних use cases или повторной разбивки уже существующих use cases.

## Запреты

- Не создавать use case только ради отправки сообщения, форматирования, роутинга или шаблона ответа.
- Не импортировать presentation-модули в `application/` вне временного исключения.
- Не импортировать `adapters/` в `presentation/`.
- Не сохранять исходный echo use case и echo-ответы в рабочей реализации.
- Не фиксировать токены, ключи API и webhook-секреты в репозитории. Секреты остаются в игнорируемом `supabase/functions/.env` или переменных окружения (Supabase Secrets).
- Не создавать в БД функции, процедуры и триггеры; не обходить SDK `supabase-js` и не собирать запросы/фильтры склейкой строк.

## Правила для миграций БД

### Именование файлов миграций

Используй формат `YYYYMMDDHHmmss_description.sql`:

```
20261226120000_add_message_logging.sql      (первая)
20261226120001_link_messages_to_clients.sql (вторая)
```

Supabase применяет миграции **по алфавитному порядку имён файлов**. Временной суффикс (`HHmmss`) явно указывает последовательность и предотвращает конфликты порядка.

### Правило зависимостей в миграциях

Если одна миграция зависит от результатов другой (например, FK на таблицу из предыдущей):

1. Убедись, что первый файл имеет меньший временной суффикс.
2. Добавь комментарий в начало второго файла о зависимости:
   ```sql
   -- Зависит от: 20261226120000_add_message_logging.sql
   -- Требует таблицы messages и ENUM message_role
   ```

### Защита от дублей и логические ограничения

При создании таблиц добавляй `CHECK` и `UNIQUE` constraints для предотвращения невалидных состояний (например, XOR-ограничение, чтобы у сообщения было заполнено ровно одно из полей `telegram_message_id` / `parent_telegram_message_id`, и уникальность `UNIQUE (chat_id, telegram_message_id)`):

```sql
CREATE TABLE messages (
  ...
  CONSTRAINT "ck_xor_condition" CHECK (
    (column_a IS NOT NULL AND column_b IS NULL) OR
    (column_a IS NULL AND column_b IS NOT NULL)
  )
);
```
