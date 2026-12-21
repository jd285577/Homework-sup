interface LocationData {
  name: string;
  country: string;
  localtime: string;
}

interface CurrentWeatherData {
  temp_c: number;
  feelslike_c: number;
  condition: {
    text: string;
  };
  wind_kph: number;
  humidity: number;
}

interface WeatherSuccessParams {
  location: LocationData;
  current: CurrentWeatherData;
}

interface WeatherCityNotFoundParams {
  city: string;
}

export const weatherPresenter = {
  weatherSuccess({ location, current }: WeatherSuccessParams): string {
    return `🌤 ${location.name}, ${location.country} (${location.localtime})\n${current.condition.text}, ${current.temp_c}°C (ощущается как ${current.feelslike_c}°C)\nВетер ${current.wind_kph} км/ч, влажность ${current.humidity}%`;
  },

  invalidWeatherRequest(): string {
    return "🤔 Не указан город.\nФормат: /weather <город>\nНапример: /weather Минск";
  },

  weatherCityNotFound({ city }: WeatherCityNotFoundParams): string {
    return `❌ Не нашёл город «${city}».\nФормат: /weather <город>\nНапример: /weather Минск`;
  },

  weatherUnavailable(): string {
    return "⚠️ Сервис погоды сейчас недоступен, попробуй позже.";
  },

  weatherInvalidResponse(): string {
    return "⚠️ Сервис погоды вернул некорректные данные, попробуй позже.";
  },
};
