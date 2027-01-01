/**
 * Get Admin Chats Use Case
 *
 * Загружает список диалогов с последним сообщением от любого автора
 * и передаёт результат в getAdminChatsPresenter.
 */

import { adminChatsDbAdapter } from "../adapters/admin-chats-db-adapter.ts";
import {
  type AdminChatData,
  type AdminChatsResponse,
  type AdminErrorPayload,
  getAdminChatsPresenter,
} from "../presentation/get-admin-chats-presenter.ts";

export type GetAdminChatsResult =
  | { ok: true; status: 200; data: AdminChatsResponse }
  | { ok: false; status: 500; error: AdminErrorPayload };

export const getAdminChatsUseCase = {
  execute: async (): Promise<GetAdminChatsResult> => {
    try {
      const rows = await adminChatsDbAdapter.getAdminChats();

      const chats: AdminChatData[] = [];
      for (const row of rows) {
        if (
          row.chat_id === null ||
          row.last_message_text === null ||
          row.last_message_role === null ||
          row.last_message_created_at === null
        ) {
          continue;
        }

        chats.push({
          chatId: row.chat_id,
          firstName: row.first_name,
          lastName: row.last_name,
          username: row.username,
          lastMessageText: row.last_message_text,
          lastMessageRole: row.last_message_role,
          lastMessageCreatedAt: row.last_message_created_at,
        });
      }

      return {
        ok: true,
        status: 200,
        data: getAdminChatsPresenter.chatsLoaded(chats),
      };
    } catch (error) {
      console.error(
        "[get-admin-chats-use-case] Failed to load chats:",
        error instanceof Error ? error.message : error,
      );
      return {
        ok: false,
        status: 500,
        error: getAdminChatsPresenter.chatsUnavailable(),
      };
    }
  },
};
