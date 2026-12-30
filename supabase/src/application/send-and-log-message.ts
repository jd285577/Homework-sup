/**
 * Utility для отправки сообщения и логирования в БД
 * 
 * Инкапсулирует повторяющийся паттерн:
 * 1. Отправить сообщение через Telegram API
 * 2. Если успешно — сохранить в БД с parent message ID
 * 3. Если ошибка отправки — просто логировать в консоль
 * 4. Если ошибка БД — не бросать, продолжить
 */

import { telegramApiBotClient } from "../adapters/telegram-api-bot-clients.ts";
import { saveBotResponseUseCase } from "./save-bot-response-use-case.ts";

export async function sendAndLogMessage(
  chatId: number,
  text: string,
  parentTelegramMessageId?: number,
): Promise<void> {
  // 1. Отправить сообщение
  const result = await telegramApiBotClient.sendMessage({ chatId, text });

  if(!parentTelegramMessageId){
    console.warn('[send-and-log-message] No parent telegram message id (incoming message was not saved), response is not logged:', text);
    return;
  }

  // 2. Если успешно отправлено — логировать в БД
  if (result.ok) {
    try {
      await saveBotResponseUseCase.execute({
        chatId,
        text,
        role: 'assistant',
        parentTelegramMessageId
      });
    } catch (error) {
      // Ошибка логирования не критична
      console.error('[send-and-log-message] Failed to log response:', error);
    }
  }
  // Если отправка упала — просто логируем в консоль, но не бросаем ошибку
  // (пользователь все равно получит ошибку от Telegram если проблема была в API)
}
