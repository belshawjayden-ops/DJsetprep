"use server";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isLikelyBot, readWaitlistForm, waitlistSchema, type WaitlistState } from "@/lib/waitlist/schema";

/**
 * Adds an email to the waitlist. Uses the anon key only: the table's RLS
 * allows inserts and nothing else, so this key cannot read the list back.
 */
export async function joinWaitlist(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  // Quietly accept bot submissions without storing them.
  if (isLikelyBot(form)) return { status: "success" };

  const raw = readWaitlistForm(form);
  const parsed = waitlistSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"email" | "consent", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "email" || key === "consent") && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      status: "error",
      message: "Check the form and try again.",
      fieldErrors,
    };
  }

  const env = getSupabasePublicEnv();
  if (!env) return { status: "unavailable" };

  const supabase = createClient(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase.from("waitlist").insert({
    email: parsed.data.email,
    dj_software: parsed.data.software ?? null,
    consent_text: CONSENT_TEXT,
    source: "landing",
  });

  // 23505 = already on the list. Answer the same as a new signup so the form
  // cannot be used to check whether someone has signed up.
  if (error && error.code !== "23505") {
    console.error("waitlist insert failed", error.code);
    return { status: "error", message: "Something went wrong on our side. Please try again shortly." };
  }
  return { status: "success" };
}

const CONSENT_TEXT =
  "Email me about the DJ SetPrep launch and early access. I can unsubscribe at any time.";
