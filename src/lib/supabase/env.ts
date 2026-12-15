/** Public Supabase settings, or null when the project is not connected yet. */
export function getSupabasePublicEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/**
 * Accounts need migration 0002 and the Supabase Auth settings in place, so
 * they stay off until NEXT_PUBLIC_ACCOUNTS_ENABLED is "true". The waitlist
 * only needs the URL and key.
 */
export function getAccountsEnv(): { url: string; anonKey: string } | null {
  if (process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED?.trim() !== "true") return null;
  return getSupabasePublicEnv();
}
