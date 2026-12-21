interface ConvertedParams {
  amount: number;
  base: string;
  quote: string;
  converted: number;
  date: string;
  rate: number;
}

interface UnknownCurrencyParams {
  currency: string;
}

export const convertCurrencyPresenter = {
  converted({ amount, base, quote, converted, date, rate }: ConvertedParams): string {
    const formatNumber = (value: number): string => new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 4,
      useGrouping: true,
    }).format(value);

    return `💱 ${formatNumber(amount)} ${base} = ${formatNumber(converted)} ${quote}\nКурс на ${date}: 1 ${base} = ${formatNumber(rate)} ${quote}`;
  },

  invalidRequest(): string {
    return "🤔 Не понял запрос.\nФормат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR";
  },

  unknownCurrency({ currency }: UnknownCurrencyParams): string {
    return `❌ Не знаю такую валюту (${currency}).\nФормат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR`;
  },

  currencyUnavailable(): string {
    return "⚠️ Сервис курсов сейчас недоступен, попробуй позже.";
  },

  currencyInvalidResponse(): string {
    return "⚠️ Сервис курсов вернул некорректные данные, попробуй позже.";
  },
};
