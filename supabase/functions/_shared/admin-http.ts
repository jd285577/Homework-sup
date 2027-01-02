/**
 * Общие HTTP/CORS-утилиты для admin Edge Functions.
 */

export function getAllowedOrigin(): string {
  return Deno.env.get("ADMIN_ALLOWED_ORIGIN")?.trim() || "*";
}

export function getWithCorsHeaders(): Record<string, string[]> {
  return {
        origin: [getAllowedOrigin()],
        methods: ["GET", "OPTIONS"],
          allowedHeaders: [
            "Content-Type",
            "Authorization",
            "apikey",
            "x-client-info",
          ],
      }
}

export function jsonResponse(
  body: unknown,
  status: number
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return jsonResponse({ error: { code, message } }, status);
}

