/**
 * Musical key <-> Camelot notation.
 *
 * Pure functions only. Used by the library, the Rekordbox importer (Stage 3)
 * and the harmonic engine (Stage 5).
 */

export type CamelotMode = "A" | "B"; // A = minor, B = major
export type CamelotKey = `${number}${CamelotMode}`;

interface KeyEntry {
  camelot: CamelotKey;
  /** Canonical display name, e.g. "Am", "F#m", "Db" */
  name: string;
  /** All accepted spellings (sharps, flats), lower-cased, normalised */
  aliases: string[];
}

const KEY_TABLE: KeyEntry[] = [
  { camelot: "1A", name: "Abm", aliases: ["abm", "g#m"] },
  { camelot: "1B", name: "B", aliases: ["b", "cb"] },
  { camelot: "2A", name: "Ebm", aliases: ["ebm", "d#m"] },
  { camelot: "2B", name: "F#", aliases: ["f#", "gb"] },
  { camelot: "3A", name: "Bbm", aliases: ["bbm", "a#m"] },
  { camelot: "3B", name: "Db", aliases: ["db", "c#"] },
  { camelot: "4A", name: "Fm", aliases: ["fm", "e#m"] },
  { camelot: "4B", name: "Ab", aliases: ["ab", "g#"] },
  { camelot: "5A", name: "Cm", aliases: ["cm", "b#m"] },
  { camelot: "5B", name: "Eb", aliases: ["eb", "d#"] },
  { camelot: "6A", name: "Gm", aliases: ["gm"] },
  { camelot: "6B", name: "Bb", aliases: ["bb", "a#"] },
  { camelot: "7A", name: "Dm", aliases: ["dm"] },
  { camelot: "7B", name: "F", aliases: ["f", "e#"] },
  { camelot: "8A", name: "Am", aliases: ["am"] },
  { camelot: "8B", name: "C", aliases: ["c", "b#"] },
  { camelot: "9A", name: "Em", aliases: ["em", "fbm"] },
  { camelot: "9B", name: "G", aliases: ["g"] },
  { camelot: "10A", name: "Bm", aliases: ["bm", "cbm"] },
  { camelot: "10B", name: "D", aliases: ["d"] },
  { camelot: "11A", name: "F#m", aliases: ["f#m", "gbm"] },
  { camelot: "11B", name: "A", aliases: ["a"] },
  { camelot: "12A", name: "C#m", aliases: ["c#m", "dbm"] },
  { camelot: "12B", name: "E", aliases: ["e", "fb"] },
];

const BY_ALIAS = new Map<string, KeyEntry>();
const BY_CAMELOT = new Map<string, KeyEntry>();
for (const entry of KEY_TABLE) {
  BY_CAMELOT.set(entry.camelot, entry);
  for (const alias of entry.aliases) BY_ALIAS.set(alias, entry);
}

/**
 * Normalise a free-text key ("A minor", "Amin", "F♯m", "Bb maj", "Db Major")
 * into the compact alias form used by the lookup table ("am", "f#m", "bb", "db").
 */
function normaliseKeyText(input: string): string | null {
  let s = input.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/♯/g, "#").replace(/♭/g, "b");
  s = s.replace(/\s+/g, "");

  const match = /^([a-g])([#b]?)(.*)$/.exec(s);
  if (!match) return null;
  const [, root, accidental, rest] = match;

  let minor: boolean;
  if (rest === "" || rest === "maj" || rest === "major") {
    minor = false;
  } else if (rest === "m" || rest === "min" || rest === "minor") {
    minor = true;
  } else {
    return null;
  }
  return `${root}${accidental}${minor ? "m" : ""}`;
}

/** Validate and normalise an already-Camelot string, e.g. "8a" -> "8A". */
export function parseCamelot(input: string): CamelotKey | null {
  const m = /^\s*(1[0-2]|[1-9])\s*([ab])\s*$/i.exec(input);
  if (!m) return null;
  return `${Number(m[1])}${m[2].toUpperCase() as CamelotMode}` as CamelotKey;
}

/**
 * Convert any supported key notation (musical or Camelot) to Camelot.
 * Returns null when the key is missing or unrecognised; callers must
 * surface that rather than guess.
 */
export function toCamelot(key: string | null | undefined): CamelotKey | null {
  if (!key) return null;
  const asCamelot = parseCamelot(key);
  if (asCamelot) return asCamelot;
  const norm = normaliseKeyText(key);
  if (!norm) return null;
  return BY_ALIAS.get(norm)?.camelot ?? null;
}

/** Canonical musical key name for a Camelot key, e.g. "8A" -> "Am". */
export function camelotToMusical(camelot: CamelotKey): string {
  return BY_CAMELOT.get(camelot)?.name ?? camelot;
}

/** Normalise a musical key to its canonical display spelling. */
export function canonicalKeyName(key: string): string | null {
  const c = toCamelot(key);
  return c ? camelotToMusical(c) : null;
}

export function camelotParts(camelot: CamelotKey): {
  number: number;
  mode: CamelotMode;
} {
  const mode = camelot.slice(-1) as CamelotMode;
  return { number: Number(camelot.slice(0, -1)), mode };
}

/**
 * Hue for a Camelot position, following the colour-wheel convention most DJ
 * software uses (adjacent numbers have adjacent hues).
 */
export function camelotHue(camelot: CamelotKey): number {
  const { number } = camelotParts(camelot);
  // 1 -> teal-ish, walking round the wheel in 30° steps.
  return (165 + (number - 1) * 30) % 360;
}

export const ALL_CAMELOT_KEYS: CamelotKey[] = KEY_TABLE.map((k) => k.camelot);
