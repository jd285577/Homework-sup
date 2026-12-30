interface Config {
  telegramToken: string | undefined;
  telegramWebhookSecret: string | undefined;
  weatherApiKey: string | undefined;
  webhookUrl: string | undefined;
  supabaseUrl: string | undefined;
  supabaseAnonKey: string | undefined;
}

export const config: Config = {
  telegramToken: process.env.TELEGRAM_TOKEN?.trim(),
  telegramWebhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim(),
  weatherApiKey: process.env.WEATHER_API_KEY?.trim(),
  webhookUrl: process.env.WEBHOOK_URL?.trim(),
  supabaseUrl: process.env.SUPABASE_URL?.trim(),
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY?.trim(),
};

const missingProperties = Object.entries(config)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingProperties.length > 0) {
  throw new Error(
    `Приложение не запущено: отсутствуют значения для свойств: ${missingProperties.join(", ")}`,
  );
}
