import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { weatherApiClient } from "../adapters/weather-api-client.ts";
import { weatherPresenter } from "../presentation/weather-presenter.ts";

interface CheckWeatherParams {
  chatId: number;
  city?: string;
}

export const checkWeatherUseCase = {
  execute: async ({ chatId, city }: CheckWeatherParams) => {
    const normalizedCity = typeof city === "string" ? city.trim() : "";

    if (!normalizedCity) {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: weatherPresenter.invalidWeatherRequest(),
      });
    }

    let result;
    try {
      result = await weatherApiClient.getWeather(normalizedCity);
    } catch {
      result = { type: "unavailable" as const };
    }

    if (result.type === "city_not_found") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: weatherPresenter.weatherCityNotFound({ city: normalizedCity }),
      });
    }

    if (result.type === "invalid_response") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: weatherPresenter.weatherInvalidResponse(),
      });
    }

    if (result.type !== "success") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: weatherPresenter.weatherUnavailable(),
      });
    }

    return telegramApiBotClient.sendMessage({
      chatId,
      text: weatherPresenter.weatherSuccess({
        location: result.data!.location,
        current: result.data!.current,
      }),
    });
  },
};
