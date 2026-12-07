#!/usr/bin/env node
/**
 * Flags page titles and meta descriptions that Google would truncate.
 *
 * Titles are measured with the " · SweepEV" suffix the layout template appends,
 * because that is what actually renders and it is easy to forget: most of the
 * titles that were over the limit had been written by hand without counting it.
 *
 * Descriptions cover both hand-written ones in sites.json and the fallback
 * generated from tagline + bonus, since both have overflowed before.
 *
 * Run with `npm run check:meta`.
 */
const fs = require("fs");

const TITLE_LIMIT = 60;
const TITLE_SUFFIX = " · SweepEV".length;
const DESC_LIMIT = 160;
const DESC_SOFT_MIN = 70; // much shorter than this and we are wasting the slot

// Pre-launch pages still render a title and a description, so they are checked too.
const sites = JSON.parse(fs.readFileSync("data/sites.json", "utf8"));
// Card rip reviews render through the same title template, so they get the same
// budget. They were overflowing unnoticed while this script only read sites.json.
const ripSites = JSON.parse(fs.readFileSync("data/rip-sites.json", "utf8"));

// lib/sites.ts substitutes the current year for a `{year}` token in titles,
// headings and descriptions, so this script has to resolve it the same way.
// The token is six characters and a year is four: measuring the token would
// report every title two characters longer than it actually renders, and the
// year check below would never see a year at all.
const YEAR = String(new Date().getFullYear());
const resolveYear = (v) => (typeof v === "string" ? v.split("{year}").join(YEAR) : v);

const problems = [];
const titleCounts = new Map();

for (const s of [...sites, ...ripSites]) {
  // ---- title ----
  const titleCustom = Boolean(s.seoTitle || s.reviewTitle);
  const title = resolveYear(s.seoTitle ?? s.reviewTitle ?? `${s.name} Review, Bonus, Promo Code & Payouts`);
  const rendered = title.length + TITLE_SUFFIX;
  if (rendered > TITLE_LIMIT) {
    problems.push([s.slug, rendered, titleCustom ? "hand-written" : "generated", "title too long"]);
  }
  if (!/20\d\d/.test(title)) {
    problems.push([s.slug, rendered, titleCustom ? "hand-written" : "generated", "title has no year"]);
  }
  // lib/sites.ts resolves the token in seoTitle, reviewTitle and
  // metaDescription only. Anywhere else it reaches the page as literal
  // "{year}" text, so fail loudly rather than ship braces to a reader.
  const RESOLVED_FIELDS = new Set(["seoTitle", "reviewTitle", "metaDescription"]);
  const leaked = [];
  (function walk(node, path) {
    if (typeof node === "string") {
      if (node.includes("{year}") && !RESOLVED_FIELDS.has(path[0])) leaked.push(path.join("."));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) walk(v, [...path, k]);
    }
  })(s, []);
  for (const field of leaked) {
    problems.push([s.slug, 0, "hand-written", "{year} token in " + field + ", which is never resolved"]);
  }

  // Body markers (<<section:...>>, <<guide>>, the image tags) are replaced
  // only when they stand alone as their own paragraph. One missing blank
  // line and the marker reaches the page as literal text, which a grep for
  // << in the rendered HTML cannot see, because the brackets come back
  // escaped. That is exactly how <<section:Getting paid>> once shipped to a
  // reader, so this checks the data, where the brackets are still real.
  const BLANK = String.fromCharCode(10) + String.fromCharCode(10);
  const edge = (s.strategy && s.strategy.edge) || "";
  for (const para of edge.split(BLANK)) {
    const marks = para.match(/<<[^>]+>>/g);
    if (marks && para.trim() !== marks[0]) {
      problems.push([s.slug, 0, "hand-written", "marker " + marks[0] + " is not its own paragraph"]);
    }
  }

  const hook = title.replace(/^[^:]+:\s*/, "");
  titleCounts.set(hook, (titleCounts.get(hook) ?? 0) + 1);

  // ---- description ----
  const descCustom = Boolean(s.metaDescription);
  const desc = resolveYear(s.metaDescription ?? `${s.name} review: ${s.tagline} ${s.bonus}.`);
  if (desc.length > DESC_LIMIT) {
    problems.push([s.slug, desc.length, descCustom ? "hand-written" : "generated", "description too long"]);
  } else if (desc.length < DESC_SOFT_MIN) {
    problems.push([s.slug, desc.length, descCustom ? "hand-written" : "generated", "description very short"]);
  }
}

// A hook shared by several pages gives Google nothing to tell them apart.
const duplicated = [...titleCounts.entries()].filter(([, n]) => n >= 4);

if (!problems.length && !duplicated.length) {
  console.log(
    `All ${sites.length + ripSites.length} titles (<=${TITLE_LIMIT} rendered) and descriptions (${DESC_SOFT_MIN}-${DESC_LIMIT}) look fine.`
  );
  process.exit(0);
}

if (problems.length) {
  console.log(`${problems.length} issue(s):`);
  for (const [slug, len, kind, why] of problems) {
    console.log(`  ${String(len).padStart(4)}  ${why.padEnd(22)} ${kind.padEnd(12)} ${slug}`);
  }
}

if (duplicated.length) {
  console.log(`\n${duplicated.length} title hook(s) shared by 4+ pages:`);
  for (const [hook, n] of duplicated) console.log(`  ${String(n).padStart(3)}x  ${hook}`);
}

// Informational. Never fail a build over a title or a description.
process.exit(0);
