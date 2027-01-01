/**
 * Admin Messages Database Adapter
 *
 * Выполняет параметризованную выборку сообщений и проверку существования диалога
 * исключительно через методы SDK supabase-js (без склейки и интерполяции строк).
 */

import { supabaseClient } from "./supabase-db-client.ts";
import { type Database } from "../../functions/database.types.ts";

export type MessageRole = Database["public"]["Enums"]["message_role"];

export interface AdminMessageRow {
  id: number;
  chat_id: number;
  role: MessageRole;
  text: string;
  created_at: string;
  clients:
    | {
        first_name: string | null;
        last_name: string | null;
        username: string | null;
      }
    | {
        first_name: string | null;
        last_name: string | null;
        username: string | null;
      }[]
    | null;
}

export const adminMessagesDbAdapter = {
  chatExists: async (chatId: number): Promise<boolean> => {
    const { data, error } = await supabaseClient
      .from("clients")
      .select("chat_id")
      .eq("chat_id", chatId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to check chat existence: ${error.message}`);
    }

    return data !== null;
  },

  countMessages: async (chatId: number | null): Promise<number> => {
    let query = supabaseClient
      .from("messages")
      .select("id", { count: "exact", head: true });

    if (chatId !== null) {
      query = query.eq("chat_id", chatId);
    }

    const { count, error } = await query;

    if (error) {
      throw new Error(`Failed to count messages: ${error.message}`);
    }

    return count ?? 0;
  },

  getMessagesRange: async (params: {
    chatId: number | null;
    from: number;
    to: number;
  }): Promise<AdminMessageRow[]> => {
    let query = supabaseClient
      .from("messages")
      .select(
        "id, chat_id, role, text, created_at, clients(first_name, last_name, username)",
      );

    if (params.chatId !== null) {
      query = query.eq("chat_id", params.chatId);
    }

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(params.from, params.to);

    if (error) {
      throw new Error(`Failed to load messages page: ${error.message}`);
    }

    return (data ?? []) as AdminMessageRow[];
  },
};
