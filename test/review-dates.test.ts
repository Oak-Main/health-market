import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript script without type declarations
import { reviewProblems } from "../scripts/check-review-dates.mjs";

const row = (review: string) => `| 1 | A claim | value | 2026-12-24 | source | ${review} | Owner |`;

describe("review date alert", () => {
  it("reports a row the day after its review date, not on it", () => {
    expect(reviewProblems(row("2026-12-31 or earlier"), "2026-12-31")).toEqual([]);
    expect(reviewProblems(row("2026-12-31 or earlier"), "2027-01-01")).toEqual([
      expect.stringContaining("review was due 2026-12-31"),
    ]);
  });

  it("reports rows with no single review date, and an unreadable register", () => {
    expect(reviewProblems(row("on a court order"), "2026-12-24")).toHaveLength(1);
    expect(reviewProblems(row("2026-12-31 or 2027-01-31"), "2026-12-24")).toHaveLength(1);
    expect(reviewProblems("no table", "2026-12-24")).toHaveLength(1);
  });

  it("finds one readable review date after the verified date in every real row", () => {
    const register = readFileSync(new URL("../ACCURACY.md", import.meta.url), "utf8");
    for (const line of register.split("\n").filter((l) => /^\| \d+ \|/.test(l))) {
      const cells = line.split("|").map((c) => c.trim());
      expect(reviewProblems(line, cells[4]!)).toEqual([]);
    }
  });
});
