/**
 * Save Incoming Message Use Case
 * 
 * Saves incoming text message from user to database.
 * Also registers/updates client profile in clients table.
 * Used for logging message history for AI context.
 * 
 * Takes chatId, message text, and optional Telegram profile info.
 * Saves to messages table with role='user'.
 * Registers client with their Telegram profile info.
 * 
 * Returns the message ID from database for use as parent_message_id in bot responses.
 */

import { messagesDbAdapter } from "../adapters/messages-db-adapter.ts";
import { clientsDbAdapter } from "../adapters/clients-db-adapter.ts";

interface SaveIncomingMessageParams {
  chatId: number;
  text: string;
  telegramMessageId: number;  // Required: Telegram message ID of the incoming message
  sentAt: Date;               // Time the user sent the message (message.date * 1000)
  firstName?: string;
  lastName?: string;
  username?: string;
}

export const saveIncomingMessageUseCase = {
  execute: async ({ 
    chatId, 
    text,
    telegramMessageId,
    sentAt,
    firstName,
    lastName,
    username,
  }: SaveIncomingMessageParams): Promise<{ duplicate: boolean }> => {
    // 1. Register or update client with Telegram profile info
    await clientsDbAdapter.ensureClientExists({
      chat_id: chatId,
      first_name: firstName || null,
      last_name: lastName || null,
      username: username || null,
      last_message_at: new Date().toISOString(),
    });

    // 2. Save incoming message
    // For incoming messages: telegram_message_id MUST be set, parent_telegram_message_id is NULL
    return await messagesDbAdapter.saveMessage({
      chat_id: chatId,
      text: text,
      role: 'user',
      telegram_message_id: telegramMessageId,
      parent_telegram_message_id: null,
      created_at: sentAt.toISOString(),
    });
  },
};
