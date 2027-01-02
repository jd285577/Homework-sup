import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import { pipeline } from "npm:@supabase/middleware";
import { withCors } from "npm:@supabase/middleware/cors";
import { getAdminChatsUseCase } from "../../src/application/get-admin-chats-use-case.ts";
import {
  errorResponse,
  getWithCorsHeaders,
  jsonResponse,
} from "../_shared/admin-http.ts";

console.log("++admin-chats function started");

export default {
  fetch:pipeline([
    withCors(getWithCorsHeaders()),
    withSupabase({ auth: "none", cors: "disabled"})
  ],   
   async (_) => {

    const result = await getAdminChatsUseCase.execute();

    if (!result.ok) {
      return errorResponse(
        result.status,
        result.error.code,
        result.error.message
      );
    }

    return jsonResponse(result.data, result.status);
  }),
};
