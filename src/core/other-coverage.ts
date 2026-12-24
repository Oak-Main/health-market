/**
 * Screen for coverage that rules out the premium tax credit.
 *
 * IRC §36B(c)(2)(B) limits the credit to months in which a person is not
 * eligible for Medicaid, CHIP, Medicare Part A or similar coverage. People who
 * may have one of those are left out of the estimate until the visitor says
 * otherwise, because a credit paid in error has to be repaid in full.
 */
import { MEDICAID_GUIDELINES, MEDICAID_SOURCE, medicaidLimits } from "../data/medicaid";
import type { Cents, FplRegion } from "./types";

const MEDICARE_AGE = 65;
const CHILD_AGE_LIMIT = 19;

export interface OtherCoverageAnswers {
  /** The state or Marketplace found these people ineligible for Medicaid and CHIP. */
  readonly medicaidDenied: boolean;
  /** People 65+ can't get Medicare, or would have to pay for Part A and haven't enrolled. */
  readonly noFreeMedicare: boolean;
}

export interface OtherCoverage {
  readonly stateCode: string;
  readonly stateName: string;
  /** Income as a percent of the current guideline, floored for display. */
  readonly currentFplPercent: number;
  /** Ages that may be covered by each program, whether or not they were priced. */
  readonly medicaidAges: readonly number[];
  readonly childAges: readonly number[];
  readonly medicareAges: readonly number[];
  /** Highest annual income in each program's range for this household, in cents. */
  readonly adultMedicaidIncome: Cents | null;
  readonly childMedicaidIncome: Cents;
  readonly answers: OtherCoverageAnswers;
  readonly pricedAges: readonly number[];
  readonly source: typeof MEDICAID_SOURCE;
}

export function screenOtherCoverage(input: {
  readonly stateCode: string;
  readonly region: FplRegion;
  readonly householdSize: number;
  readonly annualIncome: Cents;
  readonly ages: readonly number[];
  readonly answers: OtherCoverageAnswers;
}): OtherCoverage | null {
  const limits = medicaidLimits(input.stateCode);
  if (!limits) return null;

  const guideline = MEDICAID_GUIDELINES.base[input.region] +
    MEDICAID_GUIDELINES.increment[input.region] * (input.householdSize - 1);
  const incomeAt = (percent: number): Cents => Math.floor((guideline * percent) / 100);
  const adultMedicaidIncome = limits.adult === null ? null : incomeAt(limits.adult);
  const childMedicaidIncome = incomeAt(limits.child);

  const isChild = (age: number) => age < CHILD_AGE_LIMIT;
  const isMedicareAge = (age: number) => age >= MEDICARE_AGE;
  const adultInRange = adultMedicaidIncome !== null && input.annualIncome <= adultMedicaidIncome;
  const childInRange = input.annualIncome <= childMedicaidIncome;

  const inMedicaid = (age: number) => !isChild(age) && !isMedicareAge(age) && adultInRange;
  const inChildCoverage = (age: number) => isChild(age) && childInRange;

  return {
    stateCode: input.stateCode,
    stateName: limits.name,
    currentFplPercent: Math.floor((input.annualIncome * 100) / guideline),
    medicaidAges: input.ages.filter(inMedicaid),
    childAges: input.ages.filter(inChildCoverage),
    medicareAges: input.ages.filter(isMedicareAge),
    adultMedicaidIncome,
    childMedicaidIncome,
    answers: input.answers,
    pricedAges: input.ages.filter((age) =>
      isMedicareAge(age)
        ? input.answers.noFreeMedicare
        : input.answers.medicaidDenied || !(inMedicaid(age) || inChildCoverage(age))),
    source: MEDICAID_SOURCE,
  };
}
