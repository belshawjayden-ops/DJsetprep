import { z } from "zod";

export const PASSWORD_MIN = 8;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address." }));
const password = z
  .string()
  .min(PASSWORD_MIN, { error: `Use at least ${PASSWORD_MIN} characters.` })
  .max(72, { error: "Use 72 characters or fewer." });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signupSchema = z.object({
  email,
  password,
  consent: z.literal(true, { error: "Please accept the terms and privacy policy." }),
});

export const forgotSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: "Passwords do not match." });

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(err: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    out[k] ??= issue.message;
  }
  return out;
}

/** Plain-English versions of Supabase Auth errors. */
export function friendlyAuthError(err: { message?: string; code?: string; status?: number } | null): string {
  const code = err?.code ?? "";
  const m = (err?.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || m.includes("invalid login credentials"))
    return "Email or password is not right.";
  if (code === "email_not_confirmed" || m.includes("email not confirmed"))
    return "Please confirm your email first. Check your inbox for the link.";
  if (code === "user_already_exists" || m.includes("already registered"))
    return "There is already an account with this email. Log in instead.";
  if (code === "weak_password" || m.includes("password should"))
    return "Choose a stronger password (at least 8 characters).";
  if (code === "same_password") return "Your new password must be different from the old one.";
  if (code.startsWith("over_") || err?.status === 429 || m.includes("rate limit"))
    return "Too many attempts. Please wait a few minutes and try again.";
  if (m.includes("fetch") || m.includes("network")) return "Could not reach the server. Check your connection.";
  return "Something went wrong. Please try again.";
}
