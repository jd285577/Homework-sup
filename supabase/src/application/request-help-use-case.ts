import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { requestHelpPresenter } from "../presentation/request-help-presenter.ts";

interface RequestHelpParams {
  chatId: number;
}

export const requestHelpUseCase = {
  execute: async ({ chatId }: RequestHelpParams) => telegramApiBotClient.sendMessage({
    chatId,
    text: requestHelpPresenter.helpRequested(),
  }),
};
