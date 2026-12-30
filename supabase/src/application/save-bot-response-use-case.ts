/**
 * Save Bot Response Use Case
 * 
 * Saves bot response message to database.
 * Used for logging message history for AI context.
 * 
 * Takes chatId, response text, role, and links back to the user message via parent_message_id.
 * Saves to messages table with role='assistant'.
 * 
 * Requirements:
 * - parentMessageId: ID of the user message in messages table (from saveIncomingMessageUseCase)
 * 
 * Note: For bot responses, telegram_message_id is NULL (only parent_message_id is set)
 * This satisfies the XOR constraint: exactly one of them must be NOT NULL.
 */

import { messagesDbAdapter } from "../adapters/messages-db-adapter.ts";

interface SaveBotResponseParams {
  chatId: number;
  text: string;
  role?: 'assistant' | 'system';
  parentTelegramMessageId: number; // Required: Telegram message ID of incoming message this responds to
}

export const saveBotResponseUseCase = {
  execute: async ({ 
    chatId, 
    text, 
    role = 'assistant',
    parentTelegramMessageId,
  }: SaveBotResponseParams): Promise<void> => {
    // For bot responses: telegram_message_id is NULL
    //                    parent_telegram_message_id = Telegram message ID of the incoming message this responds to
    await messagesDbAdapter.saveMessage({
      chat_id: chatId,
      text: text,
      role: role,
      telegram_message_id: null,
      parent_telegram_message_id: parentTelegramMessageId,
      created_at: new Date().toISOString(),
    });
  },
};
