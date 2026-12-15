"use client";

import { Clock, Disc3, Gauge, ListMusic } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, ReferenceLine } from "recharts";
import { EnergyMeter } from "@/components/music/energy-meter";
import { KeyBadge } from "@/components/music/key-badge";
import { CamelotWheel } from "@/components/music/camelot-wheel";
import { cn } from "@/lib/utils";
import {
  PREVIEW_ENERGY,
  PREVIEW_SET,
  PREVIEW_TRACKS,
  type PreviewLabel,
} from "./preview-data";

const labelStyle: Record<PreviewLabel, string> = {
  Excellent: "text-excellent border-excellent/30 bg-excellent/10",
  Compatible: "text-accent-hover border-accent-line bg-accent-soft",
  Experimental: "text-experimental border-experimental/30 bg-experimental/10",
  Risky: "text-risk border-risk/30 bg-risk/10",
};

/**
 * Product preview for the landing page. Built from real app components with
 * a fictional example set, and labelled as such.
 */
export function DashboardPreview() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-ink-600 bg-ink-900 shadow-[0_40px_120px_-40px_rgb(47_134_255/0.35)]">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-ink-700 bg-ink-850 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Disc3 className="size-4 shrink-0 text-accent" />
          <span className="truncate text-[13px] font-medium text-fg">{PREVIEW_SET.name}</span>
          <span className="hidden rounded-xs border border-ink-600 px-1.5 py-px font-mono text-[10px] text-fg-subtle sm:inline">
            v3
          </span>
        </div>
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-fg-subtle">
          Example set
        </span>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 divide-ink-700 border-b border-ink-700 sm:grid-cols-4 sm:divide-x">
        {[
          { icon: Clock, label: "Planned", value: PREVIEW_SET.planned },
          { icon: Clock, label: "Target", value: PREVIEW_SET.target },
          { icon: Gauge, label: "BPM", value: PREVIEW_SET.bpmRange },
          { icon: ListMusic, label: "Tracks", value: String(PREVIEW_SET.trackCount) },
        ].map((s) => (
          <div key={s.label} className="px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-fg-subtle">
              <s.icon className="size-3" />
              {s.label}
            </div>
            <div className="tnum mt-1 font-mono text-[15px] text-fg">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_280px]">
        {/* Running order */}
        <div className="min-w-0 border-ink-700 lg:border-r">
          <div className="grid grid-cols-[28px_1fr_52px_44px_76px] gap-3 border-b border-ink-700 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-fg-subtle sm:grid-cols-[28px_1fr_52px_44px_76px_48px]">
            <span>#</span>
            <span>Track</span>
            <span className="text-right">BPM</span>
            <span>Key</span>
            <span>Energy</span>
            <span className="hidden text-right sm:block">Time</span>
          </div>
          <ol>
            {PREVIEW_TRACKS.map((t, i) => (
              <li key={t.title}>
                {t.into ? (
                  <div className="flex items-center gap-2 py-1 pl-[52px] pr-4">
                    <span className="h-px w-3 bg-ink-600" />
                    <span
                      className={cn(
                        "rounded-xs border px-1.5 py-px text-[10px] font-medium",
                        labelStyle[t.into.label],
                      )}
                    >
                      {t.into.label}
                    </span>
                    <span className="truncate text-[11px] text-fg-subtle">{t.into.note}</span>
                  </div>
                ) : null}
                <div
                  className={cn(
                    "grid grid-cols-[28px_1fr_52px_44px_76px] items-center gap-3 px-4 py-2 sm:grid-cols-[28px_1fr_52px_44px_76px_48px]",
                    i === 4 && "bg-accent-soft/60",
                  )}
                >
                  <span className="tnum font-mono text-[11px] text-fg-subtle">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-fg">{t.title}</span>
                    <span className="block truncate text-[11px] text-fg-subtle">{t.artist}</span>
                  </span>
                  <span className="tnum text-right font-mono text-[12px] text-fg-muted">
                    {t.bpm.toFixed(1)}
                  </span>
                  <KeyBadge camelot={t.camelot} />
                  <EnergyMeter value={t.energy} showValue={false} />
                  <span className="tnum hidden text-right font-mono text-[11px] text-fg-subtle sm:block">
                    {t.duration}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <div className="border-t border-ink-700 px-4 py-2 text-[11px] text-fg-subtle">
            Showing 6 of 12 tracks
          </div>
        </div>

        {/* Analysis column */}
        <div className="hidden flex-col lg:flex">
          <div className="border-b border-ink-700 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-fg-subtle">
                Energy journey
              </span>
              <span className="rounded-xs border border-experimental/30 bg-experimental/10 px-1.5 py-px text-[10px] text-experimental">
                Early peak at #6
              </span>
            </div>
            <div className="mt-2 h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={PREVIEW_ENERGY} margin={{ top: 6, right: 4, bottom: 0, left: -28 }}>
                  <defs>
                    <linearGradient id="previewEnergy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2f86ff" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#2f86ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="pos" tick={{ fill: "#626a77", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tick={{ fill: "#626a77", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <ReferenceLine x={6} stroke="#f5a524" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <Area
                    type="monotone"
                    dataKey="energy"
                    stroke="#2f86ff"
                    strokeWidth={2}
                    fill="url(#previewEnergy)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
            <CamelotWheel focus="11B" active={["11B", "10B", "12B", "11A"]} size={170} />
            <p className="mt-2 text-center text-[11px] leading-relaxed text-fg-subtle">
              Harmonic neighbours of <span className="font-mono text-fg-muted">11B</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
