"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { safeNext } from "@/lib/auth/redirect";
import {
  PASSWORD_MIN,
  fieldErrors,
  forgotSchema,
  friendlyAuthError,
  loginSchema,
  newPasswordSchema,
  signupSchema,
  type FieldErrors,
} from "@/lib/auth/schemas";
import { useSession } from "@/hooks/use-session";
import { sessionStore } from "@/lib/auth/session-store";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { AuthPending } from "@/components/app/auth-pending";
import { AuthCard, FormMessage } from "./auth-card";

const link = "text-accent hover:text-accent-hover";
const confirmUrl = (next: string) => `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`;

function useForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return { errors, setErrors, message, setMessage, pending, setPending };
}

function inputProps(name: string, errors: FieldErrors) {
  return {
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  };
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </Button>
  );
}

const LINK_ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Log in, or ask for a new link.",
  unavailable: "Accounts are not available right now. Please try again later.",
};

function AlreadySignedIn({ email }: { email: string }) {
  const router = useRouter();
  return (
    <AuthCard title="You are logged in" subtitle={<>As {email}.</>}>
      <div className="flex flex-col gap-2">
        <ButtonLink href="/dashboard" size="lg" className="w-full">
          Go to your dashboard
        </ButtonLink>
        <Button
          variant="ghost"
          onClick={async () => {
            await sessionStore.signOut();
            router.refresh();
          }}
        >
          Log out
        </Button>
      </div>
    </AuthCard>
  );
}

/* ----------------------------------------------------------------- Login */

export function LoginForm() {
  const sb = getBrowserSupabase();
  const router = useRouter();
  const params = useSearchParams();
  const f = useForm();
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const session = useSession();
  const linkError = LINK_ERRORS[params.get("error") ?? ""];
  if (!sb) return <AuthPending mode="login" />;
  if (session.status === "signed-in" && !f.pending) return <AlreadySignedIn email={session.user.email} />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = loginSchema.safeParse(raw);
    f.setMessage(null);
    setUnconfirmed(null);
    if (!parsed.success) return f.setErrors(fieldErrors(parsed.error));
    f.setErrors({});
    f.setPending(true);
    const { error } = await sb.auth.signInWithPassword(parsed.data);
    if (error) {
      f.setPending(false);
      if (error.code === "email_not_confirmed") setUnconfirmed(parsed.data.email);
      return f.setMessage(friendlyAuthError(error));
    }
    router.replace(safeNext(params.get("next")));
    router.refresh();
  };

  return (
    <AuthCard
      title="Log in to DJ SetPrep"
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className={link}>
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {linkError && !f.message ? <FormMessage tone="error">{linkError}</FormMessage> : null}
        {f.message ? (
          <FormMessage tone="error">
            {f.message}
            {unconfirmed ? (
              <button
                type="button"
                className={`ml-1 underline ${link}`}
                disabled={resent}
                onClick={async () => {
                  await sb.auth.resend({
                    type: "signup",
                    email: unconfirmed,
                    options: { emailRedirectTo: confirmUrl("/dashboard") },
                  });
                  setResent(true);
                }}
              >
                {resent ? "Sent again." : "Send the link again"}
              </button>
            ) : null}
          </FormMessage>
        ) : null}
        <Field label="Email" htmlFor="email" error={f.errors.email}>
          <Input {...inputProps("email", f.errors)} type="email" autoComplete="email" inputMode="email" required />
        </Field>
        <Field label="Password" htmlFor="password" error={f.errors.password}>
          <Input {...inputProps("password", f.errors)} type="password" autoComplete="current-password" required />
        </Field>
        <div className="-mt-1 text-right text-[12px]">
          <Link href="/forgot-password" className={link}>
            Forgot your password?
          </Link>
        </div>
        <Submit pending={f.pending}>Log in</Submit>
      </form>
    </AuthCard>
  );
}

/* ---------------------------------------------------------------- Signup */

export function SignupForm() {
  const sb = getBrowserSupabase();
  const router = useRouter();
  const f = useForm();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const session = useSession();
  if (!sb) return <AuthPending mode="signup" />;
  if (session.status === "signed-in" && !f.pending && !sentTo) return <AlreadySignedIn email={session.user.email} />;

  if (sentTo) {
    return (
      <AuthCard title="Check your inbox">
        <div className="flex gap-3">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-accent" />
          <p className="text-[13px] leading-relaxed text-fg-muted">
            We sent a confirmation link to <span className="text-fg">{sentTo}</span>. Open it on this device to finish
            creating your account. It can take a minute, and may land in spam.
          </p>
        </div>
        <Button
          variant="secondary"
          className="mt-5 w-full"
          disabled={resent}
          onClick={async () => {
            await sb.auth.resend({
              type: "signup",
              email: sentTo,
              options: { emailRedirectTo: confirmUrl("/dashboard") },
            });
            setResent(true);
          }}
        >
          {resent ? "Sent again" : "Send the link again"}
        </Button>
      </AuthCard>
    );
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      consent: fd.get("consent") === "on",
    });
    f.setMessage(null);
    if (!parsed.success) return f.setErrors(fieldErrors(parsed.error));
    f.setErrors({});
    f.setPending(true);
    const { data, error } = await sb.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { emailRedirectTo: confirmUrl("/dashboard") },
    });
    if (error) {
      f.setPending(false);
      return f.setMessage(friendlyAuthError(error));
    }
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
    } else {
      f.setPending(false);
      setSentTo(parsed.data.email);
    }
  };

  return (
    <AuthCard
      title="Create your free account"
      subtitle="Keep your library and sets safe and use them on any device. Free plan: 500 tracks and 3 sets."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className={link}>
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {f.message ? <FormMessage tone="error">{f.message}</FormMessage> : null}
        <Field label="Email" htmlFor="email" error={f.errors.email}>
          <Input {...inputProps("email", f.errors)} type="email" autoComplete="email" inputMode="email" required />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={f.errors.password}
          hint={`At least ${PASSWORD_MIN} characters.`}
        >
          <Input {...inputProps("password", f.errors)} type="password" autoComplete="new-password" required />
        </Field>
        <div>
          <label className="flex items-start gap-2.5 text-[12px] leading-relaxed text-fg-muted">
            <Checkbox
              name="consent"
              className="mt-0.5"
              aria-invalid={f.errors.consent ? true : undefined}
              aria-describedby={f.errors.consent ? "consent-error" : undefined}
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className={link} target="_blank">
                terms
              </Link>{" "}
              and have read the{" "}
              <Link href="/privacy" className={link} target="_blank">
                privacy policy
              </Link>
              .
            </span>
          </label>
          {f.errors.consent ? (
            <p id="consent-error" className="mt-1.5 text-[12px] text-risk">
              {f.errors.consent}
            </p>
          ) : null}
        </div>
        <Submit pending={f.pending}>Create account</Submit>
      </form>
    </AuthCard>
  );
}

/* ------------------------------------------------------- Forgot password */

export function ForgotPasswordForm() {
  const sb = getBrowserSupabase();
  const f = useForm();
  const [sent, setSent] = useState(false);
  if (!sb) return <AuthPending mode="login" />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = forgotSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    f.setMessage(null);
    if (!parsed.success) return f.setErrors(fieldErrors(parsed.error));
    f.setErrors({});
    f.setPending(true);
    const { error } = await sb.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: confirmUrl("/reset-password"),
    });
    f.setPending(false);
    // Rate limits are worth reporting; anything else gets the same neutral answer,
    // so the form never reveals whether an email has an account.
    if (error && (error.status === 429 || error.code?.startsWith("over_")))
      return f.setMessage(friendlyAuthError(error));
    setSent(true);
  };

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your email and we will send you a link to choose a new password."
      footer={
        <Link href="/login" className={link}>
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <FormMessage tone="success">
          If there is an account for that email, a reset link is on its way. It can take a minute, and may land in spam.
        </FormMessage>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {f.message ? <FormMessage tone="error">{f.message}</FormMessage> : null}
          <Field label="Email" htmlFor="email" error={f.errors.email}>
            <Input {...inputProps("email", f.errors)} type="email" autoComplete="email" inputMode="email" required />
          </Field>
          <Submit pending={f.pending}>Send reset link</Submit>
        </form>
      )}
    </AuthCard>
  );
}

/* --------------------------------------------------------- New password */

export function ResetPasswordForm() {
  const sb = getBrowserSupabase();
  const session = useSession();
  const router = useRouter();
  const f = useForm();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.replace("/dashboard"), 1500);
    return () => clearTimeout(t);
  }, [done, router]);
  if (!sb) return <AuthPending mode="login" />;
  if (session.status === "loading") return <AuthCard title="Choose a new password">{null}</AuthCard>;
  if (session.status !== "signed-in") {
    return (
      <AuthCard title="Link expired">
        <p className="text-[13px] text-fg-muted">This reset link has expired or was already used.</p>
        <ButtonLink href="/forgot-password" className="mt-5 w-full">
          Get a new link
        </ButtonLink>
      </AuthCard>
    );
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = newPasswordSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    f.setMessage(null);
    if (!parsed.success) return f.setErrors(fieldErrors(parsed.error));
    f.setErrors({});
    f.setPending(true);
    const { error } = await sb.auth.updateUser({ password: parsed.data.password });
    f.setPending(false);
    if (error) return f.setMessage(friendlyAuthError(error));
    setDone(true);
  };

  return (
    <AuthCard title="Choose a new password" subtitle={<>For {session.user.email}</>}>
      {done ? (
        <FormMessage tone="success">
          Password updated. Other devices have been logged out. Taking you to your dashboard…
        </FormMessage>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {f.message ? <FormMessage tone="error">{f.message}</FormMessage> : null}
          <Field
            label="New password"
            htmlFor="password"
            error={f.errors.password}
            hint={`At least ${PASSWORD_MIN} characters.`}
          >
            <Input {...inputProps("password", f.errors)} type="password" autoComplete="new-password" required />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" error={f.errors.confirm}>
            <Input {...inputProps("confirm", f.errors)} type="password" autoComplete="new-password" required />
          </Field>
          <Submit pending={f.pending}>Save password</Submit>
        </form>
      )}
    </AuthCard>
  );
}
