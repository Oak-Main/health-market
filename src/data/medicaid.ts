/**
 * Medicaid and CHIP income limits, used to spot people who may have other
 * coverage that rules out the premium tax credit.
 *
 * Limits are the published MAGI percentages of the poverty guideline, before
 * the five-point disregard in 42 CFR 435.603(d)(4). Only states whose premiums
 * this site quotes are listed. This is a screen, never a determination: state
 * agencies use current monthly income and their own household rules.
 *
 * Sources, read 2026-12-24:
 *   Adults   MACPAC MACStats (February 2026) Exhibit 36, levels as of July 2025
 *   Children MACPAC MACStats (February 2026) Exhibit 35, levels as of July 2025
 *            (highest of Medicaid, CHIP-funded Medicaid and separate CHIP)
 *   Expansion status: KFF tracker, November 2026. South Dakota voters rejected
 *            the November 2026 amendment that could have ended its expansion.
 */
import type { PovertyGuidelines } from "../core/types";
import { FPL_2026 } from "../core/plan-years";

/** Medicaid uses the guideline in force when a person applies, not the plan year's. */
export const MEDICAID_GUIDELINES: PovertyGuidelines = FPL_2026;

export const MEDICAID_SOURCE = {
  levelsAsOf: "2025-07",
  checked: "2026-12-24",
  adults:
    "https://www.macpac.gov/wp-content/uploads/2026/01/EXHIBIT-36.-Medicaid-Income-Eligibility-Levels-as-a-Percentage-of-the-Federal-Poverty-Level-for-Non-Aged-Non-Disabled-Non-Pregnant-Adults-by-State-2025.pdf",
  children:
    "https://www.macpac.gov/wp-content/uploads/2026/01/EXHIBIT-35.-Medicaid-and-CHIP-Income-Eligibility-Levels-as-a-Percentage-of-the-Federal-Poverty-Level-for-Children-and-Pregnant-Women-by-State-2025.pdf",
} as const;

const DISREGARD_POINTS = 5;

export interface MedicaidLimits {
  readonly name: string;
  /** Any adult 19-64, as an effective % of the guideline. Null: no such pathway. */
  readonly adult: number | null;
  /** Children under 19 through Medicaid or CHIP, effective %. */
  readonly child: number;
}

const expansion = (name: string, child: number): MedicaidLimits => ({
  name, adult: 133 + DISREGARD_POINTS, child: child + DISREGARD_POINTS,
});
const noExpansion = (name: string, child: number): MedicaidLimits => ({
  name, adult: null, child: child + DISREGARD_POINTS,
});

const LIMITS: Readonly<Record<string, MedicaidLimits>> = {
  AK: expansion("Alaska", 203),
  AL: noExpansion("Alabama", 312),
  AR: expansion("Arkansas", 211),
  AZ: expansion("Arizona", 225),
  DE: expansion("Delaware", 212),
  FL: noExpansion("Florida", 210),
  HI: expansion("Hawaii", 308),
  IA: expansion("Iowa", 302),
  IN: expansion("Indiana", 250),
  KS: noExpansion("Kansas", 250),
  LA: expansion("Louisiana", 250),
  MI: expansion("Michigan", 212),
  MO: expansion("Missouri", 300),
  MS: noExpansion("Mississippi", 209),
  MT: expansion("Montana", 261),
  NC: expansion("North Carolina", 211),
  ND: expansion("North Dakota", 200),
  NE: expansion("Nebraska", 213),
  NH: expansion("New Hampshire", 318),
  OH: expansion("Ohio", 206),
  OK: expansion("Oklahoma", 205),
  // Quoted for plan year 2026 only. The Basic Health Program covers adults
  // above 133% and up to 200%, and also rules out the credit.
  OR: { name: "Oregon", adult: 200, child: 300 + DISREGARD_POINTS },
  SC: noExpansion("South Carolina", 208),
  SD: expansion("South Dakota", 204),
  TN: noExpansion("Tennessee", 250),
  TX: noExpansion("Texas", 201),
  UT: expansion("Utah", 200),
  // Wisconsin covers adults to 95% (100% after the disregard) without expansion.
  WI: { name: "Wisconsin", adult: 95 + DISREGARD_POINTS, child: 301 + DISREGARD_POINTS },
  WV: expansion("West Virginia", 300),
  WY: noExpansion("Wyoming", 200),
};

export function medicaidLimits(stateCode: string): MedicaidLimits | null {
  return LIMITS[stateCode] ?? null;
}
