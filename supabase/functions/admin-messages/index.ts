import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import { getAdminMessagesUseCase } from "../../src/application/get-admin-messages-use-case.ts";
import {
  errorResponse,
  getAllowedOrigin,
  handleCorsPreflight,
  jsonResponse,
  methodNotAllowedResponse,
} from "../_shared/admin-http.ts";

console.log("++admin-messages function started");

export default {
  fetch: withSupabase({ auth: "none" }, async (req: Request) => {
    const allowedOrigin = getAllowedOrigin();

    if (req.method === "OPTIONS") {
      return handleCorsPreflight(allowedOrigin);
    }

    if (req.method !== "GET") {
      return methodNotAllowedResponse(allowedOrigin);
    }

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
        allowedOrigin,
      );
    }

    return jsonResponse(result.data, result.status, allowedOrigin);
  }),
};
