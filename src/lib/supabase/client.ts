"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAccountsEnv } from "./env";

let client: SupabaseClient | null | undefined;

/** Browser Supabase client (session kept in cookies), or null when Supabase is not configured. */
export function getBrowserSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = getAccountsEnv();
  client = env ? createBrowserClient(env.url, env.anonKey) : null;
  return client;
}
