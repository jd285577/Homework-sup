/**
 * Get Admin Messages Use Case
 *
 * Возвращает одну страницу сообщений (5 шт.) по всем диалогам или по выбранному chatId
 * с метаданными пагинации согласно supabase/docs/api/admin-api.md.
 * Формирование всех сообщений успеха и ошибок делегируется getAdminMessagesPresenter.
 */

import {
  adminMessagesDbAdapter,
  type AdminMessageRow,
} from "../adapters/admin-messages-db-adapter.ts";
import { type AdminErrorPayload } from "../presentation/get-admin-chats-presenter.ts";
import {
  type AdminMessageData,
  type AdminMessagesResponse,
  getAdminMessagesPresenter,
} from "../presentation/get-admin-messages-presenter.ts";

export const ADMIN_MESSAGES_PAGE_SIZE = 5;

export type GetAdminMessagesResult =
  | { ok: true; status: 200; data: AdminMessagesResponse }
  | { ok: false; status: 400 | 404 | 500; error: AdminErrorPayload };

export interface GetAdminMessagesParams {
  rawChatId?: string | null;
  rawPage?: string | null;
}

const SIGNED_INT_RE = /^-?\d+$/;
const UNSIGNED_INT_RE = /^\d+$/;

function parseChatId(rawChatId: string | null | undefined):
  | { ok: true; value: number | null }
  | { ok: false } {
  if (rawChatId === undefined || rawChatId === null) {
    return { ok: true, value: null };
  }

  const trimmed = rawChatId.trim();
  if (!SIGNED_INT_RE.test(trimmed)) {
    return { ok: false };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return { ok: false };
  }

  return { ok: true, value: parsed };
}

function parsePage(rawPage: string | null | undefined):
  | { ok: true; value: number }
  | { ok: false } {
  if (rawPage === undefined || rawPage === null) {
    return { ok: true, value: 1 };
  }

  const trimmed = rawPage.trim();
  if (!UNSIGNED_INT_RE.test(trimmed)) {
    return { ok: false };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return { ok: false };
  }

  return { ok: true, value: parsed };
}

function mapMessageRow(row: AdminMessageRow): AdminMessageData {
  const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;

  return {
    id: row.id,
    chatId: row.chat_id,
    role: row.role,
    text: row.text,
    createdAt: row.created_at,
    chatFirstName: client?.first_name ?? null,
    chatLastName: client?.last_name ?? null,
    chatUsername: client?.username ?? null,
  };
}

export const getAdminMessagesUseCase = {
  execute: async ({
    rawChatId,
    rawPage,
  }: GetAdminMessagesParams): Promise<GetAdminMessagesResult> => {
    const parsedChatId = parseChatId(rawChatId);
    if (!parsedChatId.ok) {
      return {
        ok: false,
        status: 400,
        error: getAdminMessagesPresenter.invalidChatId(),
      };
    }

    const parsedPage = parsePage(rawPage);
    if (!parsedPage.ok) {
      return {
        ok: false,
        status: 400,
        error: getAdminMessagesPresenter.invalidPage(),
      };
    }

    const chatId = parsedChatId.value;
    const page = parsedPage.value;

    try {
      const totalItems = await adminMessagesDbAdapter.countMessages(chatId);

      if (chatId !== null && totalItems === 0) {
        const exists = await adminMessagesDbAdapter.chatExists(chatId);
        if (!exists) {
          return {
            ok: false,
            status: 404,
            error: getAdminMessagesPresenter.chatNotFound(),
          };
        }
      }

      const totalPages = totalItems === 0
        ? 0
        : Math.ceil(totalItems / ADMIN_MESSAGES_PAGE_SIZE);
      const hasNext = page < totalPages;
      const hasPrev = totalPages > 0 && page > 1;

      let messages: AdminMessageData[] = [];
      if (totalItems > 0 && page <= totalPages) {
        const from = (page - 1) * ADMIN_MESSAGES_PAGE_SIZE;
        const to = from + ADMIN_MESSAGES_PAGE_SIZE - 1;
        const rows = await adminMessagesDbAdapter.getMessagesRange({
          chatId,
          from,
          to,
        });

        // Из БД строки приходят от новых к старым (FR-3.2);
        // внутри страницы отдаём от старых к новым (FR-2.4).
        messages = rows.reverse().map(mapMessageRow);
      }

      return {
        ok: true,
        status: 200,
        data: getAdminMessagesPresenter.messagesLoaded({
          messages,
          pagination: {
            page,
            pageSize: ADMIN_MESSAGES_PAGE_SIZE,
            totalItems,
            totalPages,
            hasNext,
            hasPrev,
          },
          chatId,
        }),
      };
    } catch (error) {
      console.error(
        "[get-admin-messages-use-case] Failed to load messages:",
        error instanceof Error ? error.message : error,
      );
      return {
        ok: false,
        status: 500,
        error: getAdminMessagesPresenter.messagesUnavailable(),
      };
    }
  },
};
