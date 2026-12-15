/**
 * Set form parsing. Raw strings in, validated set details or per-field errors out.
 */
import { z } from "zod";

export interface SetFormValues {
  name: string;
  targetDuration: string; // minutes, or h:mm
  startBpm: string;
  endBpm: string;
  notes: string;
}

export type SetFormField = keyof SetFormValues;

export interface SetDetails {
  name: string;
  targetDurationMin: number;
  startBpm: number;
  endBpm: number;
  notes?: string;
}

export const emptySetForm: SetFormValues = {
  name: "",
  targetDuration: "60",
  startBpm: "122",
  endBpm: "128",
  notes: "",
};

/** "90", "1:30", "1h30", "1h 30m" -> minutes. */
export function parseMinutes(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (s === "") return null;
  if (/^\d+$/.test(s)) return Number(s);
  const colon = /^(\d+):([0-5]\d)$/.exec(s);
  if (colon) return Number(colon[1]) * 60 + Number(colon[2]);
  const hm = /^(\d+)\s*h(?:\s*(\d+)\s*m?)?$/.exec(s);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2] ?? 0);
  return null;
}

const bpm = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Enter a ${label} BPM.` })
    .transform((v) => Number(v.replace(",", ".")))
    .pipe(
      z
        .number({ error: `${label[0].toUpperCase()}${label.slice(1)} BPM must be a number.` })
        .min(40, { error: "BPM must be between 40 and 250." })
        .max(250, { error: "BPM must be between 40 and 250." }),
    );

const formSchema = z.object({
  name: z.string().trim().min(1, { error: "Give your set a name." }).max(120, { error: "Keep the name under 120 characters." }),
  targetDuration: z
    .string()
    .transform((v) => parseMinutes(v))
    .pipe(
      z
        .number({ error: "Enter minutes, for example 90 or 1:30." })
        .int()
        .min(10, { error: "Target length must be at least 10 minutes." })
        .max(720, { error: "Target length can be up to 12 hours." }),
    ),
  startBpm: bpm("starting"),
  endBpm: bpm("ending"),
  notes: z.string().trim().max(2000, { error: "Keep notes under 2,000 characters." }),
});

export function parseSetForm(
  values: SetFormValues,
): { ok: true; details: SetDetails } | { ok: false; errors: Partial<Record<SetFormField, string>> } {
  const r = formSchema.safeParse(values);
  if (!r.success) {
    const errors: Partial<Record<SetFormField, string>> = {};
    for (const issue of r.error.issues) {
      const k = issue.path[0] as SetFormField;
      if (!errors[k]) errors[k] = issue.message;
    }
    return { ok: false, errors };
  }
  const { name, targetDuration, startBpm, endBpm, notes } = r.data;
  return {
    ok: true,
    details: {
      name,
      targetDurationMin: targetDuration,
      startBpm: Math.round(startBpm * 10) / 10,
      endBpm: Math.round(endBpm * 10) / 10,
      ...(notes ? { notes } : {}),
    },
  };
}
