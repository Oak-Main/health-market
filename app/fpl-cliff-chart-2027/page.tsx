import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
  title: "2027 ACA 400% FPL Subsidy Cliff Chart (48 States, Alaska & Hawaii)",
  description:
    "Official 2027 ACA 400% Federal Poverty Line subsidy cliff thresholds from HHS FR Doc. 2026-00755 for 48 states, Alaska, and Hawaii.",
}

const ROWS = [
  ["1 person", "$15,960 / $63,840", "$19,950 / $79,800", "$18,360 / $73,440"],
  ["2 people", "$21,640 / $86,560", "$27,050 / $108,200", "$24,890 / $99,560"],
  ["3 people", "$27,320 / $109,280", "$34,150 / $136,600", "$31,420 / $125,680"],
  ["4 people", "$33,000 / $132,000", "$41,250 / $165,000", "$37,950 / $151,800"],
  ["5 people", "$38,680 / $154,720", "$48,350 / $193,400", "$44,480 / $177,920"],
  ["6 people", "$44,360 / $177,440", "$55,450 / $221,800", "$51,010 / $204,040"],
  ["7 people", "$50,040 / $200,160", "$62,550 / $250,200", "$57,540 / $230,160"],
  ["8 people", "$55,720 / $222,880", "$69,650 / $278,600", "$64,070 / $256,280"],
] as const

export default function FplCliffChart2027Page() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <article id="fpl-cliff-chart-2027" className="mx-auto max-w-4xl space-y-10 px-6 py-12">
          <header className="space-y-4 border-b border-border pb-8">
            <p className="font-mono text-xs text-muted-foreground">Last updated: 2026-12-13 · HHS FR Doc. 2026-00755</p>
            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              2027 ACA 400% FPL Subsidy Cliff Chart (48 States, Alaska &amp; Hawaii)
            </h1>
            <p className="aeo-bluf text-base leading-relaxed text-muted-foreground">
              Plan year 2027 ACA premium tax credits end abruptly above 400% of the 2026 HHS Federal Poverty Line published in FR Doc. 2026-00755. In the 48 contiguous states and DC, the 2027 cliff sits at $63,840 for one person, $86,560 for two people, and $132,000 for four people. Single-person cutoffs sit at $79,800 in Alaska and $73,440 in Hawaii.
            </p>
            <aside aria-label="Key facts" className="rounded-lg border border-border bg-card p-4 text-sm">
              <ul className="list-disc space-y-1 pl-5">
                <li><a className="underline" href="https://www.federalregister.gov/d/2026-00755">HHS FR Doc. 2026-00755</a> sets 2026 poverty bases used for 2027 ACA coverage.</li>
                <li><a className="underline" href="https://www.irs.gov/pub/irs-drop/rp-26-26.pdf">IRS Rev. Proc. 2026-26</a> sets the 2027 top contribution percentage at 10.22% through 400% FPL.</li>
                <li><a className="underline" href="https://www.healthcare.gov/quick-guide/dates-and-deadlines/">HealthCare.gov</a> sets Dec 15, 2026 (Jan 1 coverage) and Jan 15, 2027 (Feb 1 coverage) deadlines.</li>
                <li><em>City of Columbus v. Kennedy</em> (4th Cir. No. 26-1938) remains undecided as of December 13, 2026.</li>
              </ul>
            </aside>
          </header>

          <section id="2027-400-fpl-regional-table" className="space-y-4">
            <h2 className="font-serif text-2xl">2027 400% FPL Subsidy Cliff Thresholds by Household Size</h2>
            <p className="text-muted-foreground">
              The federal ACA subsidy eligibility test under IRS Form 8962 compares annual household Modified Adjusted Gross Income against four times the 2026 HHS Federal Poverty Line before rounding percentages down. Households at exactly 400% FPL remain eligible, while households one cent above lose 100% of the federal credit.
            </p>
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-left text-sm">
                <caption className="border-b border-border p-4 text-left font-medium">
                  2027 Plan Year 400% FPL Cutoffs (HHS FR Doc. 2026-00755)
                </caption>
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3">Household Size</th>
                    <th className="p-3">48 States &amp; DC (100% / 400%)</th>
                    <th className="p-3">Alaska (100% / 400%)</th>
                    <th className="p-3">Hawaii (100% / 400%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular">
                  {ROWS.map(([size, c, ak, hi]) => (
                    <tr key={size}>
                      <td className="p-3 font-medium">{size}</td>
                      <td className="p-3">{c}</td>
                      <td className="p-3">{ak}</td>
                      <td className="p-3">{hi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm">
              <Link className="underline" href="/">Back to MAGI Buffer Gauge</Link>{" · "}
              <Link className="underline" href="/strategies/lower-magi-below-400-fpl">Lower MAGI Strategies</Link>{" · "}
              <Link className="underline" href="/scenarios/early-retiree-couple-aca-cliff">Early Retiree Couple Scenario</Link>
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
