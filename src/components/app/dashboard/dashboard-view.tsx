"use client";

import { usePlan } from "@/hooks/use-session";
import { BrowserDataImport } from "@/components/app/browser-data-import";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useNow } from "@/hooks/use-now";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Disc3,
  FileUp,
  Gauge,
  Info,
  Library,
  ListMusic,
  Plus,
  Zap,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { workspaceStore } from "@/lib/data/workspace-store";
import {
  bpmHistogram,
  prepChecklist,
  recentSets,
  recentTracks,
  setDurationSec,
  summariseLibrary,
  type PrepStep,
} from "@/lib/domain/selectors";
import type { Track, WorkspaceData } from "@/lib/domain/schemas";
import { PLANS } from "@/lib/billing/plans";
import {
  formatBpm,
  formatDuration,
  formatLongDuration,
  formatRelative,
  pluralise,
} from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Stat } from "@/components/ui/stat";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { KeyBadge } from "@/components/music/key-badge";
import { EnergyMeter } from "@/components/music/energy-meter";
import { PageHeader } from "@/components/app/page-header";
import { BpmDistributionChart } from "./bpm-chart";

function greeting(date: Date): string {
  const h = date.getHours();
  if (h < 5) return "Late session";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function DashboardView() {
  const ws = useWorkspace();
  const now = useNow();

  const header = (
    <PageHeader
      title={now ? `${greeting(now)}.` : " "}
      description={
        now
          ? `${new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now)}. Here is where your preparation stands.`
          : " "
      }
      actions={
        <>
          <ButtonLink href="/import" variant="secondary" size="md">
            <FileUp className="size-4" /> Import XML
          </ButtonLink>
          <ButtonLink href="/sets/new" size="md">
            <Plus className="size-4" /> Quick create set
          </ButtonLink>
        </>
      }
    />
  );

  if (ws.status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <DashboardSkeleton />
      </div>
    );
  }

  if (ws.status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <WorkspaceError message={ws.error} mode={ws.mode} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <DashboardContent data={ws.data} now={now} />
    </div>
  );
}

function DashboardContent({ data, now }: { data: WorkspaceData; now: Date | null }) {
  const summary = useMemo(() => summariseLibrary(data.tracks), [data.tracks]);
  const histogram = useMemo(() => bpmHistogram(data.tracks), [data.tracks]);
  const recent = useMemo(() => recentTracks(data.tracks, 6), [data.tracks]);
  const sets = useMemo(() => recentSets(data.sets, 4), [data.sets]);
  const steps = useMemo(() => prepChecklist(data), [data]);
  const tracksById = useMemo(() => new Map(data.tracks.map((t) => [t.id, t])), [data.tracks]);
  const maxSets = PLANS[usePlan()].entitlements.maxSavedSets;

  return (
    <>
      <BrowserDataImport account={data} />
      {summary.sampleCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-md border border-accent-line bg-accent-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <p className="text-[13px] leading-relaxed text-fg-muted">
              <span className="font-medium text-fg">Sample library loaded.</span>{" "}
              {pluralise(summary.sampleCount, "fictional track")} are here so you can explore. Import
              your Rekordbox XML to work with your own music.
            </p>
          </div>
          <ButtonLink href="/import" size="sm" variant="secondary" className="shrink-0">
            Import my library <ArrowRight className="size-3.5" />
          </ButtonLink>
        </div>
      ) : null}

      {/* Stats strip */}
      <Panel className="grid grid-cols-2 divide-ink-700 sm:grid-cols-3 xl:grid-cols-5 [&>*]:border-ink-700 [&>*:not(:last-child)]:border-b sm:[&>*]:border-b-0 sm:divide-x">
        <Stat
          icon={Library}
          label="Tracks"
          value={summary.trackCount.toLocaleString("en-GB")}
          hint={
            summary.sampleCount > 0 ? `${summary.sampleCount} sample` : `${summary.genres.length} genres`
          }
        />
        <Stat
          icon={Disc3}
          label="Saved sets"
          value={
            <>
              {data.sets.length}
              {maxSets !== null ? <span className="text-fg-subtle"> / {maxSets}</span> : null}
            </>
          }
          hint="Free plan limit"
        />
        <Stat
          icon={Gauge}
          label="BPM range"
          value={
            summary.bpmMin !== null && summary.bpmMax !== null
              ? `${formatBpm(summary.bpmMin)}–${formatBpm(summary.bpmMax)}`
              : "–"
          }
          hint="Across your library"
        />
        <Stat
          icon={Zap}
          label="Avg energy"
          value={
            summary.averageEnergy !== null ? (
              <>
                {summary.averageEnergy.toFixed(1)}
                <span className="text-fg-subtle"> /10</span>
              </>
            ) : (
              "–"
            )
          }
          hint="From your ratings"
        />
        <Stat
          icon={Clock}
          label="Runtime"
          value={formatLongDuration(summary.totalDurationSec)}
          hint={
            summary.missingKeyCount > 0
              ? `${summary.missingKeyCount} without a key`
              : "All tracks have a key"
          }
        />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Recent sets */}
          <Panel>
            <PanelHeader
              title="Recent sets"
              description="Your latest running orders"
              action={
                data.sets.length > 0 ? (
                  <Link href="/sets" className="text-xs text-fg-muted hover:text-fg">
                    View all
                  </Link>
                ) : null
              }
            />
            {sets.length === 0 ? (
              <EmptyState
                icon={Disc3}
                title="No sets yet"
                description="Create your first set to plan a running order, check key changes and map the energy of the night."
                action={
                  <ButtonLink href="/sets/new" size="sm">
                    <Plus className="size-4" /> Create a set
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-y divide-ink-800">
                {sets.map((s) => {
                  const planned = setDurationSec(s, tracksById);
                  const target = s.targetDurationMin * 60;
                  return (
                    <li key={s.id}>
                      <Link
                        href={`/sets/${s.id}`}
                        className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-ink-850"
                      >
                        <Disc3 className="size-4 shrink-0 text-fg-subtle" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-fg">{s.name}</p>
                          <p className="text-xs text-fg-subtle">
                            {pluralise(s.trackIds.length, "track")} · {formatBpm(s.startBpm)} →{" "}
                            {formatBpm(s.endBpm)} BPM · v{s.version}
                          </p>
                        </div>
                        <div className="hidden w-40 sm:block">
                          <div className="flex justify-between text-[11px] text-fg-subtle">
                            <span className="tnum font-mono">{formatLongDuration(planned)}</span>
                            <span className="tnum font-mono">{formatLongDuration(target)}</span>
                          </div>
                          <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink-700">
                            <div
                              className="h-full bg-accent"
                              style={{ width: `${Math.min(100, (planned / target) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className="w-16 text-right text-[11px] text-fg-subtle">
                          {now ? formatRelative(s.updatedAt, now) : ""}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* Recently added tracks */}
          <Panel>
            <PanelHeader
              title="Recently added tracks"
              description="Newest additions to your library"
              action={
                <Link href="/library" className="text-xs text-fg-muted hover:text-fg">
                  Open library
                </Link>
              }
            />
            {recent.length === 0 ? (
              <EmptyState
                icon={ListMusic}
                title="Your library is empty"
                description="Import a Rekordbox XML export or add tracks manually to start planning."
                action={
                  <ButtonLink href="/import" size="sm">
                    <FileUp className="size-4" /> Import XML
                  </ButtonLink>
                }
              />
            ) : (
              <RecentTracksTable tracks={recent} now={now} />
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel>
            <PanelHeader
              title="Set preparation"
              description="Your path from collection to prep sheet"
            />
            <ol className="p-2">
              {steps.map((step, i) => (
                <PrepStepRow key={step.id} step={step} index={i} />
              ))}
            </ol>
          </Panel>

          <Panel>
            <PanelHeader
              title="BPM distribution"
              description="How your library spreads across tempos"
            />
            <div className="px-3 pb-3 pt-4">
              {histogram.length > 0 ? (
                <BpmDistributionChart data={histogram} />
              ) : (
                <p className="py-8 text-center text-[13px] text-fg-subtle">No tracks to chart yet.</p>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Genre mix" description="Based on genre tags" />
            <ul className="space-y-2.5 p-4">
              {summary.genres.slice(0, 6).map((g) => (
                <li key={g.genre} className="grid grid-cols-[110px_1fr_28px] items-center gap-3">
                  <span className="truncate text-[12px] text-fg-muted">{g.genre}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                    <span
                      className="block h-full rounded-full bg-accent/80"
                      style={{ width: `${(g.count / summary.trackCount) * 100}%` }}
                    />
                  </span>
                  <span className="tnum text-right font-mono text-[11px] text-fg-subtle">
                    {g.count}
                  </span>
                </li>
              ))}
              {summary.genres.length === 0 ? (
                <li className="py-4 text-center text-[13px] text-fg-subtle">No genre tags yet.</li>
              ) : null}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function RecentTracksTable({ tracks, now }: { tracks: Track[]; now: Date | null }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed text-left">
        <thead>
          <tr className="border-b border-ink-700 text-[10px] font-medium uppercase tracking-[0.1em] text-fg-subtle">
            <th className="py-2 pl-4 pr-3 font-medium">Track</th>
            <th className="w-16 px-3 py-2 text-right font-medium">BPM</th>
            <th className="w-24 px-3 py-2 font-medium">Key</th>
            <th className="w-28 px-3 py-2 font-medium">Energy</th>
            <th className="w-16 px-3 py-2 text-right font-medium">Time</th>
            <th className="w-36 py-2 pl-3 pr-4 text-right font-medium">Added</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-800">
          {tracks.map((t) => (
            <tr key={t.id} className="transition-colors hover:bg-ink-850">
              <td className="py-2.5 pl-4 pr-3">
                <p className="truncate text-[13px] text-fg">{t.title}</p>
                <p className="truncate text-[11px] text-fg-subtle">
                  {t.artist}
                  {t.genre ? ` · ${t.genre}` : ""}
                </p>
              </td>
              <td className="tnum px-3 py-2.5 text-right font-mono text-[12px] text-fg-muted">
                {formatBpm(t.bpm)}
              </td>
              <td className="px-3 py-2.5">
                <span className="inline-flex items-center gap-2">
                  <KeyBadge camelot={t.camelotKey} />
                  <span className="w-8 font-mono text-[11px] text-fg-subtle">{t.musicalKey ?? ""}</span>
                </span>
              </td>
              <td className="px-3 py-2.5">
                <EnergyMeter value={t.energy} unset={t.energyUnset} />
              </td>
              <td className="tnum px-3 py-2.5 text-right font-mono text-[12px] text-fg-subtle">
                {formatDuration(t.durationSec)}
              </td>
              <td className="py-2.5 pl-3 pr-4 text-right text-[11px] text-fg-subtle">
                {t.source === "sample" ? (
                  <Badge className="mr-2">Sample</Badge>
                ) : null}
                {now ? formatRelative(t.dateAdded, now) : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PrepStepRow({ step, index }: { step: PrepStep; index: number }) {
  const Icon = step.status === "done" ? CheckCircle2 : step.status === "next" ? CircleDot : Circle;
  return (
    <li>
      <Link
        href={step.href}
        className="group flex items-start gap-3 rounded-md px-2.5 py-2.5 transition-colors hover:bg-ink-850"
      >
        <Icon
          className={
            step.status === "done"
              ? "mt-0.5 size-4 shrink-0 text-excellent"
              : step.status === "next"
                ? "mt-0.5 size-4 shrink-0 text-accent"
                : "mt-0.5 size-4 shrink-0 text-ink-500"
          }
        />
        <div className="min-w-0 flex-1">
          <p
            className={
              step.status === "todo" ? "text-[13px] text-fg-muted" : "text-[13px] font-medium text-fg"
            }
          >
            <span className="mr-1.5 font-mono text-[11px] text-fg-subtle">0{index + 1}</span>
            {step.label}
          </p>
          <p className="mt-0.5 text-xs text-fg-subtle">{step.detail}</p>
        </div>
        {step.status === "next" ? (
          <Badge tone="accent" className="mt-0.5">
            Next
          </Badge>
        ) : null}
      </Link>
    </li>
  );
}

function WorkspaceError({ message, mode }: { message: string; mode: "local" | "supabase" }) {
  const [confirming, setConfirming] = useState(false);
  if (mode === "supabase") {
    return (
      <Panel className="p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" />
          <div>
            <h2 className="text-[15px] font-semibold text-fg">We could not load your account</h2>
            <p className="mt-1 text-[13px] text-fg-muted">{message}</p>
            <p className="mt-1 text-[13px] text-fg-subtle">Nothing in your account has been changed.</p>
            <Button size="sm" variant="secondary" className="mt-4" onClick={() => void workspaceStore.reload()}>
              Try again
            </Button>
          </div>
        </div>
      </Panel>
    );
  }
  return (
    <Panel className="p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" />
        <div>
          <h2 className="text-[15px] font-semibold text-fg">We could not load your workspace</h2>
          <p className="mt-1 text-[13px] text-fg-muted">{message}</p>
          <p className="mt-1 text-[13px] text-fg-subtle">
            Your saved data has not been changed. Resetting replaces it with the sample library.
          </p>
          <div className="mt-4 flex gap-2">
            {confirming ? (
              <>
                <Button size="sm" onClick={() => void workspaceStore.reset()}>
                  Yes, reset workspace
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>
                Reset workspace
              </Button>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-[86px] w-full rounded-lg" />
      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <Skeleton className="h-[180px] w-full rounded-lg" />
          <Skeleton className="h-[320px] w-full rounded-lg" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-[280px] w-full rounded-lg" />
          <Skeleton className="h-[200px] w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
