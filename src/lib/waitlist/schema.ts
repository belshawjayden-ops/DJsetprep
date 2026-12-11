import { z } from "zod";

export const DJ_SOFTWARE = ["rekordbox", "serato", "traktor", "engine", "other"] as const;

/** Validated waitlist signup. Shared by the server action and tests. */
export const waitlistSchema = z.object({
  email: z
    .string({ error: "Enter your email address." })
    .trim()
    .toLowerCase()
    .min(1, { error: "Enter your email address." })
    .max(254, { error: "That email address is too long." })
    .pipe(z.email({ error: "Enter a valid email address." })),
  software: z.enum(DJ_SOFTWARE).optional(),
  consent: z.literal(true, { error: "Tick the box so we can email you about launch." }),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

export type WaitlistState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<"email" | "consent", string>>;
    }
  | { status: "unavailable" };

/** Read the raw form into the shape the schema expects. */
export function readWaitlistForm(form: FormData) {
  const software = form.get("software");
  const email = form.get("email");
  return {
    email: typeof email === "string" ? email : "",
    software: typeof software === "string" && software !== "" ? software : undefined,
    consent: form.get("consent") === "on",
  };
}

/** Bots fill hidden fields; people do not. */
export function isLikelyBot(form: FormData): boolean {
  const trap = form.get("website");
  return typeof trap === "string" && trap.trim() !== "";
}
