import {
  type AdminErrorPayload,
  type AdminMessageRole,
  toIsoUtc,
} from "./get-admin-chats-presenter.ts";

export interface AdminMessageData {
  id: number;
  chatId: number;
  role: AdminMessageRole;
  text: string;
  createdAt: string;
  chatFirstName: string | null;
  chatLastName: string | null;
  chatUsername: string | null;
}

export interface AdminMessagesPaginationData {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface MessagesLoadedParams {
  messages: AdminMessageData[];
  pagination: AdminMessagesPaginationData;
  chatId: number | null;
}

export interface AdminMessageItem {
  id: number;
  chatId: number;
  role: AdminMessageRole;
  text: string;
  createdAt: string;
  chat: {
    firstName: string | null;
    lastName: string | null;
    username: string | null;
  };
}

export interface AdminMessagesResponse {
  messages: AdminMessageItem[];
  pagination: AdminMessagesPaginationData;
  filter: {
    chatId: number | null;
  };
}

export const getAdminMessagesPresenter = {
  messagesLoaded({
    messages,
    pagination,
    chatId,
  }: MessagesLoadedParams): AdminMessagesResponse {
    return {
      messages: messages.map((message) => ({
        id: message.id,
        chatId: message.chatId,
        role: message.role,
        text: message.text,
        createdAt: toIsoUtc(message.createdAt),
        chat: {
          firstName: message.chatFirstName,
          lastName: message.chatLastName,
          username: message.chatUsername,
        },
      })),
      pagination,
      filter: {
        chatId,
      },
    };
  },

  invalidChatId(): AdminErrorPayload {
    return {
      code: "INVALID_CHAT_ID",
      message: "Параметр chatId должен быть целым числом.",
    };
  },

  invalidPage(): AdminErrorPayload {
    return {
      code: "INVALID_PAGE",
      message: "Параметр page должен быть целым числом >= 1.",
    };
  },

  chatNotFound(): AdminErrorPayload {
    return {
      code: "CHAT_NOT_FOUND",
      message: "Диалог с указанным chatId не найден.",
    };
  },

  messagesUnavailable(): AdminErrorPayload {
    return {
      code: "INTERNAL_ERROR",
      message: "Внутренняя ошибка сервера. Попробуйте позже.",
    };
  },
};
