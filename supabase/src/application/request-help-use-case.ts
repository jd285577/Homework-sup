import { requestHelpPresenter } from "../presentation/request-help-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";

interface RequestHelpParams {
  chatId: number;
  parentTelegramMessageId?: number;
}

export const requestHelpUseCase = {
  execute: async ({ chatId, parentTelegramMessageId }: RequestHelpParams) => {
    const text = requestHelpPresenter.helpRequested();

    await sendAndLogMessage(chatId, text, parentTelegramMessageId);
  },
};
