import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import { telegramApiBotClient } from "../../src/adapters/telegram-api-bot-clients.ts";
import { config } from "../../src/config.ts";

console.log("++setup-telegram-webhook function started");

export default {
  fetch: withSupabase({ auth: "none" }, async () => {
    
    const webhookUrl = `${config.webhookUrl}/functions/v1/telegram-webhook`;
    const result = await telegramApiBotClient.setWebhook(webhookUrl);

    console.log("Webhook setup result:", webhookUrl, result);

    // Initialize Telegram bot commands
    const commandsResult = await telegramApiBotClient.setMyCommands();
    console.log("Telegram commands", commandsResult);

    return Response.json({ ok: true, webhookUrl, result, commands: commandsResult });
  }),
};
