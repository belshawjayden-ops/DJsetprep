import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getAccountsEnv } from "./env";

/** Server-side Supabase client bound to the request cookies. Null when not configured. */
export async function createServerSupabase() {
  const env = getAccountsEnv();
  if (!env) return null;
  const store = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes cookies instead.
        }
      },
    },
  });
}
