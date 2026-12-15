import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getAccountsEnv } from "@/lib/supabase/env";

/**
 * Keeps the Supabase session cookie fresh on app and auth routes so the
 * browser never holds an expired token. It does not gate access: signed-out
 * visitors can still use the app in browser-only mode.
 */
export async function proxy(request: NextRequest) {
  const env = getAccountsEnv();
  let response = NextResponse.next({ request });
  if (!env) return response;
  // No Supabase cookie means nobody is signed in: nothing to refresh.
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Validates the token and refreshes it when it is close to expiry.
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/library/:path*",
    "/import/:path*",
    "/sets/:path*",
    "/account/:path*",
    "/login",
    "/signup",
    "/reset-password",
  ],
};
