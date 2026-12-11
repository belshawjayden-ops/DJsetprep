import { describe, expect, it } from "vitest";
import { isLikelyBot, readWaitlistForm, waitlistSchema } from "./schema";

function form(entries: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
}

describe("waitlist schema", () => {
  it("accepts a valid signup and normalises the email", () => {
    const r = waitlistSchema.safeParse(readWaitlistForm(form({ email: "  DJ@Example.com ", consent: "on", software: "rekordbox" })));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toEqual({ email: "dj@example.com", software: "rekordbox", consent: true });
  });

  it("requires consent", () => {
    const r = waitlistSchema.safeParse(readWaitlistForm(form({ email: "dj@example.com" })));
    expect(r.success).toBe(false);
  });

  it("rejects bad emails and unknown software", () => {
    expect(waitlistSchema.safeParse(readWaitlistForm(form({ email: "not-an-email", consent: "on" }))).success).toBe(false);
    expect(waitlistSchema.safeParse(readWaitlistForm(form({ email: "", consent: "on" }))).success).toBe(false);
    expect(waitlistSchema.safeParse(readWaitlistForm(form({ email: "a@b.co", consent: "on", software: "virtualdj" }))).success).toBe(false);
  });

  it("treats empty software as not given", () => {
    expect(readWaitlistForm(form({ email: "a@b.co", software: "" })).software).toBeUndefined();
  });

  it("flags the honeypot", () => {
    expect(isLikelyBot(form({ website: "http://spam" }))).toBe(true);
    expect(isLikelyBot(form({ website: "" }))).toBe(false);
    expect(isLikelyBot(form({}))).toBe(false);
  });
});
