"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { joinWaitlist } from "@/app/actions/waitlist";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/field";
import type { WaitlistState } from "@/lib/waitlist/schema";

const initial: WaitlistState = { status: "idle" };

export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, initial);

  if (state.status === "success") {
    return (
      <div role="status" className="mx-auto flex max-w-md items-start gap-3 rounded-lg border border-excellent/30 bg-excellent/10 p-4 text-left">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-excellent" />
        <div>
          <p className="text-[14px] font-medium text-fg">You are on the list.</p>
          <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
            We will email you when early access opens. You can ask us to remove you at any time.
          </p>
        </div>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors ?? {} : {};

  return (
    <form
      className="mx-auto max-w-md text-left"
      noValidate
      // Submitted by hand rather than with `action`, so React does not reset
      // what the person typed when the server sends back an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="waitlist-email" className="sr-only">Email address</label>
        <Input
          id="waitlist-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "waitlist-email-error" : undefined}
          className="h-11 text-[14px]"
        />
        <Button type="submit" size="lg" disabled={pending} className="shrink-0">
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          Join the waitlist
          {pending ? null : <ArrowRight className="size-4" />}
        </Button>
      </div>
      {errors.email ? (
        <p id="waitlist-email-error" className="mt-1.5 text-[12px] text-risk">{errors.email}</p>
      ) : null}

      <div className="mt-3 flex items-center gap-2">
        <label htmlFor="waitlist-software" className="shrink-0 whitespace-nowrap text-[12px] text-fg-subtle">I mainly use</label>
        <Select id="waitlist-software" name="software" defaultValue="" className="h-8 w-auto! text-[12px]">
          <option value="">Prefer not to say</option>
          <option value="rekordbox">Rekordbox</option>
          <option value="serato">Serato</option>
          <option value="traktor">Traktor</option>
          <option value="engine">Engine DJ</option>
          <option value="other">Something else</option>
        </Select>
      </div>

      <label className="mt-3 flex items-start gap-2.5 text-[12px] leading-relaxed text-fg-muted">
        <Checkbox
          name="consent"
          className="mt-0.5"
          aria-invalid={errors.consent ? true : undefined}
          aria-describedby={errors.consent ? "waitlist-consent-error" : undefined}
        />
        <span>
          Email me about the DJ SetPrep launch and early access. I can unsubscribe at any time. See
          the{" "}
          <Link href="/privacy" className="text-accent hover:text-accent-hover">privacy policy</Link>.
        </span>
      </label>
      {errors.consent ? (
        <p id="waitlist-consent-error" className="mt-1.5 text-[12px] text-risk">{errors.consent}</p>
      ) : null}

      {/* Honeypot: hidden from people, often filled by bots. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="waitlist-website">Website</label>
        <input id="waitlist-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {state.status === "error" && !errors.email && !errors.consent ? (
        <p role="alert" className="mt-3 text-[13px] text-risk">{state.message}</p>
      ) : null}
      {state.status === "unavailable" ? (
        <p role="alert" className="mt-3 rounded-md border border-experimental/30 bg-experimental/10 p-3 text-[13px] leading-relaxed text-fg-muted">
          The waitlist is not connected yet, so nothing was saved. Please check back soon.
        </p>
      ) : null}
    </form>
  );
}
