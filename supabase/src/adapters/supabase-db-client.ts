/**
 * Supabase Database Client
 * 
 * Инициализирует типизированный клиент для работы с PostgreSQL БД Supabase
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { type Database } from "../../functions/database.types.ts";
import { config } from "../config.ts";

export const supabaseClient = createClient<Database>(
  config.supabaseUrl!,
  config.supabaseAnonKey!,
);
