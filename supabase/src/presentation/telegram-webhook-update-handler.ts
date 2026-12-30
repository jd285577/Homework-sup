
import { telegramWebhookUseCase } from "../application/telegram-webhook-use-case.ts";

export interface TelegramUpdate {
  message?: {
    message_id: number;
    date: number; // Unix time отправки сообщения пользователем (секунды)
    chat: {
      id: number;
    };
    from?: {
      first_name?: string;
      last_name?: string;
      username?: string;
    };
    text?: string;
  };
}

export interface ParsedCommand {
  command?: string;
  args: string[];
}

export const parseTelegramCommand = (
  text: string | undefined,
): ParsedCommand => {
  if (!text) {
    return { args: [] };
  }

  const [rawCommand, ...args] = text.trim().split(/\s+/);

  if (!rawCommand?.startsWith("/")) {
    return { args: [] };
  }

  const command = rawCommand
    .slice(1)
    .replace(/@[\w]+$/, "")
    .toLowerCase();

  if (!command) {
    return { args: [] };
  }

  return {
    command,
    args,
  };
};

/**
 * Presentation Layer: только парсинг и маршрутизация в Application Layer
 * 
 * Больше нет commandHandlers таблицы — это был просто оборачиватель.
 * Все решения о логировании, маршрутизации и обработке команд 
 * принимает telegramWebhookUseCase в Application Layer.
 */
export const handleTelegramUpdate = async (
  update: TelegramUpdate,
): Promise<void> => {
  const message = update.message;

  // Игнорируем update без нового текстового сообщения (фото, стикеры, голос, edited_message)
  if (!message || typeof message.text !== "string" || !message.text.trim()) return;

  const chatId = message.chat.id;
  const telegramMessageId = message.message_id;
  const sentAt = new Date(message.date * 1000);
  const firstName = message.from?.first_name;
  const lastName = message.from?.last_name;
  const username = message.from?.username;

  const { command, args } = parseTelegramCommand(message.text);

  // Presentation передаёт всё напрямую в Application Layer
  // Application решает: что делать с командой, логировать ли, обрабатывать ли
  await telegramWebhookUseCase.execute({ 
    chatId, 
    telegramMessageId,
    sentAt,
    command: command || 'help',  // Неизвестная команда или текст = вызвать help
    args, 
    firstName,
    lastName,
    username,
    messageText: message.text,
  });
};
