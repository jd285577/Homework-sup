# Telegram Utility Bot - Supabase Edge Functions

This directory holds the Supabase project configuration for the Telegram Utility Bot, including Edge Functions, migrations, and documentation.

## Project Structure

```
supabase/
├── functions/
│   ├── telegram-webhook/     # Main webhook handler for Telegram updates
│   ├── set-webhook/          # Initializes bot commands and registers webhook URL
│   ├── admin-chats/          # Admin API: list of chats
│   ├── admin-messages/       # Admin API: paginated chat messages
│   ├── _shared/              # Shared CORS config and JSON helpers for admin functions
│   └── health/               # Healthcheck endpoint
├── src/
│   ├── adapters/            # External API clients (Telegram, Weather, etc.)
│   ├── application/         # Use cases for /start, /convert, /weather, /joke, /dog
│   ├── presentation/        # Request handlers and response formatters
│   └── config.ts            # Configuration and environment variables
├── migrations/              # SQL migrations
├── docs/                    # C4 diagrams, specs, API docs, use cases
└── config.jsonc             # Supabase local configuration
```

## Edge Functions

### telegram-webhook
- **Endpoint:** `POST /functions/v1/telegram-webhook`
- **Purpose:** Main entry point for Telegram Bot API updates
- **Verification:** Checks `X-Telegram-Bot-Api-Secret-Token` header

### set-webhook
- **Endpoint:** `POST /functions/v1/set-webhook`
- **Purpose:** Registers webhook URL and initializes bot commands during deployment
- **Runs on:** Deployment/startup

### admin-chats / admin-messages
- **Endpoints:** `GET /functions/v1/admin-chats`, `GET /functions/v1/admin-messages?chatId=&page=`
- **Purpose:** Read-only admin API for chat history (CORS and `OPTIONS` preflight handled by `withCors` middleware)
- **Details:** [docs/api/admin-api.md](./docs/api/admin-api.md)

### health
- **Endpoint:** `GET /functions/v1/health`
- **Purpose:** Healthcheck endpoint for monitoring function status
- **Response:** `{ status: "ok", timestamp, service: "telegram-bot-api" }`

## Environment Variables

Required environment variables (set in `.env.local` or Supabase secrets):

- `TELEGRAM_TOKEN` - Telegram Bot API token
- `TELEGRAM_WEBHOOK_SECRET` - Secret token for webhook verification
- `WEATHER_API_KEY` - WeatherAPI.com API key
- `WEBHOOK_URL` - Base URL for webhook callbacks
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anon key
- `ADMIN_ALLOWED_ORIGIN` - (optional) CORS origin for admin functions, default `*`

## Bot Commands

The bot responds to the following commands:

- `/start` - Start interaction with the bot
- `/weather` - Get current weather
- `/convert` - Convert currencies
- `/joke` - Get a random joke
- `/dog` - Get a random dog photo
- `/help` - Display help information

## Architecture

The project follows Clean Architecture principles:

- **Presentation Layer:** Telegram update parsing and routing
- **Application Layer:** Business logic use cases
- **Adapters:** External API integrations
- **Configuration:** Centralized environment and settings

See [docs/c4/](./docs/c4/) for detailed C4 architecture diagrams.

Database schema: [docs/er-diagram.puml](./docs/er-diagram.puml) (ER diagram: `clients`, `messages`, `admin_chats_view`).

## Local Development

```bash
# Start Supabase locally
supabase start

# Run with hot reload
deno task dev:up

# Reset database and functions
deno task reset
```

## Documentation

- [Supabase Local Development Guide](https://supabase.com/docs/guides/local-development)
- [C4 Architecture Diagrams](./docs/c4/)
- [ER Diagram](./docs/er-diagram.puml)


