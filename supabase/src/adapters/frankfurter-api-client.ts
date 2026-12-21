interface FrankfurterApiResponse {
  type: "success" | "unavailable" | "invalid_response" | "unknown_currency";
  date?: string;
  rate?: number;
  status?: number;
  reason?: string;
  unknownCurrency?: string;
}

export const frankfurterApiClient = {
  async getRate(base: string, quote: string): Promise<FrankfurterApiResponse> {
    let response: Response;

    try {
      response = await fetch(
        `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(base.toLowerCase())}/${encodeURIComponent(quote.toLowerCase())}`,
      );
    } catch {
      return { type: "unavailable", reason: "network_error" };
    }

    if (response.status === 422) {
      let unknownCurrency: string | undefined;

      try {
        const data = await response.json();
        const match = data?.message?.match(/invalid currency:\s*([A-Z]{3})/i);
        unknownCurrency = match?.[1]?.toUpperCase();
      } catch {}

      return {
        type: "unknown_currency",
        status: 422,
        unknownCurrency,
      };
    }

    if (response.status === 404) {
      return { type: "unavailable", status: 404 };
    }

    if (!response.ok) {
      return { type: "unavailable", status: response.status };
    }

    let data: any;
    try {
      data = await response.json();
    } catch {
      return { type: "invalid_response" };
    }

    const isValidResponse =
      typeof data?.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(data.date) &&
      typeof data?.base === "string" &&
      data.base.toUpperCase() === base.toUpperCase() &&
      typeof data?.quote === "string" &&
      data.quote.toUpperCase() === quote.toUpperCase() &&
      typeof data?.rate === "number" &&
      Number.isFinite(data.rate) &&
      data.rate > 0;

    if (!isValidResponse) {
      return { type: "invalid_response" };
    }

    return { type: "success", date: data.date, rate: data.rate };
  },
};
