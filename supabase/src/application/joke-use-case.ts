import { jokeApiClient } from "../adapters/joke-api-client.ts";
import { jokePresenter } from "../presentation/joke-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";

interface GetJokeParams {
  chatId: number;
  parentTelegramMessageId?: number;
  category?: string;
  parameterCount: number;
}

export const getJokeUseCase = {
  execute: async ({ chatId, parentTelegramMessageId, category, parameterCount }: GetJokeParams) => {
    if (parameterCount > 1) {
      const text = jokePresenter.invalidJokeRequest();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    const normalizedCategory = typeof category === "string" && category.trim()
      ? category.trim().toLowerCase()
      : undefined;

    let apiResult;
    try {
      apiResult = await jokeApiClient.getJoke(normalizedCategory);
    } catch {
      apiResult = { type: "unavailable" as const };
    }

    if (apiResult.type === "category_not_found") {
      const text = jokePresenter.jokeCategoryNotFound({
        category: normalizedCategory || "",
      });
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    if (apiResult.type !== "success") {
      const text = jokePresenter.jokeUnavailable();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    const responseText = jokePresenter.jokeSuccess({ joke: apiResult.joke! });
    await sendAndLogMessage(chatId, responseText, parentTelegramMessageId);
  },
};
