import { describe, expect, it } from "vitest";

import { estimate, validate } from "../src/api/handler.js";
import { screenOtherCoverage } from "../src/core/other-coverage.js";
import { usesFederalData, STATE_MARKETPLACES } from "../src/data/exchanges.js";
import { medicaidLimits } from "../src/data/medicaid.js";
import { MemoryShardLoader, StaticBenchmarkProvider } from "../src/data/shard.js";
import { syntheticShard } from "../src/fixtures/synthetic-shard.js";

const none = { medicaidDenied: false, noFreeMedicare: false };
const screen = (over: Partial<Parameters<typeof screenOtherCoverage>[0]>) =>
  screenOtherCoverage({
    stateCode: "AZ", region: "contiguous", householdSize: 1,
    annualIncome: 2_000_000, ages: [40], answers: none, ...over,
  })!;

describe("other coverage screen", () => {
  it("has limits for every state whose premiums are quoted, in either year", () => {
    for (const { state } of STATE_MARKETPLACES) {
      const quoted = usesFederalData(state, 2026) || usesFederalData(state, 2027);
      expect(medicaidLimits(state) !== null, state).toBe(quoted);
    }
  });

  it("uses 138% of the current guideline in expansion states, including the endpoint", () => {
    expect(screen({}).adultMedicaidIncome).toBe(2_202_480); // $15,960 x 138%
    expect(screen({ annualIncome: 2_202_480 }).pricedAges).toEqual([]);
    expect(screen({ annualIncome: 2_202_481 }).pricedAges).toEqual([40]);
  });

  it("does not screen adults out in states without expansion, and stops at 100% in Wisconsin", () => {
    expect(screen({ stateCode: "TX" })).toMatchObject({ medicaidAges: [], pricedAges: [40], adultMedicaidIncome: null });
    expect(screen({ stateCode: "WI", annualIncome: 1_596_000 }).medicaidAges).toEqual([40]);
    expect(screen({ stateCode: "WI", annualIncome: 1_596_001 }).medicaidAges).toEqual([]);
  });

  it("uses the regional guideline in Alaska and Hawaii", () => {
    expect(screen({ stateCode: "AK", region: "alaska" }).adultMedicaidIncome).toBe(2_753_100);
    expect(screen({ stateCode: "HI", region: "hawaii" }).adultMedicaidIncome).toBe(2_533_680);
  });

  it("checks children against the higher Medicaid and CHIP limit, separately from adults", () => {
    const family = { householdSize: 4, annualIncome: 6_000_000, ages: [40, 38, 18, 19] };
    expect(screen(family)).toMatchObject({ medicaidAges: [], childAges: [18], pricedAges: [40, 38, 19] });
  });

  it("asks about Medicare from 65 and never applies the adult Medicaid range there", () => {
    expect(screen({ ages: [64, 65], householdSize: 2, annualIncome: 6_000_000 }))
      .toMatchObject({ medicareAges: [65], pricedAges: [64] });
    expect(screen({ ages: [68] }).medicaidAges).toEqual([]);
  });

  it("keeps the two answers independent", () => {
    const pair = { ages: [40, 68], householdSize: 2 };
    expect(screen({ ...pair, answers: { ...none, medicaidDenied: true } }).pricedAges).toEqual([40]);
    expect(screen({ ...pair, answers: { ...none, noFreeMedicare: true } }).pricedAges).toEqual([68]);
    expect(screen({ ...pair, answers: { medicaidDenied: true, noFreeMedicare: true } }).pricedAges).toEqual([40, 68]);
  });
});

describe("other coverage in the estimate", () => {
  const provider = (stateCode = "TX") => {
    const shard = syntheticShard(2026);
    const counties = { ...shard.counties, "48201": { ...shard.counties["48201"]!, stateCode } };
    return new StaticBenchmarkProvider(new MemoryShardLoader().add("770", { ...shard, counties }));
  };
  const run = (input: object, stateCode?: string) =>
    estimate(validate({ planYear: 2026, zip: "77002", householdSize: 1, income: 20_000, ages: [40], ...input }), provider(stateCode));
  const result = (r: Awaited<ReturnType<typeof run>>) => r.result as any;

  it("shows no credit when everyone may have Medicaid, until the visitor says it was denied", async () => {
    const screened = await run({}, "AZ");
    expect(screened.ok).toBe(false);
    expect(screened.unavailable).toMatchObject({ reason: "other-coverage", otherCoverage: { stateName: "Arizona", medicaidAges: [40] } });
    expect(screened.result).toBeUndefined();
    const included = await run({ medicaidDenied: true }, "AZ");
    expect(result(included).ptc.monthlyPtc).toBeGreaterThan(0);
  });

  it("still shows the credit at the same income in Texas", async () => {
    expect(result(await run({})).ptc.monthlyPtc).toBeGreaterThan(0);
  });

  it("prices only the person under 65 but keeps the household size and income", async () => {
    const both = { householdSize: 2, income: 60_000 };
    const couple = result(await run({ ...both, ages: [68, 63] }));
    const alone = result(await run({ ...both, ages: [63] }));
    expect(couple.benchmark).toEqual(alone.benchmark);
    expect(couple.ptc).toEqual(alone.ptc);
    expect(couple.otherCoverage.medicareAges).toEqual([68]);
    const included = result(await run({ ...both, ages: [68, 63], noFreeMedicare: true }));
    expect(included.benchmark.monthlySlcsp).toBeGreaterThan(couple.benchmark.monthlySlcsp);
  });

  it("accepts only a real true for the visitor's answers", () => {
    expect(validate({ planYear: 2026, zip: "77002", householdSize: 1, income: 1, ages: [40], medicaidDenied: "false" }).medicaidDenied).toBe(false);
  });
});
