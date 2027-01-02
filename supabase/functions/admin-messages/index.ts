import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import { pipeline } from "npm:@supabase/middleware";
import { withCors } from "npm:@supabase/middleware/cors";
import { getAdminMessagesUseCase } from "../../src/application/get-admin-messages-use-case.ts";
import {
  errorResponse,
  getWithCorsHeaders,
  jsonResponse,
} from "../_shared/admin-http.ts";

console.log("++admin-messages function started");

export default {
  fetch: pipeline([
      withCors(getWithCorsHeaders()),
      withSupabase({ auth: "none", cors: "disabled"})
    ]
    , async (req: Request) => {
   
    const url = new URL(req.url);
    const rawChatId = url.searchParams.has("chatId")
      ? url.searchParams.get("chatId")
      : undefined;
    const rawPage = url.searchParams.has("page")
      ? url.searchParams.get("page")
      : undefined;

    const result = await getAdminMessagesUseCase.execute({
      rawChatId,
      rawPage,
    });

    if (!result.ok) {
      return errorResponse(
        result.status,
        result.error.code,
        result.error.message,
      );
    }

    return jsonResponse(result.data, result.status);
  }),
};
