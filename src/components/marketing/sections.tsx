import Link from "next/link";
import {
  ArrowRight,
  Check,
  FileDown,
  FileCode2,
  GripVertical,
  ListOrdered,
  Minus,
  Plus,
  Route,
  Activity,
  Waypoints,
} from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { CamelotWheel } from "@/components/music/camelot-wheel";
import { KeyBadge } from "@/components/music/key-badge";
import { energyColour } from "@/components/music/energy-meter";
import { PLANS, formatPrice } from "@/lib/billing/plans";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { DashboardPreview } from "./dashboard-preview";
import { WaitlistForm } from "./waitlist-form";
import { PREVIEW_FEATURE } from "./preview-data";
import { TIER_LABEL } from "@/lib/music/harmony";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-accent">
      {children}
    </p>
  );
}

function SectionHeading({
  eyebrow,
  title,
  body,
  className,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-fg sm:text-[40px] sm:leading-[1.1]">
        {title}
      </h2>
      {body ? <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">{body}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Hero */

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-ink-800">
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="pointer-events-none absolute left-1/2 top-[-240px] h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-accent/10 blur-[120px]" />
      <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-16 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center animate-fade-up">
          <Link
            href="/#how-it-works"
            className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-900/80 py-1 pl-1 pr-3 text-xs text-fg-muted transition-colors hover:border-ink-500"
          >
            <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-hover">
              Rekordbox
            </span>
            Works with Rekordbox XML exports
            <ArrowRight className="size-3" />
          </Link>
          <h1 className="mt-7 text-balance text-[40px] font-semibold leading-[1.04] tracking-[-0.03em] text-fg sm:text-6xl lg:text-[68px]">
            Prepare Better Sets.
            <br />
            <span className="text-fg-muted">Play With Confidence.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-[17px] leading-relaxed text-fg-muted">
            {siteConfig.description}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/#waitlist" size="lg" className="w-full sm:w-auto">
              Join the waitlist
              <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/#features" size="lg" variant="outline" className="w-full sm:w-auto">
              See how it works
            </ButtonLink>
          </div>
          <p className="mt-4 text-xs text-fg-subtle">Free plan at launch. No card required.</p>
        </div>

        <div className="relative mx-auto mt-16 max-w-5xl animate-fade-up [animation-delay:120ms]">
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Genres */

export function GenreStrip() {
  const genres = ["House", "Tech House", "Techno", "Minimal", "Deep House", "UK Garage"];
  return (
    <section className="border-b border-ink-800 bg-ink-900/40">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-7 sm:flex-row sm:justify-between">
        <p className="text-[13px] text-fg-subtle">Built for DJs who prepare</p>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {genres.map((g) => (
            <li key={g} className="font-mono text-[12px] uppercase tracking-[0.14em] text-fg-muted">
              {g}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Problem */

export function ProblemSection() {
  const before = [
    "Playlists in Rekordbox, notes on your phone, ideas in your head",
    "Scrolling for a track in the right key while the current one runs out",
    "Energy that peaks too early and nowhere to go after",
    "No clear record of what worked last time",
  ];
  const after = [
    "One workspace for your library, running order and notes",
    "Every transition labelled by key, BPM and energy change",
    "An energy graph that shows the journey before you play it",
    "Saved set versions you can revisit and export",
  ];
  return (
    <section className="border-b border-ink-800">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <SectionHeading
          eyebrow="Why SetPrep"
          title="Your set should be planned before you reach the booth."
          body="Good sets feel effortless because the hard thinking happened at home. DJ SetPrep gives that preparation a proper home: structured, visual and built around how DJs actually mix."
        />
        <div className="grid gap-px overflow-hidden rounded-lg border border-ink-700 bg-ink-700 sm:grid-cols-2">
          <div className="bg-ink-900 p-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
              Without a plan
            </p>
            <ul className="mt-5 space-y-4">
              {before.map((t) => (
                <li key={t} className="flex gap-3 text-[14px] leading-snug text-fg-muted">
                  <Minus className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-ink-900 p-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
              With DJ SetPrep
            </p>
            <ul className="mt-5 space-y-4">
              {after.map((t) => (
                <li key={t} className="flex gap-3 text-[14px] leading-snug text-fg">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- Features */

function FeatureCard({
  icon: Icon,
  title,
  body,
  visual,
  className,
}: {
  icon: typeof Route;
  title: string;
  body: string;
  visual?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-ink-700 bg-ink-900 transition-colors hover:border-ink-600",
        className,
      )}
    >
      {visual ? (
        <div className="relative flex min-h-[160px] items-center justify-center border-b border-ink-700 bg-ink-850 p-5">
          {visual}
        </div>
      ) : null}
      <div className="p-5">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-accent" strokeWidth={2} />
          <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">{body}</p>
      </div>
    </article>
  );
}

function ImportVisual() {
  const rows = [
    { t: "Midnight Ferry", k: "8A" as const, s: "New" },
    { t: "Glasshouse", k: "9A" as const, s: "New" },
    { t: "Lowercase", k: "9A" as const, s: "Duplicate" },
  ];
  return (
    <div className="w-full max-w-[300px] rounded-md border border-ink-600 bg-ink-900 text-[11px]">
      <div className="flex items-center gap-2 border-b border-ink-700 px-3 py-2 font-mono text-fg-subtle">
        <FileCode2 className="size-3.5" /> rekordbox.xml
      </div>
      {rows.map((r) => (
        <div key={r.t} className="flex items-center gap-2 border-b border-ink-800 px-3 py-1.5 last:border-0">
          <span className="flex-1 truncate text-fg-muted">{r.t}</span>
          <KeyBadge camelot={r.k} />
          <span
            className={cn(
              "w-16 rounded-xs px-1 py-px text-center text-[10px]",
              r.s === "New" ? "bg-excellent/10 text-excellent" : "bg-experimental/10 text-experimental",
            )}
          >
            {r.s}
          </span>
        </div>
      ))}
    </div>
  );
}

function BuilderVisual() {
  const rows = ["Glasshouse", "Lowercase", "Tidal Logic"];
  return (
    <div className="w-full max-w-[300px] space-y-1.5">
      {rows.map((r, i) => (
        <div
          key={r}
          className={cn(
            "flex items-center gap-2 rounded-sm border bg-ink-900 px-2 py-1.5 text-[12px]",
            i === 1
              ? "translate-x-3 border-accent-line shadow-[0_8px_24px_-8px_rgb(47_134_255/0.5)]"
              : "border-ink-700",
          )}
        >
          <GripVertical className="size-3.5 text-fg-subtle" />
          <span className="tnum font-mono text-[10px] text-fg-subtle">0{i + 2}</span>
          <span className="flex-1 text-fg-muted">{r}</span>
        </div>
      ))}
    </div>
  );
}

function EnergyVisual() {
  const values = [3, 4, 4, 5, 6, 6, 7, 8, 9, 8, 9, 7, 5];
  return (
    <div className="flex h-[110px] w-full max-w-[300px] items-end gap-1">
      {values.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-t-[2px]"
          style={{ height: `${v * 10}%`, backgroundColor: energyColour(v), opacity: 0.85 }}
        />
      ))}
    </div>
  );
}

function TransitionVisual() {
  const { from, to, report } = PREVIEW_FEATURE;
  const pct = report.bpm.percent;
  return (
    <div className="w-full max-w-[300px] rounded-md border border-ink-600 bg-ink-900 p-3 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="text-fg-muted">
          {from.title} → {to.title}
        </span>
        <span className="rounded-xs bg-experimental/10 px-1.5 py-px text-experimental">
          {report.tier ? TIER_LABEL[report.tier] : "Key unknown"}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 font-mono">
        {[
          ["Tempo", `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`],
          ["Key", `${from.camelot} → ${to.camelot}`],
          ["Energy", `${(report.energy.delta ?? 0) > 0 ? "+" : ""}${report.energy.delta ?? "n/a"}`],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xs bg-ink-800 px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wider text-fg-subtle">{l}</div>
            <div className="mt-0.5 text-fg">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-2.5 leading-relaxed text-fg-subtle">
        {report.key.explanation}
      </p>
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-16 border-b border-ink-800">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading
          eyebrow="Features"
          title="Everything between your library and the booth."
          body="Tools that respect how DJs think: keys in Camelot, tempo in BPM, sets as journeys. No gimmicks, no fake audio analysis."
        />
        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon={FileCode2}
            title="Rekordbox XML import"
            body="Import a Rekordbox collection export. Titles, artists, BPM, key and duration are read, keys are converted to Camelot, and duplicates are flagged in a preview before anything is saved."
            visual={<ImportVisual />}
          />
          <FeatureCard
            icon={ListOrdered}
            title="Set builder"
            body="Pick tracks from your library, drag them into a running order and track planned time against your slot. Save versions as the set evolves."
            visual={<BuilderVisual />}
          />
          <FeatureCard
            icon={Waypoints}
            title="Harmonic mixing assistant"
            body="Each transition is rated Excellent, Compatible, Experimental or Risky from Camelot key, tempo and energy, with a plain-English reason. They are guides, not rules: override any of them and add notes."
            visual={<CamelotWheel focus="8A" active={["8A", "7A", "9A", "8B"]} size={140} />}
          />
          <FeatureCard
            icon={Activity}
            title="Energy progression"
            body="See the shape of your set from opener to peak to close. Sudden drops and early peaks are highlighted so you can fix the journey, not just the order."
            visual={<EnergyVisual />}
          />
          <FeatureCard
            icon={Route}
            title="Transition analysis"
            body="BPM difference, key relationship and energy change for every pair, with a plain-English explanation of why a blend may be easy or tricky."
            visual={<TransitionVisual />}
          />
          <FeatureCard
            icon={FileDown}
            title="Prep sheet export"
            body="Export your running order with BPM, musical key, Camelot key and energy as a CSV prep sheet for the booth, your notes or a promoter."
            visual={
              <div className="w-full max-w-[300px] rounded-md border border-ink-600 bg-ink-900 p-3 font-mono text-[10.5px] leading-[1.7] text-fg-subtle">
                <div className="text-fg-muted">#,Title,Artist,BPM,Key,Camelot,Energy</div>
                <div>1,Midnight Ferry,Arlo Kade,122,Am,8A,4</div>
                <div>2,Glasshouse,Wren Taylor,123,Em,9A,4</div>
                <div>3,Lowercase,Mika Osei,124,Em,9A,5</div>
              </div>
            }
          />
        </div>
        <p className="mt-6 text-xs text-fg-subtle">
          Compatibility labels are based on track metadata and music theory. DJ SetPrep does not
          analyse your audio files and cannot guarantee how a mix will sound.
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- How it works */

export function HowItWorksSection() {
  const steps = [
    {
      n: "01",
      title: "Export from Rekordbox",
      body: "In Rekordbox, use File › Export Collection in xml format. No direct sync, no plugins: just a standard XML file.",
    },
    {
      n: "02",
      title: "Import and review",
      body: "Upload the XML. Preview every track, see which are new or already in your library, then confirm the import.",
    },
    {
      n: "03",
      title: "Build your running order",
      body: "Set a target duration and BPM range, pull in tracks and drag them into order. Planned and remaining time update as you go.",
    },
    {
      n: "04",
      title: "Check, adjust, export",
      body: "Review transitions and the energy curve, override anything you disagree with, then export your prep sheet.",
    },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-16 border-b border-ink-800 bg-ink-900/30">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading eyebrow="How it works" title="From collection to prep sheet in four steps." />
        <ol className="mt-14 grid gap-px overflow-hidden rounded-lg border border-ink-700 bg-ink-700 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n} className="bg-ink-900 p-6">
              <span className="font-mono text-[13px] font-semibold text-accent">{s.n}</span>
              <h3 className="mt-4 text-[15px] font-semibold text-fg">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Pricing */

export function PricingSection() {
  const free = PLANS.free;
  const pro = PLANS.pro;
  return (
    <section id="pricing" className="scroll-mt-16 border-b border-ink-800">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading
          eyebrow="Pricing"
          title="Start free. Upgrade when you are preparing every week."
          className="mx-auto text-center"
        />
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
          {[free, pro].map((plan) => {
            const isPro = plan.id === "pro";
            return (
              <div
                key={plan.id}
                className={cn(
                  "relative flex flex-col rounded-lg border p-7",
                  isPro ? "border-accent-line bg-ink-900 shadow-[0_0_0_1px_rgb(47_134_255/0.15)]" : "border-ink-700 bg-ink-900",
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-fg">{plan.name}</h3>
                  {isPro && !plan.available ? (
                    <span className="rounded-xs border border-accent-line bg-accent-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-hover">
                      Coming soon
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-[13px] text-fg-subtle">{plan.blurb}</p>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="tnum text-4xl font-semibold tracking-tight text-fg">
                    {formatPrice(plan.monthlyPricePence)}
                  </span>
                  <span className="text-sm text-fg-subtle">/ month</span>
                </div>
                <ul className="mt-7 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[14px] text-fg-muted">
                      <Check className={cn("mt-0.5 size-4 shrink-0", isPro ? "text-accent" : "text-fg-subtle")} />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  {isPro ? (
                    <ButtonLink href="/#waitlist" variant="outline" className="w-full">
                      Join the waitlist
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/#waitlist" className="w-full">
                      Join the waitlist
                    </ButtonLink>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-fg-subtle">
          Pro is not on sale yet. The proposed price may change before launch.
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- FAQ */

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Does DJ SetPrep connect directly to Rekordbox?",
    a: "No. DJ SetPrep works with Rekordbox XML exports. You export your collection from Rekordbox and import the file. There is no live sync with your Rekordbox library, and nothing is written back to it.",
  },
  {
    q: "Does it analyse my audio?",
    a: "No. DJ SetPrep uses your track metadata (BPM, key, duration and the energy ratings you set). It does not listen to or upload your audio files, so the accuracy of its suggestions depends on the accuracy of your tags.",
  },
  {
    q: "Will a transition marked Excellent always sound good?",
    a: "Not necessarily. Labels are based on Camelot wheel relationships, BPM and energy. They are a helpful starting point, not a guarantee. Arrangement, vocals and basslines all matter, so trust your ears and override any suggestion.",
  },
  {
    q: "What about Serato, Traktor or Engine DJ?",
    a: "Not yet. We are starting with Rekordbox because it is the most common choice for club DJs. You can still add tracks manually in the meantime.",
  },
  {
    q: "What is the difference between Free and Pro?",
    a: "Free covers your library, Rekordbox import, a small number of saved sets and CSV export. Pro adds unlimited sets, energy progression, full transition reports and future premium features. Pro is not on sale yet.",
  },
  {
    q: "Is my library private?",
    a: "Yes. Right now your tracks and sets are saved only in your own browser and never sent to us. When accounts launch, your data will be tied to your account and not visible to other users.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-16 border-b border-ink-800 bg-ink-900/30">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading eyebrow="FAQ" title="Straight answers." body="What DJ SetPrep does, and what it does not." />
        <div className="divide-y divide-ink-700 border-y border-ink-700">
          {FAQS.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-fg [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus className="size-4 shrink-0 text-fg-subtle transition-transform group-open:rotate-45" />
              </summary>
              <p className="pb-5 pr-8 text-[14px] leading-relaxed text-fg-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Final CTA */

export function FinalCta() {
  return (
    <section id="waitlist" className="relative scroll-mt-14 overflow-hidden border-b border-ink-800">
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
      <div className="relative mx-auto max-w-3xl px-5 py-24 text-center">
        <h2 className="text-balance text-3xl font-semibold tracking-tight text-fg sm:text-[44px] sm:leading-[1.08]">
          Your next set starts here.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-fg-muted">
          Accounts open soon. Join the waitlist for early access, or try the workspace now in local
          mode: your library stays in your browser.
        </p>
        <div className="mt-8">
          <WaitlistForm />
        </div>
        <p className="mt-6 text-[13px] text-fg-subtle">
          <Link href="/dashboard" className="text-fg-muted underline-offset-4 hover:text-fg hover:underline">
            Open the local workspace
          </Link>
        </p>
      </div>
    </section>
  );
}

async function CopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}

export function MarketingFooter() {
  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-fg-subtle">
            Rekordbox is a trademark of AlphaTheta Corporation. DJ SetPrep is an independent product
            and is not affiliated with or endorsed by AlphaTheta.
          </p>
        </div>
        <nav className="flex gap-6 text-[13px] text-fg-muted" aria-label="Footer">
          <Link href="/#features" className="hover:text-fg">Features</Link>
          <Link href="/#pricing" className="hover:text-fg">Pricing</Link>
          <Link href="/#faq" className="hover:text-fg">FAQ</Link>
          <Link href="/privacy" className="hover:text-fg">Privacy</Link>
          <Link href="/terms" className="hover:text-fg">Terms</Link>
        </nav>
      </div>
      <div className="border-t border-ink-800">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-fg-subtle">
          © <CopyrightYear /> DJ SetPrep
        </p>
      </div>
    </footer>
  );
}
