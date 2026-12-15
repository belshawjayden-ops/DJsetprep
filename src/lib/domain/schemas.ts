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
  /** File location from Rekordbox (file://...), also used for duplicates */
  location: z.string().max(2048).optional(),
  /** True when energy was not provided and 5 is only a placeholder */
  energyUnset: z.boolean().optional(),
});

export type Track = z.infer<typeof trackSchema>;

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
