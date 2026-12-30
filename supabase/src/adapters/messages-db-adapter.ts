/**
 * Messages Database Adapter
 * 
 * Adapter for working with messages table in PostgreSQL
 * Encapsulates all operations for saving messages to the database
 */

import { supabaseClient } from "./supabase-db-client.ts";
import { type Database } from "../../functions/database.types.ts";

type MessageInsert = Database['public']['Tables']['messages']['Insert'];

export const messagesDbAdapter = {
  /**
   * Save message to database
   * @param message Object with fields: chat_id, text, role, telegram_message_id, parent_message_id, created_at
   * @returns Message ID from database
   * @throws Error if database error occurs
   */
  saveMessage: async (message: MessageInsert): Promise< {duplicate: boolean }> => {
    const { error } = await supabaseClient
      .from('messages')
      .insert(message)

    if (error) {
      // 23505 = unique_violation (повторная доставка того же telegram_message_id)
      if (error.code === '23505') {
        return { duplicate: true };
      }
      throw new Error(`Failed to save message: ${error.message}`);
    }

    return { duplicate: false };
  },
};
