import { weatherApiClient } from "../adapters/weather-api-client.ts";
import { weatherPresenter } from "../presentation/weather-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";

interface CheckWeatherParams {
  chatId: number;
  parentTelegramMessageId?: number;
  city?: string;
}

export const checkWeatherUseCase = {
  execute: async ({ chatId, parentTelegramMessageId, city }: CheckWeatherParams) => {
    const normalizedCity = typeof city === "string" ? city.trim() : "";

    if (!normalizedCity) {
      const text = weatherPresenter.invalidWeatherRequest();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    let apiResult;
    try {
      apiResult = await weatherApiClient.getWeather(normalizedCity);
    } catch {
      apiResult = { type: "unavailable" as const };
    }

    if (apiResult.type === "city_not_found") {
      const text = weatherPresenter.weatherCityNotFound({ city: normalizedCity });
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    if (apiResult.type === "invalid_response") {
      const text = weatherPresenter.weatherInvalidResponse();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    if (apiResult.type !== "success") {
      const text = weatherPresenter.weatherUnavailable();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    const responseText = weatherPresenter.weatherSuccess({
      location: apiResult.data!.location,
      current: apiResult.data!.current,
    });
    await sendAndLogMessage(chatId, responseText, parentTelegramMessageId);
  },
};
