import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import {
  type TelegramUpdate,
  handleTelegramUpdate,
} from "../../src/presentation/telegram-webhook-update-handler.ts";

const TELEGRAM_WEBHOOK_SECRET = Deno.env.get("TELEGRAM_WEBHOOK_SECRET") || "";

console.log("++telegrambot webhook started");

addEventListener("beforeunload", (ev) => {
  console.log("Function shutdown:", ev.detail);
});

export default {
  fetch: withSupabase({ auth: "none" }, async (req: Request) => {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Verify webhook secret token
    const secretToken = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (!TELEGRAM_WEBHOOK_SECRET || secretToken !== TELEGRAM_WEBHOOK_SECRET) {
      return new Response(JSON.stringify({ message: "Неверный секрет" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    try {
      const update = (await req.json()) as TelegramUpdate;

       await handleTelegramUpdate(update);

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error(
        "Webhook update handling failed:",
        error instanceof Error ? error.message : error,
      );

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  }),
};
