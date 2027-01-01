export type AdminMessageRole = "user" | "assistant" | "system";

export interface AdminChatData {
  chatId: number;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  lastMessageText: string;
  lastMessageRole: AdminMessageRole;
  lastMessageCreatedAt: string;
}

export interface AdminChatItem {
  chatId: number;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  lastMessage: {
    text: string;
    role: AdminMessageRole;
    createdAt: string;
  };
}

export interface AdminChatsResponse {
  chats: AdminChatItem[];
}

export interface AdminErrorPayload {
  code: string;
  message: string;
}

export function toIsoUtc(value: string): string {
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const withTimezone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : `${normalized}Z`;
  return new Date(withTimezone).toISOString();
}

export const getAdminChatsPresenter = {
  chatsLoaded(chats: AdminChatData[]): AdminChatsResponse {
    return {
      chats: chats.map((chat) => ({
        chatId: chat.chatId,
        firstName: chat.firstName,
        lastName: chat.lastName,
        username: chat.username,
        lastMessage: {
          text: chat.lastMessageText,
          role: chat.lastMessageRole,
          createdAt: toIsoUtc(chat.lastMessageCreatedAt),
        },
      })),
    };
  },

  chatsUnavailable(): AdminErrorPayload {
    return {
      code: "INTERNAL_ERROR",
      message: "Внутренняя ошибка сервера. Попробуйте позже.",
    };
  },
};
