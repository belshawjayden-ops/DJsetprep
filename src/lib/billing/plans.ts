/**
 * Plan definitions and entitlements.
 *
 * Billing is NOT live. This module is the single place that answers
 * "what can this user do?", so Stripe can later set `planId` on the
 * subscription record without touching feature code.
 */

export type PlanId = "free" | "pro";

export interface Entitlements {
  /** null = unlimited */
  maxSavedSets: number | null;
  maxLibraryTracks: number | null;
  energyProgression: boolean;
  advancedTransitionReports: boolean;
  advancedSetAnalysis: boolean;
  exportFormats: ReadonlyArray<"csv" | "pdf">;
}

export interface Plan {
  id: PlanId;
  name: string;
  /** Monthly price in pence (GBP). 0 for free. */
  monthlyPricePence: number;
  blurb: string;
  features: string[];
  entitlements: Entitlements;
  /** Stripe price id, populated once billing is configured. */
  stripePriceEnvKey?: string;
  available: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    monthlyPricePence: 0,
    blurb: "Everything you need to prepare your first sets.",
    features: [
      "Up to 3 saved sets",
      "Track library up to 500 tracks",
      "Rekordbox XML import",
      "Set builder with drag-and-drop ordering",
      "Basic Camelot compatibility labels",
      "CSV export",
    ],
    entitlements: {
      maxSavedSets: 3,
      maxLibraryTracks: 500,
      energyProgression: false,
      advancedTransitionReports: false,
      advancedSetAnalysis: false,
      exportFormats: ["csv"],
    },
    available: true,
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthlyPricePence: 999,
    blurb: "For DJs preparing sets every week.",
    features: [
      "Unlimited saved sets and versions",
      "Unlimited library",
      "Energy progression graph and warnings",
      "Full transition reports with explanations",
      "Advanced set analysis",
      "Future premium features as they ship",
    ],
    entitlements: {
      maxSavedSets: null,
      maxLibraryTracks: null,
      energyProgression: true,
      advancedTransitionReports: true,
      advancedSetAnalysis: true,
      exportFormats: ["csv", "pdf"],
    },
    stripePriceEnvKey: "STRIPE_PRICE_PRO_MONTHLY",
    available: false,
  },
};

export function formatPrice(pence: number): string {
  if (pence === 0) return "£0";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(pence / 100);
}

export function getEntitlements(planId: PlanId): Entitlements {
  return PLANS[planId].entitlements;
}

export function canCreateSet(planId: PlanId, currentSetCount: number): boolean {
  const max = getEntitlements(planId).maxSavedSets;
  return max === null || currentSetCount < max;
}

/**
 * Pro is not on sale yet, so during early access everyone can try the Pro
 * analysis features. They are labelled "Pro preview" in the app. Turn this
 * off when Stripe goes live and Pro becomes a paid plan.
 */
export const PRO_PREVIEW = true;

export type ProFeature = "energyProgression" | "advancedTransitionReports" | "advancedSetAnalysis";

export function hasFeature(planId: PlanId, feature: ProFeature): boolean {
  return PRO_PREVIEW || getEntitlements(planId)[feature];
}

/** True when a feature is only available because of the early access preview. */
export function isPreviewOnly(planId: PlanId, feature: ProFeature): boolean {
  return PRO_PREVIEW && !getEntitlements(planId)[feature];
}
