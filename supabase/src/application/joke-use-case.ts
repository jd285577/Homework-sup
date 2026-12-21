import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { jokeApiClient } from "../adapters/joke-api-client.ts";
import { jokePresenter } from "../presentation/joke-presenter.ts";

interface GetJokeParams {
  chatId: number;
  category?: string;
  parameterCount: number;
}

export const getJokeUseCase = {
  execute: async ({ chatId, category, parameterCount }: GetJokeParams) => {
    if (parameterCount > 1) {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: jokePresenter.invalidJokeRequest(),
      });
    }

    const normalizedCategory = typeof category === "string" && category.trim()
      ? category.trim().toLowerCase()
      : undefined;

    let result;
    try {
      result = await jokeApiClient.getJoke(normalizedCategory);
    } catch {
      result = { type: "unavailable" as const };
    }

    if (result.type === "category_not_found") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: jokePresenter.jokeCategoryNotFound({
          category: normalizedCategory || "",
        }),
      });
    }

    if (result.type !== "success") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: jokePresenter.jokeUnavailable(),
      });
    }

    return telegramApiBotClient.sendMessage({
      chatId,
      text: jokePresenter.jokeSuccess({ joke: result.joke! }),
    });
  },
};
