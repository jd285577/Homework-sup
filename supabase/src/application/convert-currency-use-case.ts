import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { frankfurterApiClient } from "../adapters/frankfurter-api-client.ts";
import { convertCurrencyPresenter } from "../presentation/convert-currency-presenter.ts";

interface ConvertCurrencyParams {
  chatId: number;
  amountText?: string;
  base?: string;
  quote?: string;
  parameterCount: number;
}

export const convertCurrencyUseCase = {
  execute: async ({ chatId, amountText, base, quote, parameterCount }: ConvertCurrencyParams) => {
    const normalizedBase = typeof base === "string" ? base.toUpperCase() : undefined;
    const normalizedQuote = typeof quote === "string" ? quote.toUpperCase() : undefined;

    if (
      parameterCount !== 3 ||
      !/^\d+(?:[.,]\d+)?$/.test(amountText || "") ||
      !/^[A-Z]{3}$/.test(normalizedBase || "") ||
      !/^[A-Z]{3}$/.test(normalizedQuote || "")
    ) {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: convertCurrencyPresenter.invalidRequest(),
      });
    }

    const amount = Number(amountText!.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: convertCurrencyPresenter.invalidRequest(),
      });
    }

    let rateResult;
    try {
      if (normalizedBase === normalizedQuote) {
        rateResult = { type: "success" as const, date: new Date().toISOString().slice(0, 10), rate: 1 };
      } else {
        rateResult = await frankfurterApiClient.getRate(normalizedBase!, normalizedQuote!);
      }
    } catch {
      rateResult = { type: "unavailable" as const };
    }

    if (rateResult.type === "unknown_currency") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: convertCurrencyPresenter.unknownCurrency({
          currency: (rateResult as any).unknownCurrency || normalizedQuote,
        }),
      });
    }

    if (rateResult.type === "invalid_response") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: convertCurrencyPresenter.currencyInvalidResponse(),
      });
    }

    if (rateResult.type !== "success") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: convertCurrencyPresenter.currencyUnavailable(),
      });
    }

    return telegramApiBotClient.sendMessage({
      chatId,
      text: convertCurrencyPresenter.converted({
        amount,
        base: normalizedBase!,
        quote: normalizedQuote!,
        converted: amount * (rateResult.rate || 1),
        date: rateResult.date || "",
        rate: rateResult.rate || 1,
      }),
    });
  },
};
