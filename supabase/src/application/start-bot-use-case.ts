import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { startBotPresenter } from "../presentation/start-bot-presenter.ts";

interface StartBotParams {
  chatId: number;
  firstName?: string;
}

export const startBotUseCase = {
  execute: async ({ chatId, firstName }: StartBotParams) => telegramApiBotClient.sendMessage({
    chatId,
    text: startBotPresenter.started({ firstName }),
  }),
};
