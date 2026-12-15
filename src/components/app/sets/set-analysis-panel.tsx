"use client";

import { usePlan } from "@/hooks/use-session";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TIERS, TIER_LABEL } from "@/lib/music/harmony";
import type { CurvePoint, SetAnalysis } from "@/lib/domain/set-analysis";
import { isPreviewOnly } from "@/lib/billing/plans";
import { setActions } from "@/hooks/use-set-actions";
import type { DjSet } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { ProPreviewBadge } from "./pro-preview-badge";
import { TIER_BG, TIER_TEXT } from "./transition-strip";

const AXIS_TICK = {
  fill: "#626a77",
  fontSize: 10,
  fontFamily: "var(--font-geist-mono)",
};
const TOOLTIP = {
  contentStyle: {
    background: "#111418",
    border: "1px solid #2f353e",
    borderRadius: 4,
    fontSize: 12,
    color: "#f1f3f6",
  },
  labelStyle: { color: "#9098a6" },
};
const labelFor = (_: unknown, payload: ReadonlyArray<{ payload?: CurvePoint }> | undefined) => {
  const p = payload?.[0]?.payload;
  return p ? `${p.pos}. ${p.title}` : "";
};

export function SetAnalysisPanel({ set, analysis }: { set: DjSet; analysis: SetAnalysis }) {
  const plan = usePlan();
  const n = analysis.curve.length;
  const total = analysis.transitions.length;
  const preview = isPreviewOnly(plan, "advancedSetAnalysis");

  if (n < 2) {
    return (
      <Panel>
        <PanelHeader title="Set review" />
        <p className="px-4 pb-5 text-[13px] text-fg-subtle">
          Add at least two tracks to see transitions and the energy curve.
        </p>
      </Panel>
    );
  }

  return (
    <Panel aria-label="Set review">
      <PanelHeader
        title="Set review"
        description="Based on key, BPM and energy metadata. Labels are guidance, not audio analysis."
        action={
          set.reviewedAt ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-excellent">
              <CheckCircle2 className="size-4" /> Reviewed
            </span>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setActions.markReviewed(set.id)}>
              Mark as reviewed
            </Button>
          )
        }
      />
      <div className="space-y-5 px-4 pb-5">
        <div>
          <div className="flex h-2 overflow-hidden rounded-full bg-ink-700" aria-hidden>
            {TIERS.map((t) =>
              analysis.counts[t] ? (
                <div key={t} className={TIER_BG[t]} style={{ width: `${(analysis.counts[t] / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label="Transition ratings">
            {TIERS.map((t) => (
              <li key={t} className={cn(analysis.counts[t] ? TIER_TEXT[t] : "text-fg-subtle")}>
                <span className="tnum font-mono">{analysis.counts[t]}</span> {TIER_LABEL[t]}
              </li>
            ))}
            {analysis.counts.unknown ? (
              <li className="text-fg-subtle">
                <span className="tnum font-mono">{analysis.counts.unknown}</span> Key unknown
              </li>
            ) : null}
          </ul>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Chart
            title="Energy curve"
            preview={preview}
            note={analysis.plan.unratedEnergy ? "Gaps are unrated tracks." : undefined}
          >
            <LineChart data={analysis.curve} margin={{ top: 6, right: 8, bottom: 0, left: -28 }}>
              <CartesianGrid stroke="#1c2027" vertical={false} />
              <XAxis dataKey="pos" tick={AXIS_TICK} axisLine={{ stroke: "#232830" }} tickLine={false} />
              <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                {...TOOLTIP}
                labelFormatter={labelFor}
                formatter={(v) => [v === null ? "Not rated" : String(v), "Energy"]}
              />
              <Line
                type="monotone"
                dataKey="energy"
                stroke="#2f86ff"
                strokeWidth={2}
                dot={{ r: 2.5, fill: "#2f86ff", strokeWidth: 0 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </Chart>
          <Chart title="Tempo vs plan" note="Dashed line is your tempo plan.">
            <LineChart data={analysis.curve} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
              <CartesianGrid stroke="#1c2027" vertical={false} />
              <XAxis dataKey="pos" tick={AXIS_TICK} axisLine={{ stroke: "#232830" }} tickLine={false} />
              <YAxis
                domain={["dataMin - 2", "dataMax + 2"]}
                allowDecimals={false}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                {...TOOLTIP}
                labelFormatter={labelFor}
                formatter={(v, name) => [String(v), name === "bpm" ? "BPM" : "Plan"]}
              />
              <Line
                type="linear"
                dataKey="targetBpm"
                stroke="#626a77"
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="bpm"
                stroke="#34d399"
                strokeWidth={2}
                dot={{ r: 2.5, fill: "#34d399", strokeWidth: 0 }}
                isAnimationActive={false}
              />
            </LineChart>
          </Chart>
        </div>

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-fg-subtle">Things to check</p>
          {analysis.warnings.length === 0 ? (
            <p className="flex items-center gap-2 text-[13px] text-excellent">
              <CheckCircle2 className="size-4" /> No clashes or big jumps found.
            </p>
          ) : (
            <ul className="space-y-1.5" aria-label="Things to check">
              {analysis.warnings.map((w) => (
                <li key={w.id} className="flex items-start gap-2 text-[13px] text-fg-muted">
                  {w.severity === "info" ? (
                    <Info className="mt-0.5 size-3.5 shrink-0 text-fg-subtle" />
                  ) : (
                    <AlertTriangle
                      className={cn(
                        "mt-0.5 size-3.5 shrink-0",
                        w.severity === "risk" ? "text-risk" : "text-experimental",
                      )}
                    />
                  )}
                  <span>
                    {w.pos ? <span className="tnum font-mono text-fg-subtle">#{w.pos} </span> : null}
                    {w.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Chart({
  title,
  note,
  preview,
  children,
}: {
  title: string;
  note?: string;
  preview?: boolean;
  children: React.ReactElement;
}) {
  return (
    <figure>
      <figcaption className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-[0.12em] text-fg-subtle">{title}</span>
        {preview ? <ProPreviewBadge /> : null}
      </figcaption>
      <div className="h-[150px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
      {note ? <p className="mt-1 text-[11px] text-fg-subtle">{note}</p> : null}
    </figure>
  );
}
