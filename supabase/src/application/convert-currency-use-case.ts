import { frankfurterApiClient } from "../adapters/frankfurter-api-client.ts";
import { convertCurrencyPresenter } from "../presentation/convert-currency-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";

interface ConvertCurrencyParams {
  chatId: number;
  parentTelegramMessageId?: number;
  amountText?: string;
  base?: string;
  quote?: string;
  parameterCount: number;
}

export const convertCurrencyUseCase = {
  execute: async ({ chatId, parentTelegramMessageId, amountText, base, quote, parameterCount }: ConvertCurrencyParams) => {
    const normalizedBase = typeof base === "string" ? base.toUpperCase() : undefined;
    const normalizedQuote = typeof quote === "string" ? quote.toUpperCase() : undefined;

    if (
      parameterCount !== 3 ||
      !/^\d+(?:[.,]\d+)?$/.test(amountText || "") ||
      !/^[A-Z]{3}$/.test(normalizedBase || "") ||
      !/^[A-Z]{3}$/.test(normalizedQuote || "")
    ) {
      const text = convertCurrencyPresenter.invalidRequest();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    const amount = Number(amountText!.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      const text = convertCurrencyPresenter.invalidRequest();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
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
      const text = convertCurrencyPresenter.unknownCurrency({
        currency: ((rateResult as { unknownCurrency?: string }).unknownCurrency || normalizedQuote)!,
      });
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    if (rateResult.type === "invalid_response") {
      const text = convertCurrencyPresenter.currencyInvalidResponse();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    if (rateResult.type !== "success") {
      const text = convertCurrencyPresenter.currencyUnavailable();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    const responseText = convertCurrencyPresenter.converted({
      amount,
      base: normalizedBase!,
      quote: normalizedQuote!,
      converted: amount * (rateResult.rate || 1),
      date: rateResult.date || "",
      rate: rateResult.rate || 1,
    });
    
    await sendAndLogMessage(chatId, responseText, parentTelegramMessageId);    
  },
};
