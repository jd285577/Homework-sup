import { startBotPresenter } from "../presentation/start-bot-presenter.ts";
import { sendAndLogMessage } from "./send-and-log-message.ts";

interface StartBotParams {
  chatId: number;
  parentTelegramMessageId?: number;
  firstName?: string;
}

export const startBotUseCase = {
  execute: async ({ chatId, parentTelegramMessageId, firstName }: StartBotParams) => {
    const text = startBotPresenter.started({ firstName });
    await sendAndLogMessage(chatId, text, parentTelegramMessageId);
  },
};
