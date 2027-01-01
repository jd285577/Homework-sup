# Контракт Admin API (история переписки)

**Статус:** Draft (проектирование, без реализации)  
**Источник требований:** [06-admin-chat-history.md](../specs/06-admin-chat-history.md)  
**Связанная спецификация журнала:** [05-message-log.md](../specs/05-message-log.md)  
**Версия контракта:** `v1`  
**Последнее обновление:** 2026-12-30

> **Правило сопровождения:** этот документ — единый источник истины для бэкенда (Supabase Edge Functions) и фронтенда (отдельный репозиторий, Render Static Site). На него ссылается `AGENTS.md` фронтенда. Любое изменение эндпоинтов, параметров, форматов ответа или ошибок **сначала** вносится сюда.

---

## 1. Общие договорённости

### 1.1. Базовый URL

| Среда | Base URL |
|---|---|
| Локальная разработка (`supabase start`) | `http://127.0.0.1:54321/functions/v1` |
| Production (Supabase Cloud) | `https://<project-ref>.supabase.co/functions/v1` |

### 1.2. Авторизация

На текущем этапе авторизация **отсутствует** (учебный проект, `auth: "none"`).  
В будущем при добавлении авторизации запросы будут требовать заголовок `Authorization: Bearer <token>`, а при его отсутствии/невалидности API вернёт `401 Unauthorized` (`UNAUTHORIZED`).

### 1.3. CORS (обязательно для отдельного фронтенда)

Админка работает из браузера на другом домене (Render Static Site, **NFR-1**, **AC-6**).  
Каждая admin Edge-функция обязана:

1. Обрабатывать preflight-запрос `OPTIONS` и возвращать `204 No Content`.
2. Добавлять CORS-заголовки во **все** ответы, включая ошибки `4xx` и `5xx`:

| Заголовок | Значение |
|---|---|
| `Access-Control-Allow-Origin` | Значение переменной окружения `ADMIN_ALLOWED_ORIGIN` (например, URL сайта на Render; для локальной разработки допускается `http://localhost:<port>` или `*`) |
| `Access-Control-Allow-Methods` | `GET, OPTIONS` |
| `Access-Control-Allow-Headers` | `Content-Type, Authorization, apikey, x-client-info` |
| `Access-Control-Max-Age` | `86400` |

### 1.4. Форматы данных

- **Кодировка и тип:** `Content-Type: application/json; charset=utf-8`.
- **Именование полей JSON:** `camelCase`.
- **Даты и время:** строка ISO 8601 в UTC (например, `"2026-12-30T08:15:02.000Z"`). Локальный часовой пояс для отображения форматирует фронтенд.
- **Роли сообщений (`role`):** `"user" | "assistant" | "system"` (соответствует ENUM `message_role` в БД; см. **NFR-3** в `05-message-log.md`).
- **Независимость от бота (NFR-3):** admin-функции являются отдельными Edge Functions, не влияют на `telegram-webhook` и работают только на чтение.

---

## 2. Обзор эндпоинтов

| Метод | Путь (Edge-функция) | Назначение |
|---|---|---|
| `GET` | `/admin-chats` | Список всех диалогов, по которым есть сообщения в журнале, отсортированный по свежести последнего сообщения (левая панель) |
| `GET` | `/admin-messages` | Одна страница сообщений (5 шт.) по всем диалогам или по выбранному `chatId` (правая панель) |

Пункт **«Все диалоги»** (**FR-1.1**) формируется на стороне фронтенда и в ответе `/admin-chats` не возвращается.

---

## 3. `GET /admin-chats`

Возвращает список диалогов для левой панели админки.

### 3.1. Запрос

Параметры запроса отсутствуют. Неизвестные query-параметры игнорируются.

```http
GET /functions/v1/admin-chats HTTP/1.1
Accept: application/json
```

### 3.2. Бизнес-правила выборки

- Включаются только диалоги, у которых есть **хотя бы одно сообщение** в таблице `messages` (**FR-1.1**).
- Для каждого диалога возвращается последнее сообщение **от любого автора** (`user`, `assistant`, `system`) и время именно этого сообщения (**FR-1.2**). Источником времени и текста служит таблица `messages`, а не поле `clients.last_message_at`.
- Сортировка: от самых свежих к старым (`lastMessage.createdAt DESC`, при равенстве — по `id` последнего сообщения `DESC`) (**FR-1.3**).

### 3.3. Успешный ответ — `200 OK`

```json
{
  "chats": [
    {
      "chatId": 123456789,
      "firstName": "Иван",
      "lastName": "Петров",
      "username": "ivan_petrov",
      "lastMessage": {
        "text": "👋 Привет, Иван! Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.",
        "role": "assistant",
        "createdAt": "2026-12-30T08:15:02.000Z"
      }
    },
    {
      "chatId": 987654321,
      "firstName": "Анна",
      "lastName": null,
      "username": null,
      "lastMessage": {
        "text": "[фото] https://images.dog.ceo/breeds/hound-afghan/n02088094_1003.jpg",
        "role": "assistant",
        "createdAt": "2026-12-29T19:40:11.000Z"
      }
    }
  ]
}
```

#### Описание полей

| Поле | Тип | Описание |
|---|---|---|
| `chats` | `AdminChatItem[]` | Массив диалогов, отсортированный по убыванию `lastMessage.createdAt`. Если сообщений нет — пустой массив `[]` |
| `chats[].chatId` | `number` | Telegram `chat_id` диалога. Передаётся в `GET /admin-messages?chatId=...` |
| `chats[].firstName` | `string \| null` | Имя пользователя из Telegram (если сохранено) |
| `chats[].lastName` | `string \| null` | Фамилия пользователя (если есть) |
| `chats[].username` | `string \| null` | Username пользователя **без** символа `@` (если есть; `@` добавляет фронтенд при отображении) |
| `chats[].lastMessage.text` | `string` | Текст последнего сообщения (для фото-ответов `/dog` — `"[фото] <адрес>"`). Отображение превью («начало сообщения») реализует фронтенд |
| `chats[].lastMessage.role` | `"user" \| "assistant" \| "system"` | Автор последнего сообщения |
| `chats[].lastMessage.createdAt` | `string` | Дата и время последнего сообщения в формате ISO 8601 UTC |

> **Пустой журнал:** если диалогов нет, возвращается `200 OK` с `{ "chats": [] }` (не `404`).

### 3.4. Ошибки

| Статус | `error.code` | Причина |
|---|---|---|
| `405` | `METHOD_NOT_ALLOWED` | Метод отличен от `GET` и `OPTIONS` |
| `500` | `INTERNAL_ERROR` | Ошибка БД или непредвиденный сбой |

---

## 4. `GET /admin-messages`

Возвращает одну страницу сообщений с необязательным фильтром по диалогу и всеми метаданными для пагинации.

### 4.1. Query-параметры

| Параметр | Тип | Обязательный | По умолчанию | Валидация и поведение |
|---|---|---|---|---|
| `chatId` | integer (string) | Нет | не задан (все диалоги) | Целое безопасное число (`^-?\d+$`, `Number.isSafeInteger`; отрицательные допускаются для групповых чатов Telegram). Если не передан — режим «Все диалоги» (**FR-2.1**). Если передан пустым (`chatId=`) или невалидным (`chatId=abc`, `chatId=1.5`) — `400 INVALID_CHAT_ID`. Если валидный `chatId` не найден среди клиентов — `404 CHAT_NOT_FOUND` |
| `page` | integer (string) | Нет | `1` | Целое безопасное число `>= 1` (`^\d+$`). Страница `1` — самые свежие сообщения (**FR-3.2**). Если передан пустым (`page=`), нецелым, `0` или отрицательным — `400 INVALID_PAGE` |

Размер страницы зафиксирован на сервере: **`pageSize = 5`** (**FR-3.1**). Параметр `pageSize` не принимается; фронтенд берёт фактическое значение из поля `pagination.pageSize` ответа.

#### Примеры запросов

```http
# Режим «Все диалоги», первая (самая свежая) страница
GET /functions/v1/admin-messages HTTP/1.1

# Режим «Все диалоги», вторая страница (более старые сообщения)
GET /functions/v1/admin-messages?page=2 HTTP/1.1

# Конкретный диалог, первая страница
GET /functions/v1/admin-messages?chatId=123456789&page=1 HTTP/1.1
```

### 4.2. Порядок сортировки и экономная выборка

1. **Выборка из БД (NFR-2, FR-3.1, FR-3.2):**
   - фильтр по `chat_id`, если передан `chatId`;
   - сортировка от новых к старым: `created_at DESC, id DESC`;
   - выборка строго одной страницы: `LIMIT 5 OFFSET (page - 1) * 5` (для расчёта `totalItems` используется точный `COUNT(*)` без вычитывания остальных строк).
2. **Порядок внутри ответа (FR-2.4):**
   - выбранные строки страницы (не более 5) разворачиваются от старых к новым: `createdAt ASC, id ASC`.
   - Фронтенд рендерит `messages` в полученном порядке сверху вниз, без клиентской пересортировки.

**Пример (AC-3, 12 сообщений с №1 — самое старое по №12 — самое новое):**

| Запрос | Содержимое `messages` (сверху вниз) | `pagination` |
|---|---|---|
| `?page=1` | №8, №9, №10, №11, №12 | `page: 1, pageSize: 5, totalItems: 12, totalPages: 3, hasNext: true, hasPrev: false` |
| `?page=2` | №3, №4, №5, №6, №7 | `page: 2, pageSize: 5, totalItems: 12, totalPages: 3, hasNext: true, hasPrev: true` |
| `?page=3` | №1, №2 | `page: 3, pageSize: 5, totalItems: 12, totalPages: 3, hasNext: false, hasPrev: true` |

### 4.3. Успешный ответ — `200 OK`

```json
{
  "messages": [
    {
      "id": 41,
      "chatId": 123456789,
      "role": "user",
      "text": "/start",
      "createdAt": "2026-12-30T08:15:00.000Z",
      "chat": {
        "firstName": "Иван",
        "lastName": "Петров",
        "username": "ivan_petrov"
      }
    },
    {
      "id": 42,
      "chatId": 123456789,
      "role": "assistant",
      "text": "👋 Привет, Иван! Я умею конвертировать валюты, показывать погоду, шутить и присылать фото собак.",
      "createdAt": "2026-12-30T08:15:02.000Z",
      "chat": {
        "firstName": "Иван",
        "lastName": "Петров",
        "username": "ivan_petrov"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 12,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  },
  "filter": {
    "chatId": 123456789
  }
}
```

#### Описание полей

| Поле | Тип | Описание |
|---|---|---|
| `messages` | `AdminMessageItem[]` | Сообщения текущей страницы в порядке от старых к новым (`createdAt ASC, id ASC`). Пустой массив `[]`, если сообщений нет или `page > totalPages` |
| `messages[].id` | `number` | Внутренний ID записи (`messages.id`), подходит как стабильный key в UI |
| `messages[].chatId` | `number` | Telegram `chat_id` диалога, которому принадлежит сообщение |
| `messages[].role` | `"user" \| "assistant" \| "system"` | Роль автора: `user` — пользователь, `assistant` — бот, `system` — системное сообщение |
| `messages[].text` | `string` | Текст сообщения (для фото-ответов `/dog` — `"[фото] <адрес>"`) |
| `messages[].createdAt` | `string` | Время сообщения в формате ISO 8601 UTC (для `user` — время отправки пользователем в Telegram) |
| `messages[].chat` | `object` | Данные диалога/пользователя (нужно в режиме «Все диалоги» по **FR-2.3**, чтобы не связывать со списком чатов вручную) |
| `messages[].chat.firstName` | `string \| null` | Имя пользователя диалога |
| `messages[].chat.lastName` | `string \| null` | Фамилия пользователя диалога |
| `messages[].chat.username` | `string \| null` | Username пользователя **без** `@` |
| `pagination.page` | `number` | Номер запрошенной страницы (1-based) |
| `pagination.pageSize` | `number` | Размер страницы (всегда `5`) |
| `pagination.totalItems` | `number` | Общее количество сообщений под текущим фильтром |
| `pagination.totalPages` | `number` | Общее количество страниц: `0`, если `totalItems === 0`, иначе `Math.ceil(totalItems / pageSize)` |
| `pagination.hasNext` | `boolean` | Есть ли следующая (более старая) страница: `page < totalPages` |
| `pagination.hasPrev` | `boolean` | Есть ли предыдущая (более свежая) страница: `totalPages > 0 && page > 1` |
| `filter.chatId` | `number \| null` | Применённый фильтр по диалогу (`null` для режима «Все диалоги») |

#### Отображение отправителя в UI (FR-2.3)

- `role === "user"` → имя из `chat.firstName` (и `@username`, если есть).
- `role === "assistant"` → «Бот» (в режиме «Все диалоги» дополнительно показывать, из какого диалога сообщение — по `chat`).
- `role === "system"` → «Система».

#### Граничные случаи

- **В журнале нет сообщений** (`GET /admin-messages`): `200 OK`, `messages: []`, `pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 0, hasNext: false, hasPrev: false }`, `filter: { chatId: null }`. Фронтенд показывает «Сообщений пока нет» (**FR-4.2**).
- **Диалог существует, но сообщений в нём нет** (`GET /admin-messages?chatId=<id>`): `200 OK` с `messages: []`, `totalItems: 0`, `totalPages: 0`, `hasNext: false`, `hasPrev: false`.
- **Запрошена страница за пределами диапазона** (`page > totalPages` при `totalItems > 0`): `200 OK`, `messages: []`, `pagination` отражает запрошенный `page`, актуальные `totalItems` / `totalPages`, `hasNext: false`, `hasPrev: page > 1`.

### 4.4. Ошибки

| Статус | `error.code` | Причина |
|---|---|---|
| `400` | `INVALID_CHAT_ID` | `chatId` пустой, не целое число или вне диапазона safe integer |
| `400` | `INVALID_PAGE` | `page` пустой, не целое число или `< 1` |
| `404` | `CHAT_NOT_FOUND` | Передан валидный `chatId`, но диалог с таким ID не найден в `clients` |
| `405` | `METHOD_NOT_ALLOWED` | Метод отличен от `GET` и `OPTIONS` |
| `500` | `INTERNAL_ERROR` | Ошибка БД или непредвиденный сбой |

---

## 5. Единый формат ошибок

Все ответы со статусом `4xx` и `5xx` возвращаются в едином JSON-формате с CORS-заголовками:

```json
{
  "error": {
    "code": "INVALID_PAGE",
    "message": "Параметр page должен быть целым числом >= 1."
  }
}
```

### Сводная таблица HTTP-статусов и кодов

| HTTP-статус | `error.code` | Когда возникает | Дополнительные заголовки |
|---|---|---|---|
| `400 Bad Request` | `INVALID_CHAT_ID` | Некорректное значение `chatId` | CORS |
| `400 Bad Request` | `INVALID_PAGE` | Некорректное значение `page` | CORS |
| `404 Not Found` | `CHAT_NOT_FOUND` | Диалог с указанным `chatId` не найден | CORS |
| `405 Method Not Allowed` | `METHOD_NOT_ALLOWED` | HTTP-метод отличен от `GET` и `OPTIONS` | `Allow: GET, OPTIONS`, CORS |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Ошибка БД или непредвиденная внутренняя ошибка | CORS |
| *(запланировано)* `401 Unauthorized` | `UNAUTHORIZED` | При добавлении авторизации: отсутствует или неверен токен | CORS |

> **Безопасность и устойчивость (NFR-4):** некорректные параметры никогда не приводят к падению функции. При `500 INTERNAL_ERROR` технические детали ошибки (текст PostgreSQL, стек вызовов) пишутся только в серверный лог, а клиенту возвращается общее безопасное сообщение.

Фронтенд при любой сетевой ошибке или статусе `5xx` (а также при неожиданной ошибке загрузки) показывает пользователю: **«Не удалось загрузить данные, попробуйте позже»** (**FR-4.3**, **AC-5**).

---

## 6. Покрытие требований спецификации

| Требование / AC | Как обеспечивается контрактом |
|---|---|
| **FR-1.1 — FR-1.3** | `GET /admin-chats` возвращает все диалоги с сообщениями, с последним сообщением от любого автора и сортировкой по убыванию времени |
| **FR-2.1 — FR-2.4** | `GET /admin-messages` без `chatId` возвращает все диалоги (с полем `chat` у каждого сообщения); с `chatId` — только выбранный; внутри страницы сортировка от старых к новым |
| **FR-3.1 — FR-3.3** | `pagination.pageSize = 5`, страница `1` — самые свежие, в ответе есть `page`, `totalPages`, `totalItems`, `hasNext`, `hasPrev` |
| **FR-4.2** | При пустом журнале оба эндпоинта возвращают `200 OK` с пустым массивом и `totalItems: 0, totalPages: 0` |
| **FR-4.3 / AC-5** | Единый JSON-формат ошибок и корректные HTTP-статусы `4xx`/`5xx` |
| **NFR-1 / AC-6** | Поддержка `OPTIONS` и CORS-заголовков для браузерного фронтенда на Render |
| **NFR-2** | `LIMIT 5 OFFSET (page - 1) * 5` + `COUNT(*)` — читается только текущая страница |
| **NFR-3** | Отдельные read-only Edge-функции, независимые от `telegram-webhook` |
| **NFR-4** | Строгая валидация query-параметров (`400`), отсутствие диалога (`404`), перехват внутренних сбоев (`500`) |

---

## 7. Заметки для будущей реализации (не часть внешнего контракта)

- **Работа с БД — только через SDK `supabase-js`:**
  - в БД **запрещены** функции (включая RPC), хранимые процедуры и триггеры — вся бизнес-логика живёт на бэкенде;
  - допускается использование `VIEW` (например, `VIEW` с последним сообщением для каждого диалога на основе `DISTINCT ON (chat_id)` для `GET /admin-chats`, чтобы не вычитывать всю таблицу `messages`);
  - все запросы строятся исключительно параметризованными методами SDK (`.eq(...)`, `.order(...)`, `.range(...)`, `.in(...)` и т.п.); **склейка и интерполяция строк** для формирования запросов/фильтров (например, в сыром SQL или строковых фильтрах вроде `.or(\`...\${value}\`)`) **запрещена** (защита от инъекций, правило S1).
- В БД для выполнения **NFR-2** на больших объёмах стоит добавить индексы по `messages (created_at DESC, id DESC)` и `messages (chat_id, created_at DESC, id DESC)`.
- При появлении новых переменных окружения (`ADMIN_ALLOWED_ORIGIN`) не забыть обновить `.env.example`, `supabase/src/config.ts` и Supabase Secrets.
- При реализации соблюдать слои из [AGENTS.md](../../../AGENTS.md): HTTP-точки входа в `supabase/functions/admin-chats/` и `supabase/functions/admin-messages/`, логика в `application/`, запросы к БД в `adapters/`.
