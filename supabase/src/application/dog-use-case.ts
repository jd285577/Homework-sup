import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { dogApiClient } from "../adapters/dog-api-client.ts";
import { dogPresenter } from "../presentation/dog-presenter.ts";

interface GetDogParams {
  chatId: number;
}

export const getDogUseCase = {
  execute: async ({ chatId }: GetDogParams) => {
    let result;
    try {
      result = await dogApiClient.getRandomDogImage();
    } catch {
      result = { type: "unavailable" as const };
    }

    if (result.type !== "success") {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: dogPresenter.dogUnavailable(),
      });
    }

    let sendResult;
    try {
      sendResult = await telegramApiBotClient.sendPhoto({
        chatId,
        photoUrl: result.imageUrl || "",
      });
    } catch {
      sendResult = { ok: false };
    }

    if (!sendResult.ok) {
      return telegramApiBotClient.sendMessage({
        chatId,
        text: dogPresenter.photoSendFailed(),
      });
    }

    return sendResult;
  },
};
