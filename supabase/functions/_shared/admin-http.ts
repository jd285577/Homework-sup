/**
 * Общие HTTP/CORS-утилиты для admin Edge Functions.
 */

export function getAllowedOrigin(): string {
  return Deno.env.get("ADMIN_ALLOWED_ORIGIN")?.trim() || "*";
}

export function getCorsHeaders(allowedOrigin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, apikey, x-client-info",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleCorsPreflight(allowedOrigin: string): Response {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(allowedOrigin),
  });
}

export function jsonResponse(
  body: unknown,
  status: number,
  allowedOrigin: string,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...getCorsHeaders(allowedOrigin),
      ...extraHeaders,
    },
  });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  allowedOrigin: string,
  extraHeaders?: Record<string, string>,
): Response {
  return jsonResponse({ error: { code, message } }, status, allowedOrigin, extraHeaders);
}

export function methodNotAllowedResponse(allowedOrigin: string): Response {
  return errorResponse(
    405,
    "METHOD_NOT_ALLOWED",
    "Поддерживаются только методы GET и OPTIONS.",
    allowedOrigin,
    { Allow: "GET, OPTIONS" },
  );
}
