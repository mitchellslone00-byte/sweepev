import sitesData from "@/data/sites.json";

export type Site = {
  slug: string;
  name: string;
  tagline: string;
  rating: number;
  bonus: string;
  promoCode: string;
  homepageUrl: string;
  affiliateUrl: string;
  available: string;
  highlights: string[];
  pros: string[];
  cons: string[];
  strategy?: {
    edge: string;
    washingGames?: string[];
    washingNotes?: string;
    guideUrl?: string;
  };
  /** Visible h1 on the review page. Falls back to "{name} Review". */
  reviewTitle?: string;
  /**
   * The <title> tag, tuned for a search listing rather than as a page heading.
   * Budget 50 characters: the layout template appends " · SweepEV".
   */
  seoTitle?: string;
  /** Custom meta description for the review page, for CTR-tuned search snippets. */
  metaDescription?: string;
  /** ISO 8601 date the review was first published (Review schema datePublished). Falls back to siteConfig.lastUpdatedISO. */
  publishedAt?: string;
  /** ISO 8601 date the review was last updated (Review schema dateModified). Falls back to siteConfig.lastUpdatedISO. */
  updatedAt?: string;
  /** Short path for where to redeem the promo code, shown in the offer box, e.g. "Get Coins → Redeem Code". */
  promoCodeHow?: string;
  /**
   * States where the site does not operate. Undefined means we have not been
   * able to verify the list, which is not the same as "restricted nowhere":
   * such a site is left off state availability listings rather than assumed
   * available. An empty array is a positive finding, i.e. we read the terms
   * and they named no states.
   */
  restrictedStates?: string[];
  /**
   * Sites we have positively confirmed still serve states that ban the standard
   * dual-currency model. Banned-state pages list only these, so a site missing
   * restrictedStates data is never surfaced there by accident. The optional
   * per-state note explains how the product differs.
   */
  bannedStateAccess?: {
    note: string;
    states?: Record<string, string>;
    /** Optional deeper page per state, e.g. /states/indiana/crown-coins. */
    guides?: Record<string, string>;
  };
  bonusImage?: string;
  saleImage?: string;
  promoImage?: string;
  dailyBonusImage?: string;
  /** Wide lobby/interface screenshot, rendered full-width (not affected by compactImages). */
  interfaceImage?: string;
  /** Tall/portrait screenshot (e.g. a daily streak ladder), always rendered capped and centered. */
  dailyLadderImage?: string;
  /** Screenshot of the VIP / loyalty program, always rendered capped and centered. */
  vipImage?: string;
  /** Screenshot of the VIP tier table, always rendered capped and centered. */
  vipTiersImage?: string;
  /** Screenshot of the missions or quests panel, always rendered capped and centered. */
  missionsImage?: string;
  /** Overrides the generated alt for bonusImage, for offers that are not the welcome bundle. */
  bonusImageAlt?: string;
  /** Screenshot of the game provider breakdown, rendered full width. */
  providersImage?: string;
  /** Screenshot of a seasonal game pass and its tier rewards, always rendered capped and centered. */
  gamePassImage?: string;
  /** Screenshot of the monthly challenge list and tier milestones, always rendered capped and centered. */
  monthlyChallengesImage?: string;
  /** Screenshot of a processed redemption receipt, always rendered capped and centered. */
  redemptionImage?: string;
  /** Overrides the generated alt for redemptionImage, for shots that are not a receipt. */
  redemptionImageAlt?: string;
  /** Redeemable bonus codes for free SC — shown as a bold callout on the review and a homepage banner. */
  bonusCodes?: { code: string; sc: number }[];
  /** Render bonus/daily images centered and capped (for lower-res screenshots) instead of full-width. */
  compactImages?: boolean;
  faqs?: { q: string; a: string }[];
  /** Optional tier override. Otherwise tier is derived from rank in SiteCard. */
  tier?: "S" | "A" | "B" | "C";
  /** When set, the site is announced but registration is not open yet. Renders a launch
   * banner, suppresses the rating and Review schema, and keeps it out of rankings and comparisons. */
  comingSoon?: { message: string; image?: string };
  /** When set, renders a prominent closure banner (review) and a "shutting down" overlay (ranking card). */
  shutdownNotice?: {
    /** Display date shown in the banner/overlay headline, e.g. "September 26th". */
    date: string;
    /** ISO date of the final day, e.g. "2026-10-28". Drives hasClosed(). */
    endsAt?: string;
    /** Full notice paragraph shown in the review-page banner. */
    message: string;
  };
  relatedSites?: string[];
  statePages?: { label: string; href: string }[];
  /** Fastest redemption info for the Fastest Payouts page. speedHours = sort key (0 = instant). */
  redemption?: {
    fastestMethod: string;
    fastestTime: string;
    speedHours: number;
    min?: string | null;
    note?: string | null;
  };
  /** Alt text override for `<<interfaceimage>>`. */
  interfaceImageAlt?: string;
  /** Alt text override for `<<promoimage>>`. */
  promoImageAlt?: string;
  /** Level-progression rows for sites built around a levelling system, shown by `<<leveltable>>`. */
  levelTable?: { level: number; name: string; unlocks: string }[];
  /** Optional caption shown under the level table. */
  levelTableCaption?: string;
  /** Daily login SC for the Free Daily SC page. amount = base (non-VIP) rate used for ranking/monthly calc. */
  dailySC?: {
    amount: number;
    display: string;
    claim: string;
    note: string | null;
    scales: boolean;
    /** True when the amount shown is a representative VIP-tier rate, not the base rate. */
    vip?: boolean;
    /** True when the site also drops free SC links we post in the Discord (extra on top of the login SC). */
    discordLinks?: boolean;
    /** Optional longer explanation shown in a hover/tap tooltip on the claim note. */
    tip?: string;
  };
};

/**
 * The current year, substituted for any `{year}` token in a site title,
 * heading or description as this module loads.
 *
 * Titles in this niche carry the year and check-meta requires one, but a year
 * typed into data/sites.json goes stale on 1 January while the compare, state
 * and home routes compute theirs from the clock and roll over by themselves.
 * Left as literals, 46 reviews would have read "2026" beside comparisons
 * reading "2027": stale on the pages that matter most, at the exact point in
 * the year when freshness counts for most here.
 *
 * Pages are statically generated, so this is fixed at build time. A deploy in
 * the new year is what rolls it over, the same as every other route.
 *
 * Dated facts ("closed in October 2026", "shut down in September 2026") are
 * written as literal years on purpose and are deliberately left alone.
 */
const YEAR = String(new Date().getFullYear());

/**
 * A site's own blocked-state list, written into its FAQ answers.
 *
 * Those answers used to enumerate the states as prose, duplicating
 * restrictedStates by hand. Adding Oklahoma and Indiana to the data left 31
 * of them stale, each still naming the old set inside FAQPage structured
 * data, so a search result could have told a reader in Oklahoma that a site
 * served them. Prose that restates data drifts from it; a token cannot.
 *
 * {availableCount} is 50 minus the block list, which is the convention the
 * existing copy already used when it said things like "the other 36 states".
 */
function formatStates(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

function withStates(value: string, site: Site): string {
  if (!value.includes("{")) return value;
  const blocked = site.restrictedStates ?? [];
  return value
    .split("{restrictedStates}").join(formatStates(blocked))
    .split("{restrictedCount}").join(String(blocked.length))
    .split("{availableCount}").join(String(50 - blocked.length));
}
/**
 * Resolve every token in every string of an entry.
 *
 * This started as three named fields, then grew to FAQ answers, then to
 * strategy.edge, and each time something was still carrying a stale list:
 * cons, the available line, a FAQ further down. Naming the fields was the
 * bug. A deep walk cannot forget one.
 *
 * Only literal tokens are touched, so dated facts written as plain years
 * ("closed in October 2026") are untouched by design.
 */
function resolveTokens<T>(node: T, site: Site): T {
  if (typeof node === "string") {
    const blocked = site.restrictedStates ?? [];
    return node
      .split("{year}").join(YEAR)
      .split("{restrictedStates}").join(formatStates(blocked))
      .split("{restrictedCount}").join(String(blocked.length))
      .split("{availableCount}").join(String(50 - blocked.length)) as unknown as T;
  }
  if (Array.isArray(node)) return node.map((v) => resolveTokens(v, site)) as unknown as T;
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) out[k] = resolveTokens(v, site);
    return out as T;
  }
  return node;
}

export const sites: Site[] = (sitesData as Site[]).map((s) => resolveTokens(s, s));

/**
 * True when we have actually read this site's state eligibility, so it can be
 * placed on a per-state page. Sites without the data are not claimed to be
 * available anywhere.
 */
export function hasVerifiedStates(site: Site): boolean {
  return Array.isArray(site.restrictedStates);
}

/**
 * True once a closing site's final day has passed.
 *
 * Both previous closures sat on the site in future tense for weeks after the
 * fact, because taking them down was a thing someone had to remember. This
 * makes listings stop recommending a dead site on the next build instead.
 */
export function hasClosed(site: Site): boolean {
  const endsAt = site.shutdownNotice?.endsAt;
  if (!endsAt) return false;
  return new Date().toISOString().slice(0, 10) > endsAt;
}

/** Sites eligible for rankings and listings: open, launched, and not past their closing date. */
export const listableSites: Site[] = sites.filter(
  (s) => !hasClosed(s) && !s.comingSoon
);

/** Ranking tiers, best first. */
export type Tier = "S" | "A" | "B" | "C";

/**
 * The tier on a site's badge.
 *
 * Derived from the site's place in the canonical ranking, never from its
 * place in whatever list is being rendered. SiteCard used to take the rank it
 * was handed for display and derive the tier from that as well, so on a state
 * page - where the list is filtered to the sites available there - position in
 * that short list decided the badge. SpeedSweeps showed an A on Tennessee
 * against a C everywhere else, two tiers out, on a page that recommends sites.
 *
 * A second copy of the same ladder also lived in lib/comparisons.ts, kept in
 * step by hand and reading from a different ranking (all sites, including
 * closed ones) than the homepage used. It agreed only because every tier
 * boundary happened to sit above the first closed entry; one closure inside
 * the top 20 would have split them. Both callers now share this.
 */
export function tierOf(site: Site): Tier {
  if (site.tier) return site.tier;
  const rank = listableSites.findIndex((s) => s.slug === site.slug) + 1;
  if (rank < 1) return "C";
  if (rank <= 5) return "S";
  if (rank <= 10) return "A";
  if (rank <= 14) return "B";
  return "C";
}

export function getSite(slug: string): Site | undefined {
  return sites.find((s) => s.slug === slug);
}
