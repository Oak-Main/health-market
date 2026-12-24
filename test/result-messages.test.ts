import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { estimate, validate } from "../src/api/handler.js";
import { MemoryShardLoader, StaticBenchmarkProvider } from "../src/data/shard.js";
import { syntheticShard } from "../src/fixtures/synthetic-shard.js";

// public/app.js runs in the browser without a build step. Evaluate it against a
// minimal document so the published message code itself is what gets tested.
const source = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const element = { addEventListener() {} };
const { renderResult, renderUnavailable } = new Function(
  "document",
  `${source}\nreturn { renderResult, renderUnavailable };`,
)({ getElementById: () => element }) as Record<string, (data: unknown, size: number) => string>;

const provider = (stateCode = "TX") => {
  const shard = syntheticShard(2026);
  const counties = { ...shard.counties, "48201": { ...shard.counties["48201"]!, stateCode } };
  return new StaticBenchmarkProvider(new MemoryShardLoader().add("770", { ...shard, counties }));
};

async function message(ages: number[], income: number, stateCode?: string, householdSize = ages.length) {
  const data = await estimate(
    validate({ planYear: 2026, zip: "77002", householdSize, income, ages }), provider(stateCode));
  const html = data.ok ? renderResult!(data, householdSize) : renderUnavailable!(data.unavailable, householdSize);
  expect(html).not.toMatch(/buys you nothing|no benefit|>\$0\.00 a year|undefined|NaN/);
  return html.replace(/\s+/g, " ");
}

describe("result messages", () => {
  it("shows headroom below a real cliff", async () => {
    const html = await message([60, 58], 80_000);
    expect(html).toContain("of headroom.");
    expect(html).toContain("Your share of income");
    expect(html).toContain("MAGI cliff buffer");
  });

  it("shows the yearly loss above a real cliff", async () => {
    const html = await message([60, 58], 90_000);
    expect(html).toContain("That is what you are currently giving up.");
    expect(html).not.toContain("Your share of income");
  });

  it("shows the current credit and how income moves it when there is no cliff", async () => {
    const html = await message([26], 30_000);
    expect(html).toContain("a month, with no sudden cutoff.");
    expect(html).toContain("a lower income means a larger credit");
    expect(html).not.toContain("MAGI cliff buffer");
  });

  it("does not claim a loss above the limit when the credit had already faded out", async () => {
    const html = await message([26], 70_000);
    expect(html).toContain("No credit at this income.");
    expect(html).toContain("crossing that limit did not cost you anything");
    expect(html).not.toContain("giving up");
    expect(html).not.toContain("Your share of income");
  });
});

describe("other coverage messages", () => {
  it("leads with Medicaid and shows no credit", async () => {
    const html = await message([40], 20_000, "AZ");
    expect(html).toContain("You may qualify for Medicaid instead");
    expect(html).toContain("In Arizona");
    expect(html).toContain('data-answer="medicaidDenied"');
    expect(html).not.toContain("Estimated credit");
  });

  it("asks about Medicare before the estimate for everyone else", async () => {
    const html = await message([68, 63], 60_000);
    expect(html).toContain("Can the 68-year-old get Medicare?");
    expect(html).toContain("The estimate below covers the 63-year-old.");
    expect(html.indexOf("Medicare?")).toBeLessThan(html.indexOf("Estimated credit"));
  });

  it("names only the children when the adults are above the Medicaid range", async () => {
    const html = await message([40, 38, 8], 50_000);
    expect(html).toContain("Check CHIP or Medicaid for the 8-year-old");
    expect(html).toContain("covers the people aged 40 and 38");
  });
});
