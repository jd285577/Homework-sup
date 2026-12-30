/**
 * Telegram Webhook Use Case
 * 
 * Обёрнутый coordinator use case, который координирует весь процесс обработки Telegram webhook:
 * 1. Парсит входящее сообщение (это делает Presentation handler)
 * 2. Маршрутизирует на соответствующий use case по команде
 * 3. Принимает бизнес-решение о логировании сообщений
 * 
 * Presentation Layer отвечает ТОЛЬКО за парсинг и маршрутизацию входящего update,
 * вся остальная ответственность — здесь (в Application Layer).
 */

import { convertCurrencyUseCase } from "./convert-currency-use-case.ts";
import { checkWeatherUseCase } from "./weather-use-case.ts";
import { getJokeUseCase } from "./joke-use-case.ts";
import { getDogUseCase } from "./dog-use-case.ts";
import { requestHelpUseCase } from "./request-help-use-case.ts";
import { startBotUseCase } from "./start-bot-use-case.ts";
import { saveIncomingMessageUseCase } from "./save-incoming-message-use-case.ts";

export type CommandType = 'convert' | 'weather' | 'joke' | 'dog' | 'start' | 'help' | 'unknown';

interface TelegramWebhookParams {
  chatId: number;
  telegramMessageId: number;    // ID of incoming message from Telegram
  sentAt: Date;                 // Время отправки сообщения пользователем
  command?: string;
  args: string[];
  firstName?: string;
  lastName?: string;
  username?: string;
  messageText?: string;
}

/**
 * Telegram Webhook Use Case
 * 
 * Принимает: chatId, команда и её аргументы, имя пользователя (опционально)
 * 
 * Выполняет:
 * - Маршрутизирует на use case соответствующей команды (convert/weather/joke/dog/help/start)
 * - Каждый use case отвечает за отправку своего ответа пользователю
 * - Каждый use case отвечает за логирование своего ответа (через saveBotResponseUseCase)
 * - Если команда неизвестна → вызвать requestHelpUseCase
 */
export const telegramWebhookUseCase = {
  execute: async ({ 
    chatId, 
    telegramMessageId,
    sentAt,
    command, 
    args, 
    firstName, 
    lastName,
    username,
    messageText 
  }: TelegramWebhookParams) => {

    let telegramMessageIdOrUndefined: number | undefined = undefined;

    // 1️⃣ Сохранить входящее сообщение (если текст непустой)
    if (messageText && messageText.trim()) {
      try {
        const {duplicate} = await saveIncomingMessageUseCase.execute({ 
          chatId, 
          text: messageText,
          telegramMessageId,
          sentAt,
          firstName,
          lastName,
          username,
        });

        if(duplicate) {
          console.info(`[telegram-webhook-use-case] Duplicate incoming message ignored: chatId=${chatId}, telegramMessageId=${telegramMessageId}`);
          return;  // Не обрабатывать повторно доставленное сообщение
        }

        telegramMessageIdOrUndefined = telegramMessageId;
      } catch (error) {
        // Ошибка логирования входящего — не критична, продолжаем обработку
        console.error('[telegram-webhook-use-case] Failed to save incoming message:', error);
      }
    }

    const commonParams = { 
          chatId,
          parentTelegramMessageId: telegramMessageIdOrUndefined,
        };

    // 2️⃣ Маршрутизировать на use case команды
    switch (command) {
      case 'convert':
        return await convertCurrencyUseCase.execute({
          ...commonParams,
          amountText: args[0],
          base: args[1],
          quote: args[2],
          parameterCount: args.length,
        });

      case 'weather':
        return await checkWeatherUseCase.execute({
          ...commonParams,
          city: args.join(" ") || undefined,
        });

      case 'joke':
        return await getJokeUseCase.execute({
          ...commonParams,
          category: args[0],
          parameterCount: args.length,
        });

      case 'dog':
        return await getDogUseCase.execute({ 
          ...commonParams,
        });

      case 'start':
        return await startBotUseCase.execute({ 
          ...commonParams,
          firstName 
        });

      case 'help':
      default:
        return await requestHelpUseCase.execute({ 
          ...commonParams,
        });
    }
  },
};
