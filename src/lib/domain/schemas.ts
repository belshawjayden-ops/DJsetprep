/**
 * Domain model + validation. Zod schemas are the single source of truth;
 * TypeScript types are inferred from them so UI, storage and (later) the
 * Supabase layer all agree.
 */
import { z } from "zod";
import { parseCamelot } from "@/lib/music/camelot";

export const TRACK_SOURCES = ["sample", "manual", "rekordbox"] as const;

const camelotSchema = z
  .string()
  .transform((v, ctx) => {
    const parsed = parseCamelot(v);
    if (!parsed) {
      ctx.addIssue({ code: "custom", message: "Invalid Camelot key" });
      return z.NEVER;
    }
    return parsed;
  });

export const trackSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  bpm: z.number().min(40).max(250),
  /** Musical key as stored/imported, e.g. "Am". Null when unknown. */
  musicalKey: z.string().max(12).nullable(),
  /** Derived Camelot key. Null when the key is unknown or unparseable. */
  camelotKey: camelotSchema.nullable(),
  durationSec: z.number().int().min(1).max(60 * 60 * 3),
  genre: z.string().trim().max(60).nullable(),
  energy: z.number().int().min(1).max(10),
  rating: z.number().int().min(0).max(5),
  dateAdded: z.iso.datetime(),
  source: z.enum(TRACK_SOURCES),
  /** Rekordbox TrackID, for exact duplicate detection on re-import */
  rekordboxId: z.string().max(64).optional(),
  /** Fingerprint of the Rekordbox file location (see rekordbox/location.ts), for duplicates. Older local data may hold the raw path. */
  location: z.string().max(2048).optional(),
  /** True when energy was not provided and 5 is only a placeholder */
  energyUnset: z.boolean().optional(),
});

export type Track = z.infer<typeof trackSchema>;

export const TIER_VALUES = ["excellent", "compatible", "experimental", "risk"] as const;

/** A DJ's own call on a transition, keyed "<fromTrackId>><toTrackId>". */
export const transitionOverrideSchema = z.object({
  tier: z.enum(TIER_VALUES).optional(),
  note: z.string().trim().max(280).optional(),
});

export type TransitionOverride = z.infer<typeof transitionOverrideSchema>;

export const djSetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Give your set a name").max(120),
  targetDurationMin: z.number().int().min(10).max(12 * 60),
  startBpm: z.number().min(40).max(250),
  endBpm: z.number().min(40).max(250),
  trackIds: z.array(z.string()),
  version: z.number().int().min(1),
  /** Id of the first set in this family of versions. Absent on originals. */
  versionOf: z.string().min(1).optional(),
  notes: z.string().max(2000).optional(),
  transitionOverrides: z.record(z.string().max(200), transitionOverrideSchema).optional(),
  /** When the DJ marked transitions and energy as reviewed. */
  reviewedAt: z.iso.datetime().optional(),
  /** When the prep sheet was last exported. */
  exportedAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type DjSet = z.infer<typeof djSetSchema>;

export const workspaceSchema = z.object({
  schemaVersion: z.literal(1),
  tracks: z.array(trackSchema),
  sets: z.array(djSetSchema),
});

export type WorkspaceData = z.infer<typeof workspaceSchema>;
