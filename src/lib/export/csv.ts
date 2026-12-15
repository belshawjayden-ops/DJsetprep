/**
 * CSV prep sheet for a set. RFC 4180 quoting, UTF-8 with BOM so Excel shows
 * accents correctly, and spreadsheet formula injection neutralised.
 */
import { TIER_LABEL } from "@/lib/music/harmony";
import { camelotToMusical } from "@/lib/music/camelot";
import type { SetAnalysis } from "@/lib/domain/set-analysis";
import type { DjSet } from "@/lib/domain/schemas";
import { formatBpm, formatDuration } from "@/lib/format";

/** Quote a cell. Values starting with = + - @ (or tab/CR) get a leading ' so spreadsheets do not run them. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const CSV_HEADER = [
  "#",
  "Start",
  "Title",
  "Artist",
  "BPM",
  "Plan BPM",
  "Key",
  "Camelot",
  "Energy",
  "Length",
  "Genre",
  "Transition in",
  "Key move",
  "Tempo change %",
  "Half/double time",
  "Energy change",
  "Your note",
];

export function setToCsv(set: DjSet, analysis: SetAnalysis): string {
  const rows: Array<Array<string | number | null>> = [CSV_HEADER];
  analysis.plan.slots.forEach((slot, i) => {
    const t = slot.track;
    const tr = i > 0 ? analysis.transitions[i - 1] : undefined;
    rows.push([
      i + 1,
      formatDuration(slot.startSec),
      t.title,
      t.artist,
      formatBpm(t.bpm),
      formatBpm(slot.targetBpm),
      t.musicalKey ?? (t.camelotKey ? camelotToMusical(t.camelotKey) : ""),
      t.camelotKey ?? "",
      t.energyUnset ? "" : t.energy,
      formatDuration(t.durationSec),
      t.genre ?? "",
      tr ? (tr.tier ? TIER_LABEL[tr.tier] : "Key unknown") + (tr.override?.tier ? " (your call)" : "") : "",
      tr ? tr.report.key.name : "",
      tr ? Math.round(tr.report.bpm.percent * 10) / 10 : "",
      tr ? (tr.report.bpm.halfDouble ? "Yes" : "No") : "",
      tr ? tr.report.energy.delta : "",
      tr?.override?.note ?? "",
    ]);
  });
  rows.push([]);
  rows.push(["Set", set.name + (set.version > 1 ? ` (v${set.version})` : "")]);
  rows.push(["Planned", formatDuration(analysis.plan.plannedSec), "Target", formatDuration(analysis.plan.targetSec)]);
  rows.push(["Tempo plan", `${formatBpm(set.startBpm)} to ${formatBpm(set.endBpm)} BPM`]);
  if (set.notes) rows.push(["Notes", set.notes]);
  rows.push(["Made with DJ SetPrep. Labels are guidance from key, BPM and energy metadata, not audio analysis."]);
  return "﻿" + toCsv(rows);
}

export function csvFileName(set: DjSet): string {
  const slug =
    set.name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .slice(0, 60) || "set";
  return `${slug}${set.version > 1 ? `-v${set.version}` : ""}-prep-sheet.csv`;
}
