/**
 * Clients Database Adapter
 * 
 * Adapter for working with clients table in PostgreSQL
 * Encapsulates operations for client registration and updates
 */

import { supabaseClient } from "./supabase-db-client.ts";
import { type Database } from "../../functions/database.types.ts";

type ClientInsert = Database['public']['Tables']['clients']['Insert'];
type ClientUpdate = Database['public']['Tables']['clients']['Update'];

export const clientsDbAdapter = {
  /**
   * Register or update client (idempotent operation)
   * Uses Postgres upsert to handle new and existing clients
   * @param client Object with chatId and optional profile info
   */
  ensureClientExists: async (client: ClientInsert): Promise<void> => {
    const { error } = await supabaseClient
      .from('clients')
      .upsert(client, {
        onConflict: 'chat_id',
      });

    if (error) {
      throw new Error(`Failed to ensure client exists: ${error.message}`);
    }
  },

  /**
   * Update client profile information
   * @param chatId Telegram chat ID
   * @param updates Partial client data to update
   */
  updateClient: async (chatId: number, updates: Omit<ClientUpdate, 'chat_id'>): Promise<void> => {
    const { error } = await supabaseClient
      .from('clients')
      .update(updates)
      .eq('chat_id', chatId);

    if (error) {
      throw new Error(`Failed to update client: ${error.message}`);
    }
  },
};
