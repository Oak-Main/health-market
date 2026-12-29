# Accuracy register — subsidydropoff.com

This register covers the public enrollment dates, litigation status and federal subsidy income rules. Every rendered claim in that scope needs a row with a verification date, primary source and next review. Publish values only after verifying them.

Machine-readable mirror of the Open Enrollment row: `public/oe-window.json`
(pinned together with this file and the rendered page by
`test/oe-window.test.ts`). The rule-status line has its own mirror block,
`subsidyStatus`, in the same file. In the estimate API, `provenance.openEnrollment.publishedEnd` reports the closing date currently published by HealthCare.gov. While an appeal is pending, `provenance.openEnrollment.end` stays null and `provenance.openEnrollment.endIsContested` is true.

| # | Claim (as rendered) | Value | Verified on | Primary source | Next review | Owner |
|---|---|---|---|---|---|---|
| 1 | "The enhanced premium tax credits lapsed on 31 December 2025" (homepage lede) | Expiration of ARPA/IRA enhancements at 2025-12-31; no extension enacted as of verification date | 2026-12-24 | Congress.gov bill status — H.R. 1834 (House-passed 3-year extension) and H.R. 5145 — plus IRS Rev. Proc. 2026-26 §3.01 | 2027-01-08 or earlier action in Congress | Owner (kevynsgrin-a11y) |
| 2 | "Earning one dollar over 400% of the federal poverty line … removes all of it" (the subsidy cliff) | 400% FPL cap on PTC eligibility restored for 2026+ plan years once enhancements lapsed | 2026-12-24 | IRC §36B(c)(1)(E); IRS Rev. Proc. 2026-26 §3.01 — the 2027 table's final bracket is "at least 300% but not more than 400%", i.e. the pre-ARPA schedule | 2027-01-08 or earlier action in Congress | Owner |
| 3 | Federal enrollment and coverage dates | The HealthCare.gov deadline for January 1, 2027 coverage was December 22, 2026. You can still enroll by January 31, 2027 for February 1 coverage. Pay your first premium on time for coverage to begin. | 2026-12-23 | https://www.healthcare.gov/quick-guide/dates-and-deadlines/ · https://content.govdelivery.com/accounts/USCMSHIM/bulletins/4367295 | 2026-12-28 or earlier new guidance | Owner |
| 4 | Court ruling and appeal | On June 12, 2026, the U.S. District Court for Maryland vacated the provision that would have shortened open enrollment. The Fourth Circuit heard the government’s appeal on October 30, 2026. Its public opinions list showed no decision in the case when checked on December 24, 2026. A later ruling could change the dates. | 2026-12-24 | https://litigationtracker.law.georgetown.edu/wp-content/uploads/2025/07/City-of-Columbus_2026.06.12_ORDER.pdf · https://www.ca4.uscourts.gov/oral-argument/oral-argument-audio-files · https://www.ca4.uscourts.gov/opinions/recent-opinions | 2026-12-31, or on a court order or CMS update | Owner |
| 5 | State enrollment websites | If your state runs its own enrollment website, its deadlines may differ. California lists December 31, 2026 for January 1, 2027 coverage and January 31, 2027 as its enrollment close. Your Health Idaho’s extended open enrollment ended December 18, 2026: phone support closed at 1 p.m. MT (noon PT) and online enrollment closed at 11:59 p.m. MT (10:59 p.m. PT). The federal December 22 date does not apply in Idaho. Get Covered Illinois says customers who created accounts or updated their account or application on December 10 must repeat those actions by December 31, 2026 for January 1, 2027 coverage. In Illinois, December 31, 2026 is the deadline for January 1, 2027 coverage, not the end of open enrollment. Illinois open enrollment closes January 15, 2027 for coverage beginning February 1, 2027. Nevada Health Link has a December 31, 2026 deadline for enrollment or plan changes for January 1, 2027 coverage; Nevada’s open enrollment closes January 31, 2027. Georgia Access lists December 22, 2026 for January 1, 2027 coverage and January 15, 2027 as the end of its open enrollment, for coverage that starts February 1. The federal January 31 date does not apply in Georgia. | 2026-12-29 | https://www.healthcare.gov/marketplace-in-your-state/ · https://www.coveredca.com/enrollment/open-enrollment · https://yourhealthidaho.org/shop-compare-enroll/ · https://getcovered.illinois.gov/latest-news/release-121520261.html · https://getcovered.illinois.gov/get-started/open-enrollment.html · https://www.gov.nv.gov/press-releases/nevada-health-link-back-online--deadline-for-open-enrollment-period-extended/ · https://georgiaaccess.gov/ | 2026-12-31 or earlier new guidance | Owner |
| 6 | Rule-status line: "Rule status as of December 2026: the enhanced credits lapsed 31 December 2025 and Congress has not enacted an extension, so the 400% FPL cap applies to the 2026 and 2027 estimates below." | Lapsed 2025-12-31; `extensionEnacted: false`; 400% cap applies to plan years 2026 and 2027 | 2026-12-24 | https://www.congress.gov/bill/119th-congress/house-bill/1834/all-actions · https://www.congress.gov/bill/119th-congress/house-bill/5145/all-actions · https://www.irs.gov/pub/irs-drop/rp-26-26.pdf | 2027-01-08 or earlier action in Congress | Owner |
| 7 | Federal income test for 2027 coverage, including Alaska and Hawaii | General range of 100% through 400% of the 2026 HHS guideline for the tax household. One person: contiguous/DC $15,960–$63,840, Alaska $19,950–$79,800, Hawaii $18,360–$73,440. The upper endpoint is included. | 2026-12-24 | https://www.govinfo.gov/content/pkg/FR-2026-01-15/pdf/2026-00755.pdf · https://www.irs.gov/pub/irs-drop/rp-26-26.pdf · https://www.irs.gov/affordable-care-act/individuals-and-families/questions-and-answers-on-the-premium-tax-credit | 2027-01-20 (new HHS guidelines usually appear in January) | Owner |
| 8 | Search and social descriptions | HealthCare.gov lists January 31, 2027 as the last day to enroll in 2027 coverage, starting February 1. The pending appeal could change dates. State deadlines may differ. | 2026-12-23 | https://www.healthcare.gov/quick-guide/dates-and-deadlines/ · https://www.healthcare.gov/marketplace-in-your-state/ | 2026-12-28 or earlier new guidance | Owner |
| 9 | Regional guideline increments used for plan year 2026 | The 2025 HHS notice adds $6,880 in Alaska and $6,330 in Hawaii per additional household member. | 2026-12-24 | https://www.govinfo.gov/content/pkg/FR-2025-01-17/html/2025-01377.htm | 2027-01-20 (new HHS guidelines usually appear in January) | Owner |
| 10 | Special enrollment for certain CMS-notified consumers | The federal Marketplace offers this special enrollment period from December 16, 2026 through January 31, 2027 only to eligible lawfully present noncitizens whom CMS notifies. The notice is for people whose automatic re-enrollment did not include advance payments of the premium tax credit (APTC) under the new 2027 rules and who did not update their Marketplace application by December 15, 2026. When the Marketplace confirms APTC eligibility, an application update from December 16 through December 31, 2026 can start APTC on January 1, 2027. If the Marketplace confirms APTC eligibility after a January update, APTC generally starts February 1. Those consumers can call the Marketplace Call Center at 1-800-318-2596 to request moving their APTC start date back to January 1. This separate window is described in the November 25 CMS notice; it listed no revision when we checked it. Confirm eligibility with the Marketplace. | 2026-12-24 | https://www.cms.gov/files/document/special-enrollment-period-certain-lawfully-present-noncitizens.pdf#page=2 | 2026-12-31 or earlier new guidance | Owner |
| 11 | Medicaid and CHIP ranges in the calculator (`src/data/medicaid.ts`) | Adult and child income limits for the states whose premiums we quote, plus the five-point disregard, applied to the 2026 HHS guidelines. Levels as of July 2025; expansion status as of November 2026. | 2026-12-24 | https://www.macpac.gov/wp-content/uploads/2026/01/EXHIBIT-36.-Medicaid-Income-Eligibility-Levels-as-a-Percentage-of-the-Federal-Poverty-Level-for-Non-Aged-Non-Disabled-Non-Pregnant-Adults-by-State-2025.pdf · https://www.macpac.gov/wp-content/uploads/2026/01/EXHIBIT-35.-Medicaid-and-CHIP-Income-Eligibility-Levels-as-a-Percentage-of-the-Federal-Poverty-Level-for-Children-and-Pregnant-Women-by-State-2025.pdf · https://www.kff.org/affordable-care-act/state-indicator/state-activity-around-expanding-medicaid-under-the-affordable-care-act/ | 2027-01-20 (2027 HHS guidelines; new MACPAC levels in February) | Owner |
| 12 | Medicaid, CHIP and Medicare rule out the credit (calculator notices) | A person who can get Medicaid, CHIP or premium-free Medicare Part A generally cannot get the premium tax credit. Someone who would have to pay for Part A can choose Marketplace coverage. Not meeting a Medicaid work requirement does not make a person eligible for the credit. | 2026-12-24 | https://www.irs.gov/affordable-care-act/individuals-and-families/questions-and-answers-on-the-premium-tax-credit · https://www.healthcare.gov/medicare/changing-from-marketplace-to-medicare/ · https://www.healthreformbeyondthebasics.org/wp-content/uploads/2024/08/20260421_Medicaid-Changes-Coming-Soon_FINAL.pdf | 2027-03-31 | Owner |

The November 25 CMS notice identifies lawful permanent residents, Cuban-Haitian entrants and Compact of Free Association migrants as the immigration categories that can still qualify for APTC for 2027 (page 1). Page 2 limits this special enrollment period to the notified consumers described in row 10.

## Enrollment and calculator verification, November 5, 2026

The signed order in City of Columbus v. Kennedy, D. Md. No. 1:25-cv-02114, ECF 74 ¶3(e), vacated the shortened enrollment provision. The Fourth Circuit records argument in No. 26-1938 on October 30. Its public recent-opinions list was checked November 5. The latest entries displayed were dated November 4. CMS's October 30 PY2027 fact sheet and HealthCare.gov publish the federal dates. State exchanges that operate their own websites publish their respective deadlines. Oregon moved to its own platform for 2027. Arkansas and Oklahoma use the federal enrollment platform. CMS classifies the platforms at https://www.cms.gov/marketplace/in-person-assisters/training-webinars/training/marketplaces-map. HealthCare.gov directs Oregon residents to https://explorehealthor.gov/ for 2027 in its Oregon transition notice at https://www.healthcare.gov/marketplace-in-your-state/.

The federal income test is one part of eligibility. IRS Form 8962 Worksheet 2 compares income with four times the guideline before discarding fractional percentage points. An income check can show the household's range and contribution without a local premium. A dollar estimate based on a user-entered Marketplace benchmark is labeled separately. The selected plan's qualifying premium and other eligibility rules can limit the actual credit. The automatic ZIP-based calculator requires a verified local benchmark for the requested year. Sources: https://www.irs.gov/instructions/i8962 and https://www.cms.gov/marketplace/resources/data/public-use-files.

On November 5, the 2027 IRS schedule (Rev. Proc. 2026-26) and the 2026 HHS notice were independently reread. The plan year 2026 income check was also rechecked against the 2025 HHS notice. Alaska adds $6,880 and Hawaii adds $6,330 per additional person. Source: https://www.govinfo.gov/content/pkg/FR-2025-01-17/html/2025-01377.htm.

## Verification trail (2026-11-04 pass)

- **HealthCare.gov dates-and-deadlines** — read directly on 2026-11-04 (the page
  no longer blocks automated fetch): "November 1: Open Enrollment starts";
  "December 15: Last day to enroll in or change plans for coverage to start
  January 1"; "January 15: Open Enrollment ends". Page banner: "Enroll for
  2027 now … Enroll by December 15 for coverage that starts January 1."
- **CMS, Plan Year 2027 Marketplace Plans and Prices Fact Sheet** (published
  2026-10-30): "The Open Enrollment Period to choose HealthCare.gov coverage
  for 2027 begins on November 1, 2026, and runs through January 15, 2027."
- **IRS Rev. Proc. 2026-26** (2026-07-21), §§3.01–3.02, read from the primary
  PDF: the 2027 applicable percentage table runs 2.15% → 10.22% with the final
  bracket "at least 300% but not more than 400%"; required contribution
  percentage 10.22%. A published table with no bracket above 400% is the
  administrative signal that the enhanced schedule is gone for 2027.
- **91 FR 1797–1798** (FR Doc. 2026-00755, 2026-01-15): the 2026 HHS poverty
  guidelines, transcribed for all three regions — contiguous $15,960 base and
  +$5,680 per additional person, Alaska $19,950 / +$7,100, Hawaii $18,360 /
  +$6,530.
- **Congress.gov**: H.R. 1834 passed the House 230-196 on 2026-01-08 and sits
  on the Senate calendar with no floor action since 2026-02-10; H.R. 5145
  remains "Introduced", its only action being referral to the House Committee
  on Ways and Means. No extension has become law.
- **Litigation**: the District of Maryland vacated the shortened-window changes to 45 CFR 155.410(e) and (f) on
  2026-06-12 (City of Columbus v. Kennedy, No. 1:25-cv-02114); the
  government's appeal was argued 2026-10-30 (4th Cir. No. 26-1938). The
  follow-up check on 2026-11-05 found no decision on the court’s public opinions list.

### What did not change on this pass

The enhanced credits remain lapsed and Congress has enacted no extension, so
the rule-status line's underlying fact did not move — only its date did. The
2027 applicable percentage table is unchanged. The open enrollment window
dates are unchanged. What changed is the *confidence* in the parameters
behind those claims: the 2027 table and the 2026 poverty guidelines are now
primary-verified instead of secondary-corroborated and derived, and Alaska and
Hawaii are no longer refused at runtime.

## Recheck procedure

1. Re-open the primary source for each row and compare the rendered value.
2. Update the Value / Verified-on cells, `public/oe-window.json` (`asOf`,
   `nextReview`, values, `subsidyStatus`), and the rendered strings in
   `public/index.html` together — `npm test` fails if they drift apart.
3. If a source cannot be reached, remove the date from the page rather than
   leaving a stale one; note the incident here.
4. Recheck the Fourth Circuit and CMS immediately if an opinion, stay, or new Marketplace guidance appears. Record the date, affected provision, and published enrollment window together.

## 2027 automatic ZIP premiums — November 5, 2026 Pacific

The PY2027 release matches 21 synthetic household SLCSP responses from the official Marketplace API by plan ID and monthly EHB premium, including Anchorage, Honolulu, Miami, Michigan, and both counties of 75034. The income-only endpoint needs no local premium. A separate user-entered premium remains labeled in the response. The source register, coverage denominators and release instructions are in DEPLOY.md.

## December 15, 2026 enrollment update

HealthCare.gov posted a new banner extending the January coverage deadline to December 22 and the overall window to January 31, even though the generic timeline still has the earlier dates. Reuters and Politico separately reported the extension; recheck tomorrow for synchronized guidance. The November 25 CMS notice remains a distinct notified-consumer APTC mechanism. The state links are scoped to each exchange; the Idaho notice describes the extension without assuming a closing hour. No subsidy formula, thresholds or premium data were changed; the other verification dates are retained.

## December 19, 2026 state exchange update

Your Health Idaho’s homepage lists December 18 as the final day of its open-enrollment extension, with phone support closing at 1 p.m. MT and online enrollment at 11:59 p.m. MT; the page copy is past tense because that deadline has passed. Get Covered Illinois’s December 15 release extends the January 1 coverage deadline to December 31 and asks customers who created accounts or updated their account or application on December 10 to repeat those actions. Covered California still lists December 31 and January 31. Federal dates, the CMS-notified special enrollment window, the calculator, subsidy formulas and premium data were not changed, and their verification dates are retained.

## December 22, 2026 Georgia dates

Georgia Access runs its own enrollment website. Its homepage lists December 22 as the last day to enroll for January 1 coverage, extended from December 15, and January 15 as the end of open enrollment, for coverage that starts February 1. It gives no cutoff hour, so none is published here. The federal January 31 date does not apply in Georgia. The California, Idaho and Illinois sources were reopened the same day and still support the published wording. Federal dates keep their December 19 verification date: CMS runs the December 22 deadline to 5:00 a.m. ET on December 23, so the next-deadline marker moves after that hour, with a fresh HealthCare.gov check. The calculator, subsidy formulas and premium data were not changed.

## December 23, 2026 federal deadline rollover

The federal deadline for January 1 coverage passed at 5:00 a.m. ET on December 23, the hour stated in the CMS extension notice. HealthCare.gov was reopened after that hour. Its banner still said open enrollment ends January 31 and still showed the December 22 deadline; its generic timeline still listed the earlier December 15 and January 15 dates. The next-deadline marker now points to January 31, 2027. The published federal dates, state notices, court-check dates, calculator, subsidy formulas and premium data were not changed.

Later on December 23, the federal dates line and the search and social descriptions were reworded so they no longer tell readers to enroll by December 22. The dates did not change: December 22, 2026 for January 1 coverage (now past) and January 31, 2027 for February 1 coverage, as the CMS extension notice states.

## December 24, 2026 overdue rechecks and other-coverage checks

- **Court**: the Fourth Circuit's recent-opinions page, listing opinions through December 23, shows no decision in No. 26-1938.
- **Congress**: Congress.gov lists February 10, 2026 (Senate calendar) as the latest action on H.R. 1834 and September 4, 2025 (committee referral) as the latest on H.R. 5145. No extension has become law.
- **Income rules**: the 2025 and 2026 HHS notices and IRS Rev. Proc. 2026-26 were reread and match the calculator. The IRS and HHS documents were read from copies retrieved December 22 and 23.
- **Special enrollment**: the CMS notice is still dated November 25, 2026 and lists no revision, so the page says that instead of saying revisions were not checked.
- **Medicaid, CHIP and Medicare**: rows 11 and 12 are new. People who may have that coverage are left out of the estimate unless the visitor says they were found ineligible. South Dakota voters rejected the November 2026 amendment that could have ended its Medicaid expansion.
- Federal enrollment dates (rows 3 and 8) and state notices (row 5) were not reopened and keep their dates.

`npm run check:reviews` fails when a review date has passed. The "Accuracy review dates" workflow runs it daily and opens one GitHub issue listing the overdue rows. It does not block deployment.

## December 26, 2026 state Medicaid implementation watch (documentation only)

- **Arizona (AHCCCS, announcement December 23; verified December 26):** CMS granted an implementation delay. April 1, 2027 is the earliest possible start, not a confirmed start date. When requirements begin, eligible adults in Apache, La Paz, Navajo, Santa Cruz and Yuma counties will receive temporary unemployment-related exemptions automatically based on their address at application or renewal, subject to changes in county eligibility. Source: https://www.azahcccs.gov/shared/News/GeneralNews/ArizonaMedicaidWorkRequirementsWillNotBegininJanuaryEarliestStartDateisApril1.html. Recheck January 8, 2027, and upon an AHCCCS implementation or exemption update.
- **Michigan (MDHHS, announcement December 23; verified December 26):** Requirements start January 1, 2027. Eligible Healthy Michigan Plan beneficiaries living in the 27 counties identified in the official notice receive automatic hardship exemptions for January 2027 only; later months need further approval. Michigan also adopted a separate six-month hold-harmless period beginning in January before coverage can be terminated for work-requirement reasons. Source and county list: https://www.michigan.gov/mdhhs/inside-mdhhs/newsroom/2026/12/23/hardship-hmp. Recheck January 1, 2027, or sooner if MDHHS issues new guidance.

These implementation notes do not change Medicaid or CHIP income limits, Marketplace premium tax credit eligibility, calculator inputs or formulas. Not satisfying a Medicaid work requirement does not itself establish Marketplace premium tax credit eligibility (see row 12). The HealthCare.gov homepage was reread December 26 and still lists January 31, 2027 as the federal enrollment close; the README verification table now agrees with rows 3 and 8. State-specific Marketplace dates and the existing dated court check are unchanged.


### December 29, 2026 — state enrollment notices

Rechecked California, Idaho, Illinois, Nevada and Georgia (Georgia via official indexed text and the state extension notice). Illinois and Nevada retain December 31 for coverage starting January 1; Illinois closes open enrollment January 15, while Nevada closes January 31. No federal deadline, court-status date, subsidy formula or premium data was changed.

## December 29, 2026 — California Medicaid transition (documentation only)

- **Status (checked December 29):** California DHCS’s December 28 update says both requests to delay work and community engagement implementation remain pending. If neither request is granted, DHCS plans to use the optional federal hold-harmless approach through June 30, 2027, subject to CMS approval. LA County’s December 28 notice and DHCS ACWDL 26-28 describe the planned protection and county operations; neither independently establishes federal approval. Sources: https://www.dhcs.ca.gov/news/stakeholder-news-december-28-2026/ · https://lacounty.gov/2026/12/28/medi-cal-is-changing-on-january-1-2027/ · https://www.dhcs.ca.gov/wp-content/uploads/2026/12/ACWDL-26-28.pdf · https://www.medicaid.gov/Federal-Policy-Guidance/Downloads/smd26006.pdf.
- **Assessment versus enforcement:** Under the planned California transition, applications received Jan. 1–June 30, 2027 and renewals initiated during that period would be assessed for the work/community engagement requirement, but otherwise eligible people would not be denied or disenrolled solely on that basis if CMS approves the plan. California initiates renewals two months before the due month, so the planned protection would encompass March–August 2027 due-month renewals initiated in that window. Other eligibility factors still apply. Do not interpret Jan. 1 as an automatic disenrollment date, or assume all states elect the option.
- **Separate effective dates:** For Medi-Cal applications dated Jan. 1, 2027 or later, retroactive eligibility is limited to one month before the application month for the MAGI New Adult Group and two months for other eligible groups. Six-month renewal transitions for affected current members begin with March 2027 due-month renewals (initiated Jan. 1 or later); January and February due-month renewals are not moved to the six-month cycle at that renewal. Sources: https://www.dhcs.ca.gov/wp-content/uploads/2026/04/ACWDL-26-07.pdf · https://www.dhcs.ca.gov/wp-content/uploads/2026/09/ACWDL-26-14.pdf. The conditional work-rule protection is not a delay of these provisions.
- **Recheck:** January 1, 2027, or sooner upon official CMS/DHCS action. Preserve existing Arizona/Michigan distinctions, Marketplace dates, income limits, subsidy and calculator logic. No individualized eligibility decision or credit entitlement may be inferred from this policy note.
