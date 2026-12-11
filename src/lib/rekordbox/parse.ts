/**
 * Rekordbox XML ("File > Export Collection in xml format") parser.
 *
 * Pure and reusable: takes the XML text, returns structured raw data or a
 * clear error. It does not decide what to import; see ./plan.ts.
 */
import { scanTags } from "./xml";

export interface RekordboxTrack {
  trackId: string;
  name: string;
  artist: string;
  genre: string;
  kind: string;
  /** Seconds */
  totalTime: number;
  averageBpm: number;
  /** As exported: Camelot ("8A") or musical ("Am") depending on user settings */
  tonality: string;
  /** Rekordbox stores 0, 51, 102, 153, 204, 255 */
  rating: number;
  dateAdded: string;
  location: string;
  comments: string;
}

export interface RekordboxPlaylist {
  name: string;
  /** Folder path, e.g. ["Club", "Peak"] */
  path: string[];
  trackIds: string[];
}

export interface RekordboxLibrary {
  product: { name: string; version: string } | null;
  declaredEntries: number | null;
  tracks: RekordboxTrack[];
  playlists: RekordboxPlaylist[];
}

export type ParseResult =
  | { ok: true; library: RekordboxLibrary }
  | { ok: false; error: string };

const num = (v: string | undefined) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function parseRekordboxXml(xml: string): ParseResult {
  if (typeof xml !== "string" || xml.trim() === "") {
    return { ok: false, error: "The file is empty." };
  }
  const head = xml.slice(0, 4096);
  if (!/<DJ_PLAYLISTS[\s>]/.test(head)) {
    return {
      ok: false,
      error:
        "This does not look like a Rekordbox XML export. In Rekordbox, use File > Export Collection in xml format, then upload that file.",
    };
  }

  let product: RekordboxLibrary["product"] = null;
  let declaredEntries: number | null = null;
  const tracks: RekordboxTrack[] = [];
  const playlists: RekordboxPlaylist[] = [];
  const locationToId = new Map<string, string>();

  let inCollection = false;
  let sawCollection = false;
  let inPlaylists = false;
  // Stack of open playlist NODEs: folder names and the current playlist being filled
  const nodeStack: Array<{ name: string; playlist: (RekordboxPlaylist & { keyType: string }) | null }> = [];

  for (const tag of scanTags(xml)) {
    switch (tag.name) {
      case "PRODUCT":
        if (!tag.closing) product = { name: tag.attrs.Name ?? "", version: tag.attrs.Version ?? "" };
        break;

      case "COLLECTION":
        if (tag.closing) inCollection = false;
        else {
          inCollection = !tag.selfClosing;
          sawCollection = true;
          declaredEntries = tag.attrs.Entries !== undefined ? num(tag.attrs.Entries) : null;
        }
        break;

      case "PLAYLISTS":
        inPlaylists = !tag.closing && !tag.selfClosing;
        break;

      case "NODE": {
        if (!inPlaylists) break;
        if (tag.closing) {
          const node = nodeStack.pop();
          if (node?.playlist) {
            const { keyType, ...pl } = node.playlist;
            void keyType;
            playlists.push(pl);
          }
          break;
        }
        const isPlaylist = tag.attrs.Type === "1";
        const name = tag.attrs.Name ?? "";
        const entry = {
          name,
          playlist: isPlaylist
            ? {
                name,
                path: nodeStack.map((n) => n.name).filter((n) => n !== "ROOT"),
                trackIds: [] as string[],
                keyType: tag.attrs.KeyType ?? "0",
              }
            : null,
        };
        if (tag.selfClosing) {
          if (entry.playlist) {
            const { keyType, ...pl } = entry.playlist;
            void keyType;
            playlists.push(pl);
          }
        } else {
          nodeStack.push(entry);
        }
        break;
      }

      case "TRACK": {
        if (tag.closing) break;
        if (inCollection && tag.attrs.TrackID !== undefined) {
          const a = tag.attrs;
          const t: RekordboxTrack = {
            trackId: a.TrackID,
            name: (a.Name ?? "").trim(),
            artist: (a.Artist ?? "").trim(),
            genre: (a.Genre ?? "").trim(),
            kind: a.Kind ?? "",
            totalTime: num(a.TotalTime),
            averageBpm: num(a.AverageBpm),
            tonality: (a.Tonality ?? "").trim(),
            rating: num(a.Rating),
            dateAdded: a.DateAdded ?? "",
            location: a.Location ?? "",
            comments: (a.Comments ?? "").trim(),
          };
          tracks.push(t);
          if (t.location) locationToId.set(t.location, t.trackId);
        } else if (inPlaylists && tag.attrs.Key !== undefined) {
          const current = nodeStack.at(-1)?.playlist;
          if (current) {
            // KeyType 0 = TrackID, KeyType 1 = Location
            const id = current.keyType === "1" ? locationToId.get(tag.attrs.Key) : tag.attrs.Key;
            if (id) current.trackIds.push(id);
          }
        }
        break;
      }
    }
  }

  if (!sawCollection) {
    return { ok: false, error: "The file has no COLLECTION section, so there are no tracks to import." };
  }
  if (tracks.length === 0) {
    return { ok: false, error: "No tracks were found in this export." };
  }

  return { ok: true, library: { product, declaredEntries, tracks, playlists } };
}
