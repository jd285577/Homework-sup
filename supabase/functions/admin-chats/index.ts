import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import { getAdminChatsUseCase } from "../../src/application/get-admin-chats-use-case.ts";
import {
  errorResponse,
  getAllowedOrigin,
  handleCorsPreflight,
  jsonResponse,
  methodNotAllowedResponse,
} from "../_shared/admin-http.ts";

console.log("++admin-chats function started");

export default {
  fetch: withSupabase({ auth: "none" }, async (req: Request) => {
    const allowedOrigin = getAllowedOrigin();

    if (req.method === "OPTIONS") {
      return handleCorsPreflight(allowedOrigin);
    }

    if (req.method !== "GET") {
      return methodNotAllowedResponse(allowedOrigin);
    }

    const result = await getAdminChatsUseCase.execute();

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
