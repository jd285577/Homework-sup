import { config } from "../config.ts";

interface WeatherData {
  location: {
    name: string;
    country: string;
    localtime: string;
  };
  current: {
    temp_c: number;
    feelslike_c: number;
    condition: {
      text: string;
    };
    wind_kph: number;
    humidity: number;
  };
}

interface WeatherApiResponse {
  type: "success" | "unavailable" | "invalid_response" | "city_not_found";
  data?: WeatherData;
  status?: number;
  reason?: string;
}

export const weatherApiClient = {
  async getWeather(city: string): Promise<WeatherApiResponse> {
    if (!config.weatherApiKey) {
      return { type: "unavailable", status: 401 };
    }

    const url = new URL("https://api.weatherapi.com/v1/current.json");
    url.searchParams.set("key", config.weatherApiKey);
    url.searchParams.set("q", city);
    url.searchParams.set("lang", "ru");

    let response: Response;
    try {
      response = await fetch(url);
    } catch {
      return { type: "unavailable", reason: "network_error" };
    }

    if (response.status === 400) {
      try {
        const errorData = await response.json();
        if (errorData?.error?.code === 1006) {
          return { type: "city_not_found", status: 400 };
        }
      } catch {}

      return { type: "unavailable", status: response.status };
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
      typeof data?.location?.name === "string" &&
      typeof data?.location?.country === "string" &&
      typeof data?.location?.localtime === "string" &&
      typeof data?.current?.temp_c === "number" &&
      typeof data?.current?.feelslike_c === "number" &&
      typeof data?.current?.condition?.text === "string" &&
      typeof data?.current?.wind_kph === "number" &&
      typeof data?.current?.humidity === "number";

    if (!isValidResponse) {
      return { type: "invalid_response" };
    }

    return { type: "success", data };
  },
};
