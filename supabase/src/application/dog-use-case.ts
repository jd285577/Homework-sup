import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { dogApiClient } from "../adapters/dog-api-client.ts";
import { dogPresenter } from "../presentation/dog-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";
import { saveBotResponseUseCase } from "./save-bot-response-use-case.ts";

interface GetDogParams {
  chatId: number;
  parentTelegramMessageId?: number;
}

export const getDogUseCase = {
  execute: async ({ chatId, parentTelegramMessageId }: GetDogParams) => {
    let apiResult;
    try {
      apiResult = await dogApiClient.getRandomDogImage();
    } catch {
      apiResult = { type: "unavailable" as const };
    }

    if (apiResult.type !== "success") {
      const text = dogPresenter.dogUnavailable();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    let sendResult;
    try {
      sendResult = await telegramApiBotClient.sendPhoto({
        chatId,
        photoUrl: apiResult.imageUrl || "",
      });
    } catch {
      sendResult = { ok: false };
    }

    if (!sendResult.ok) {
      const text = dogPresenter.photoSendFailed();
      await sendAndLogMessage(chatId, text, parentTelegramMessageId);
      return;
    }

    // Фото успешно отправлено — логируем ответ с адресом
    const photoLog = `[фото] ${apiResult.imageUrl || "unknown"}`;
    if (parentTelegramMessageId) {
      try {
        await saveBotResponseUseCase.execute({
          chatId,
          parentTelegramMessageId,
          text: photoLog,
        });
      } catch (error) {
        // Ошибка логирования не должна влиять на ответ пользователю
        console.error('[dog-use-case] Failed to log photo response:', error);
      }
    }
  },
};
