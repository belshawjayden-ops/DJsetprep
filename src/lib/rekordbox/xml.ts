/**
 * Minimal, dependency-free XML helpers for Rekordbox exports.
 *
 * Rekordbox XML is machine-generated and flat, so a streaming tag scanner is
 * enough and is far faster than building a DOM for 10k+ track libraries.
 * Works identically in the browser, Node and server runtimes.
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

export function decodeEntities(input: string): string {
  if (!input.includes("&")) return input;
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

const ATTR_RE = /([A-Za-z_][\w.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

export function parseAttributes(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of source.matchAll(ATTR_RE)) {
    out[m[1]] = decodeEntities(m[2] ?? m[3] ?? "");
  }
  return out;
}

export interface XmlTag {
  name: string;
  attrs: Record<string, string>;
  /** true for </NAME> */
  closing: boolean;
  /** true for <NAME ... /> */
  selfClosing: boolean;
}

// Attributes are matched as quoted pairs, so ">" inside a value is safe.
const TAG_RE =
  /<(\/?)([A-Za-z_][\w.-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;

/** Yields element tags in document order (comments/PIs are ignored). */
export function* scanTags(xml: string): Generator<XmlTag> {
  TAG_RE.lastIndex = 0;
  for (const m of xml.matchAll(TAG_RE)) {
    yield {
      closing: m[1] === "/",
      name: m[2],
      attrs: m[1] === "/" ? {} : parseAttributes(m[3] ?? ""),
      selfClosing: m[4] === "/",
    };
  }
}
