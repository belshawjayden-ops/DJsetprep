/**
 * Rekordbox file locations (file://localhost/C:/Users/<name>/Music/...) can
 * contain personal folder names. We only need them to spot re-imports, so we
 * keep a short fingerprint instead of the path itself.
 */
const PREFIX = "loc1:";

/** cyrb53: fast, well distributed 53-bit string hash (public domain). */
function cyrb53(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

export const isLocationKey = (v: string) => v.startsWith(PREFIX);

/** Fingerprint for a file location. Already-fingerprinted values pass through unchanged. */
export function locationKey(location: string): string {
  if (isLocationKey(location)) return location;
  return PREFIX + cyrb53(location.trim()).toString(36) + cyrb53(location.trim(), 1).toString(36);
}
