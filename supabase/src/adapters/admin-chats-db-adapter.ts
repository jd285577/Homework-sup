/**
 * Admin Chats Database Adapter
 *
 * Читает список диалогов с последним сообщением через READ-ONLY представление
 * public.admin_chats_view (без функций, процедур и триггеров в БД).
 */

import { supabaseClient } from "./supabase-db-client.ts";
import { type Database } from "../../functions/database.types.ts";

export type AdminChatViewRow =
  Database["public"]["Views"]["admin_chats_view"]["Row"];

export const adminChatsDbAdapter = {
  getAdminChats: async (): Promise<AdminChatViewRow[]> => {
    const { data, error } = await supabaseClient
      .from("admin_chats_view")
      .select(
        "chat_id, first_name, last_name, username, last_message_id, last_message_text, last_message_role, last_message_created_at",
      )
      .order("last_message_created_at", { ascending: false })
      .order("last_message_id", { ascending: false });

    if (error) {
      throw new Error(`Failed to load admin chats: ${error.message}`);
    }

    return data ?? [];
  },
};
