import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import oe from "../public/oe-window.json";
import { FPL_2026, getPlanYear } from "../src/core/plan-years.js";
import { MEDICAID_SOURCE } from "../src/data/medicaid.js";

// The Open Enrollment panel is dated consumer guidance during the ACA OE
// window, so the rendered strings, the machine-readable spine and the accuracy
// register must never drift apart. Pin all three together.
const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
// The page uses &nbsp; and wraps lines mid-phrase; compare on normalized text.
const flat = (s: string): string => s.replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const html = flat(read("public/index.html"));
const accuracyText = read("ACCURACY.md");
const accuracy = flat(accuracyText);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

const rendered = (iso: string): string => {
  const [y, m, d] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
};

/** "November 2026" — the form the rule-status line uses. */
const renderedMonth = (iso: string): string => {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
};

describe("2027 federal open enrollment", () => {
  it("keeps the standalone enrollment guide in sync with the calculator", () => {
    const panel = (page: string) => flat(page).match(/<section id="oe"[^>]*>.*?<\/section>/)?.[0];
    expect(panel(html)).toBeTruthy();
    expect(panel(read("public/open-enrollment.html"))).toEqual(panel(html));
  });

  it("renders the JSON window and January-coverage deadline in the page", () => {
    expect(html).toContain(rendered(oe.window.starts));
    expect(html).toContain(rendered(oe.window.ends));
    expect(html).toContain(rendered(oe.januaryCoverageDeadline));
    expect(html).toContain('id="oe"');
  });

  it("draws the deadline rail from the same three dates as the spine", () => {
    const rail = html.match(/<ol class="rail"[^>]*>(.*?)<\/ol>/)?.[1] ?? "";
    const stops = [...rail.matchAll(/<time datetime="([\d-]+)">([^<]+)<\/time>/g)].map(m => [m[1], m[2]]);
    expect(stops).toEqual([
      [oe.window.starts, rendered(oe.window.starts)],
      [oe.januaryCoverageDeadline, rendered(oe.januaryCoverageDeadline)],
      [oe.window.ends, rendered(oe.window.ends)],
    ]);
  });

  it("marks the first rail stop after the verification date as the next deadline", () => {
    const rail = html.match(/<ol class="rail"[^>]*>(.*?)<\/ol>/)?.[1] ?? "";
    const next = [oe.window.starts, oe.januaryCoverageDeadline, oe.window.ends].find(date => date > oe.asOf);
    const marked = [...rail.matchAll(/<li class="rail-next"><time datetime="([\d-]+)">/g)].map(m => m[1]);
    expect(marked).toEqual([next]);
  });

  it("carries the primary source link and the asOf verification stamp", () => {
    expect(html).toContain(`href="${oe.primarySource}"`);
    expect(html).toContain(`<time datetime="${oe.asOf}">${rendered(oe.asOf)}</time>`);
  });

  it("publishes the same dated ruling, coverage, and state guidance in the page and register", () => {
    for (const value of [oe.datesSummary, oe.ruleStatus, oe.stateNote]) {
      expect(html).toContain(value);
      expect(accuracy).toContain(value);
    }
    expect(html).toContain(`href="${oe.stateSource}"`);
    for (const url of Object.values(oe.stateSources)) {
      expect(html).toContain(`href="${url}"`);
      expect(accuracy).toContain(url);
    }
    expect(oe.datesSummary).toMatch(/pay your first premium/i);
    expect(html).toContain(`State notices checked <time datetime="${oe.stateNoteAsOf}">${rendered(oe.stateNoteAsOf)}</time>`);
    expect(oe.stateNoteNextReview > oe.stateNoteAsOf).toBe(true);
    expect(oe.stateNote).toContain("phone support closed at 1 p.m. MT (noon PT)");
    expect(oe.stateNote).toContain("online enrollment closed at 11:59 p.m. MT (10:59 p.m. PT)");
    expect(oe.stateNote).toContain("federal December 22 date does not apply in Idaho");
    expect(oe.stateNote).toContain("December 10 must repeat those actions by December 31, 2026 for January 1, 2027 coverage");
    expect(oe.stateNote).toContain("not the end of open enrollment");
    expect(read("app/page.tsx")).toContain("href={enrollment.stateSources.illinois}");
    expect(oe.stateNote).toContain("Illinois open enrollment closes January 15, 2027 for coverage beginning February 1, 2027");
    expect(oe.stateNote).toContain("Nevada Health Link has a December 31, 2026 deadline for enrollment or plan changes for January 1, 2027 coverage; Nevada’s open enrollment closes January 31, 2027");
    expect(read("app/page.tsx")).toContain("href={enrollment.stateSources.illinoisEnrollment}");
    expect(read("app/page.tsx")).toContain("href={enrollment.stateSources.nevada}");
    expect(oe.stateNote).toContain("January 15, 2027 as the end of its open enrollment, for coverage that starts February 1");
    expect(oe.stateNote).toContain("federal January 31 date does not apply in Georgia");
    expect(read("app/page.tsx")).toContain("href={enrollment.stateSources.georgia}");
  });

  it("keeps the CMS-notified federal special enrollment guidance in both renderers", () => {
    const { title, summary, source, asOf } = oe.federalSep;
    expect(html).toContain(`Notice checked <time datetime="${asOf}">${rendered(asOf)}</time>`);
    expect(html).toContain(`<strong>${title}.</strong> ${summary} <a href="${source}">`);
    const nextPage = read("app/page.tsx");
    expect(nextPage).toContain("{enrollment.federalSep.title}");
    expect(nextPage).toContain("{enrollment.federalSep.summary}");
    expect(nextPage).toContain("href={enrollment.federalSep.source}");
    expect(nextPage).toContain("<time dateTime={enrollment.federalSep.asOf}>{checkedDate(enrollment.federalSep.asOf)}</time>");
    expect(summary).toContain("December 16, 2026 through January 31, 2027");
    expect(summary).toContain("only to eligible lawfully present noncitizens whom CMS notifies");
    expect(summary).toContain("automatic re-enrollment did not include advance payments of the premium tax credit");
    expect(summary).toContain("did not update their Marketplace application by December 15, 2026");
    expect(summary).toContain("December 16 through December 31, 2026 can start APTC on January 1");
    expect(summary).toContain("after a January update, APTC generally starts February 1");
    expect(summary).toContain("call the Marketplace Call Center at 1-800-318-2596 to request moving their APTC start date back to January 1");
    expect(source).toBe("https://www.cms.gov/files/document/special-enrollment-period-certain-lawfully-present-noncitizens.pdf#page=2");
  });

  it("uses the same public end date and appeal caveat in the estimate API", () => {
    const info = getPlanYear(2027).openEnrollment;
    expect(info.start).toBe(oe.window.starts);
    expect(info.end).toBeNull();
    expect(info.publishedEnd).toBe(oe.window.ends);
    expect(info.januaryFirstDeadline).toBe(oe.januaryCoverageDeadline);
    expect(info.endIsContested).toBe(true);
    expect(info.note).toContain(oe.ruleStatus);
  });

  it("matches the search and social metadata to the dated federal record", () => {
    for (const attr of ['name="description"', 'property="og:description"', 'name="twitter:description"']) {
      expect(html).toContain(`<meta ${attr} content="${oe.description}">`);
    }
    expect(oe.description).toContain("HealthCare.gov");
    expect(oe.description).toContain(rendered(oe.window.ends));
    expect(oe.description).toContain("State deadlines may differ");
    expect(oe.description).toMatch(/appeal could change/i);
    const nextPage = read("app/page.tsx");
    for (const key of ["datesSummary", "ruleStatus", "stateNote", "stateSource"]) {
      expect(nextPage).toContain(`enrollment.${key}`);
    }
  });

  it("keeps the spine self-consistent and scheduled for re-review", () => {
    expect(oe.planYear).toBe(2027);
    expect(oe.window.starts).toBe("2026-11-01");
    expect(oe.window.ends).toBe("2027-01-31");
    expect(oe.januaryCoverageDeadline).toBe("2026-12-22");
    expect(oe.ruleStatus.length).toBeGreaterThan(0);
    expect(oe.stateNote.length).toBeGreaterThan(0);
    expect(oe.nextReview > oe.asOf).toBe(true);
  });

  it("records the vacatur and the argued-but-undecided appeal in the spine", () => {
    expect(oe.ruleStatus).toContain("vacated");
    expect(oe.case.districtDocket).toBe("1:25-cv-02114");
    expect(oe.case.appealDocket).toBe("26-1938");
    for (const date of [oe.case.districtRulingDate, oe.case.argumentDate, oe.case.checkedOn]) {
      expect(oe.ruleStatus).toContain(rendered(date));
    }
    for (const url of Object.values(oe.sources)) expect(accuracy).toContain(url);
  });
});

describe("Rule-status line (subsidy status)", () => {
  it("renders the status line dated to the spine's asOf stamp", () => {
    expect(html).toContain(`Rule status as of ${renderedMonth(oe.subsidyStatus.asOf)}`);
    expect(accuracy).toContain(`Rule status as of ${renderedMonth(oe.subsidyStatus.asOf)}`);
  });

  it("records the lapsed enhanced credits and the 400% cap as the fact", () => {
    expect(oe.subsidyStatus.enhancedCreditsLapsedOn).toBe("2025-12-31");
    expect(oe.subsidyStatus.extensionEnacted).toBe(false);
    expect(oe.subsidyStatus.maxFplPercent).toBe(400);
    expect(oe.subsidyStatus.appliesToPlanYears).toEqual([2026, 2027]);
  });

  it("cites Congress.gov and the IRS revenue procedure as the primary sources", () => {
    for (const url of oe.subsidyStatus.primarySources) {
      expect(url).toMatch(/^https:\/\//);
      expect(accuracy).toContain(url);
    }
    expect(oe.subsidyStatus.primarySources.join(" ")).toMatch(/congress\.gov/);
    expect(oe.subsidyStatus.primarySources.join(" ")).toMatch(/irs\.gov/);
  });

  it("keeps the page's claim and the spine's fact in step", () => {
    expect(html).toMatch(/enhanced credits lapsed 31 December 2025/);
    expect(html).toMatch(/Congress has not enacted an extension/);
    expect(html).toMatch(/400% FPL cap applies to the 2026 and 2027 estimates/);
  });
});

describe("Accuracy register covers the rendered claims", () => {
  it("has a row per claim with a verification date and a primary source", () => {
    const rows = accuracyText.split("\n").filter(line => /^\| \d+ \|/.test(line));
    const records = [
      ["enhanced premium tax credits lapsed on 31 December 2025", oe.subsidyStatus.asOf, "Congress.gov", oe.subsidyStatus.nextReview],
      ["400% of the federal poverty line", oe.subsidyStatus.asOf, "Rev. Proc. 2026-26", oe.subsidyStatus.nextReview],
      [oe.datesSummary, oe.asOf, oe.primarySource, oe.nextReview],
      [oe.ruleStatus, oe.case.checkedOn, oe.sources.courtOrder, oe.case.nextReview],
      [oe.stateNote, oe.stateNoteAsOf, oe.stateSource, oe.stateNoteNextReview],
      ["extensionEnacted", oe.subsidyStatus.asOf, oe.subsidyStatus.primarySources[0], oe.subsidyStatus.nextReview],
      ["General range of 100% through 400%", FPL_2026.provenance.checked, "https://www.govinfo.gov/", "2027-01-20"],
      [oe.description, oe.asOf, oe.primarySource, oe.nextReview],
      [oe.federalSep.summary, oe.federalSep.asOf, oe.federalSep.source, oe.federalSep.nextReview],
      ["Medicaid and CHIP ranges", MEDICAID_SOURCE.checked, MEDICAID_SOURCE.adults, "2027-01-20"],
    ];
    for (const [claim, date, source, review] of records) {
      const matches = rows.filter(row => row.includes(claim));
      expect(matches).toHaveLength(1);
      const columns = matches[0]!.split("|").map(cell => cell.trim());
      expect(columns[4]).toBe(date);
      expect(columns[5]).toContain(source);
      expect(columns[6]).toContain(review);
    }
  });

  it("mentions the machine-readable spine so the two stay linked", () => {
    expect(accuracy).toContain("oe-window.json");
  });

  it("contains the resolved court wording across the public surfaces", () => {
    expect(accuracy).not.toContain("[[COPY: oe-window-litigation]]");
    const courtRow = accuracyText.split("\n").find(line => line.startsWith("| 4 |"));
    expect(courtRow).toContain(oe.ruleStatus);
    expect(`${html} ${oe.ruleStatus} ${courtRow}`).not.toMatch(/\b(?:paus(?:e|es|ed|ing)|stay(?:s|ed|ing)?|enjoin(?:s|ed|ing)?|injunction)\b/i);
    expect(accuracy).toContain(oe.asOf);
    expect(accuracy).toContain(oe.case.appealDocket);
  });
});
