"use client";

import { usePlan } from "@/hooks/use-session";
import { useState } from "react";
import { ChevronDown, StickyNote } from "lucide-react";
import { TIERS, TIER_LABEL, type Tier } from "@/lib/music/harmony";
import type { AnalysedTransition } from "@/lib/domain/set-analysis";
import { isPreviewOnly } from "@/lib/billing/plans";
import { setActions } from "@/hooks/use-set-actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { ProPreviewBadge } from "./pro-preview-badge";

export const TIER_TEXT: Record<Tier, string> = {
  excellent: "text-excellent",
  compatible: "text-compatible",
  experimental: "text-experimental",
  risk: "text-risk",
};
export const TIER_BG: Record<Tier, string> = {
  excellent: "bg-excellent",
  compatible: "bg-compatible",
  experimental: "bg-experimental",
  risk: "bg-risk",
};

export function TierLabel({ tier, className }: { tier: Tier | null; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium",
        tier ? TIER_TEXT[tier] : "text-fg-subtle",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", tier ? TIER_BG[tier] : "bg-ink-500")} aria-hidden />
      {tier ? TIER_LABEL[tier] : "Key unknown"}
    </span>
  );
}

/** The mix from the previous track into this one: rating, summary and (expanded) the why plus the DJ's own call. */
export function TransitionStrip({ setId, transition: t }: { setId: string; transition: AnalysedTransition }) {
  const [open, setOpen] = useState(false);
  const engineTier = t.report.tier;
  const overridden = !!t.override?.tier && t.override.tier !== engineTier;
  return (
    <div className="pl-[54px] pr-3 sm:pl-[118px]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Transition into ${t.to.title}: ${t.tier ? TIER_LABEL[t.tier] : "key unknown"}. ${open ? "Hide" : "Show"} details`}
        className="flex w-full min-w-0 items-center gap-2 rounded-sm py-1 text-left text-[11px] hover:bg-ink-850"
      >
        <TierLabel tier={t.tier} />
        <span className="min-w-0 flex-1 truncate text-fg-subtle">
          {t.report.summary}
          {overridden ? <span className="text-fg-muted"> · your call</span> : null}
        </span>
        {t.override?.note ? <StickyNote className="size-3 shrink-0 text-fg-subtle" aria-label="Has a note" /> : null}
        <ChevronDown className={cn("size-3.5 shrink-0 text-fg-subtle transition-transform", open && "rotate-180")} />
      </button>
      {t.override?.note && !open ? (
        <p className="-mt-0.5 mb-1 truncate pl-3 text-[11px] italic text-fg-muted">“{t.override.note}”</p>
      ) : null}
      {open ? <Details setId={setId} t={t} /> : null}
    </div>
  );
}

function Details({ setId, t }: { setId: string; t: AnalysedTransition }) {
  const plan = usePlan();
  const [tier, setTier] = useState<Tier | "">(t.override?.tier ?? "");
  const [note, setNote] = useState(t.override?.note ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = tier !== (t.override?.tier ?? "") || note.trim() !== (t.override?.note ?? "");
  const rows: Array<[string, Tier | null, string, string]> = [
    ["Key", t.report.key.tier, t.report.key.name, t.report.key.explanation],
    ["Tempo", t.report.bpm.tier, t.report.bpm.name, t.report.bpm.explanation],
    ["Energy", t.report.energy.tier, t.report.energy.name, t.report.energy.explanation],
  ];

  const save = async (override: { tier?: Tier; note?: string } | null) => {
    setSaving(true);
    await setActions.setOverride(setId, t.from.id, t.to.id, override);
    setSaving(false);
  };

  return (
    <div className="mb-2 mt-1 space-y-3 rounded-md border border-ink-700 bg-ink-900 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] uppercase tracking-[0.12em] text-fg-subtle">Why this rating</p>
        {isPreviewOnly(plan, "advancedTransitionReports") ? <ProPreviewBadge /> : null}
      </div>
      <dl className="space-y-2">
        {rows.map(([label, rowTier, name, why]) => (
          <div key={label} className="grid grid-cols-[56px_minmax(0,1fr)] gap-x-2 text-[12px]">
            <dt className="text-fg-subtle">{label}</dt>
            <dd>
              <span className={cn("font-medium", rowTier ? TIER_TEXT[rowTier] : "text-fg-muted")}>{name}</span>
              <span className="text-fg-muted"> · {why}</span>
            </dd>
          </div>
        ))}
      </dl>
      <form
        className="space-y-2 border-t border-ink-700 pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save({
            tier: tier || undefined,
            note: note.trim() || undefined,
          });
        }}
      >
        <p className="text-[11px] text-fg-subtle">
          You know your tracks. Override the rating or leave a note for the booth (shows in the CSV).
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={tier}
            onChange={(e) => setTier(e.target.value as Tier | "")}
            aria-label="Your rating"
            className="w-auto! whitespace-nowrap sm:w-40"
          >
            <option value="">Suggested ({engineLabel(t.report.tier)})</option>
            {TIERS.map((x) => (
              <option key={x} value={x}>
                {TIER_LABEL[x]}
              </option>
            ))}
          </Select>
          <Input
            value={note}
            maxLength={280}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Loop the outro, cut on the drop"
            aria-label="Transition note"
            className="flex-1"
          />
        </div>
        <div className="flex justify-end gap-2">
          {t.override ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={saving}
              onClick={() => {
                setTier("");
                setNote("");
                void save(null);
              }}
            >
              Reset
            </Button>
          ) : null}
          <Button type="submit" size="sm" variant="secondary" disabled={!dirty || saving}>
            Save
          </Button>
        </div>
      </form>
    </div>
  );
}

const engineLabel = (t: Tier | null) => (t ? TIER_LABEL[t] : "key unknown");
