import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compute2027MagiBuffer } from "../components/magi-buffer-gauge";

const indexHtml = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

describe("2027 MAGI Cliff Buffer Gauge 3-zone logic", () => {
  it("classifies $82,000 (2p contiguous) as safe with $4,560 buffer and $0 rescue", () => {
    expect(compute2027MagiBuffer(2, "contiguous", 82000)).toEqual({
      householdSize: 2,
      stateGroup: "contiguous",
      magi: 82000,
      fpl400Threshold: 86560,
      bufferDollars: 4560,
      zone: "safe",
      rescueDollarsNeeded: 0,
    });
  });

  it("classifies $85,500 (2p contiguous) as caution with $1,060 buffer", () => {
    expect(compute2027MagiBuffer(2, "contiguous", 85500)).toEqual({
      householdSize: 2,
      stateGroup: "contiguous",
      magi: 85500,
      fpl400Threshold: 86560,
      bufferDollars: 1060,
      zone: "caution",
      rescueDollarsNeeded: 0,
    });
  });

  it("classifies $86,561 (2p contiguous) as breach with $1 rescue needed", () => {
    expect(compute2027MagiBuffer(2, "contiguous", 86561)).toEqual({
      householdSize: 2,
      stateGroup: "contiguous",
      magi: 86561,
      fpl400Threshold: 86560,
      bufferDollars: -1,
      zone: "breach",
      rescueDollarsNeeded: 1,
    });
  });

  it("matches HHS FR Doc. 2026-00755 thresholds across 48 states, Alaska, and Hawaii", () => {
    expect(compute2027MagiBuffer(1, "contiguous", 60000).fpl400Threshold).toBe(63840);
    expect(compute2027MagiBuffer(4, "contiguous", 120000).fpl400Threshold).toBe(132000);
    expect(compute2027MagiBuffer(1, "alaska", 75000).fpl400Threshold).toBe(79800);
    expect(compute2027MagiBuffer(1, "hawaii", 70000).fpl400Threshold).toBe(73440);
  });
});

describe("WebMCP safety and blacklist enforcement on homepage", () => {
  it("declares calculate_2027_aca_400_fpl_dropoff without toolautosubmit", () => {
    expect(indexHtml).toContain('toolname="calculate_2027_aca_400_fpl_dropoff"');
    expect(indexHtml).not.toMatch(/toolautosubmit/i);
  });

  it("contains zero stale November 2026 blacklisted phrases", () => {
    expect(indexHtml).not.toContain("Rule status as of November 2026");
    expect(indexHtml).not.toContain("Checked November 28, 2026");
  });
});
