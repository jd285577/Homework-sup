import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

console.log("++health check function started");

export default {
  fetch: withSupabase({ auth: "none" }, async () => {
    return await Promise.resolve(Response.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "telegram-bot-api",
    }));
  }),
};
