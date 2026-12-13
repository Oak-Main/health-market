import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
  title: "Early Retiree Couple ACA Subsidy Cliff Scenario ($86,560 Cutoff)",
  description:
    "Worked 2027 ACA subsidy cliff example for a two-person early retiree couple around the $86,560 400% FPL threshold.",
}

const SCENARIO_ROWS = [
  ["$82,000 (378% FPL)", "+$4,560", "Safe Zone", "$8,380.40/yr", "$18,019.60/yr", "$0"],
  ["$85,500 (395% FPL)", "+$1,060", "Caution Zone", "$8,738.10/yr", "$17,661.90/yr", "$0"],
  ["$86,560 (400% FPL)", "$0", "Caution (Edge)", "$8,846.43/yr", "$17,553.57/yr", "$0"],
  ["$86,561 (401% Line 5)", "-$1", "Breach Zone", "$26,400.00/yr", "$0.00/yr", "$1"],
] as const

export default function EarlyRetireeCoupleScenarioPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <article id="early-retiree-couple-aca-cliff" className="mx-auto max-w-4xl space-y-10 px-6 py-12">
          <header className="space-y-4 border-b border-border pb-8">
            <p className="font-mono text-xs text-muted-foreground">Last updated: 2026-12-13 · 2027 Worked Scenario ($86,560 Cutoff)</p>
            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              Early Retiree Couple ACA Subsidy Cliff Worked Scenario ($86,560 Cutoff)
            </h1>
            <p className="aeo-bluf text-base leading-relaxed text-muted-foreground">
              A married early retiree couple ages 60 and 58 living in the 48 contiguous states faces a hard 2027 ACA subsidy cliff at exactly $86,560 MAGI. Against an illustrative $2,200/month ($26,400/year) Silver benchmark, crossing from $86,560 to $86,561 eliminates $17,553.57 in annual premium tax credits from a single dollar of excess income.
            </p>
          </header>

          <section id="worked-86560-magi-comparison" className="space-y-4">
            <h2 className="font-serif text-2xl">Side-by-Side 2027 Math Around $86,560</h2>
            <p className="text-muted-foreground">
              The worked comparison below models a married couple ages 60 and 58 in the 48 contiguous states facing an illustrative $2,200/month ($26,400/year) second-lowest-cost Silver plan benchmark using IRS Rev. Proc. 2026-26 (10.22% required contribution) and 2026 HHS guidelines ($86,560 cutoff).
            </p>
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-left text-sm">
                <caption className="border-b border-border p-4 text-left font-medium">
                  Worked 2027 Early Retiree Couple Scenario ($26,400 Illustrative Annual SLCSP)
                </caption>
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3">2027 MAGI</th>
                    <th className="p-3">Buffer</th>
                    <th className="p-3">Zone</th>
                    <th className="p-3">Contribution</th>
                    <th className="p-3">Annual Credit</th>
                    <th className="p-3">Rescue Needed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular">
                  {SCENARIO_ROWS.map(([magi, buf, zone, contrib, credit, rescue]) => (
                    <tr key={magi}>
                      <td className="p-3 font-medium">{magi}</td>
                      <td className="p-3">{buf}</td>
                      <td className="p-3">{zone}</td>
                      <td className="p-3">{contrib}</td>
                      <td className="p-3">{credit}</td>
                      <td className="p-3 font-semibold">{rescue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="when-to-use-subsidydropoff" className="space-y-4">
            <h2 className="font-serif text-2xl">Use SubsidyDropoff.com if…</h2>
            <p className="text-muted-foreground">
              Choosing the right ACA planning tool depends on whether you are managing annual tax-year MAGI risk before filing Form 8962 or selecting a specific health insurance carrier network for enrollment. Use these conditional rules to pick the right tool for your household.
            </p>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li><strong className="text-foreground">Use SubsidyDropoff.com if</strong> you are an early retiree couple planning 2027 withdrawals or Roth conversions around $86,560 and need exact pre-tax rescue dollars without creating an account.</li>
              <li><strong className="text-foreground">Use HealthCare.gov or your state Marketplace instead if</strong> you are ready to compare provider networks, confirm official APTC eligibility, or check state-level supplemental subsidies.</li>
            </ul>
            <p className="text-sm">
              <Link className="underline" href="/">Back to MAGI Buffer Gauge</Link>{" · "}
              <Link className="underline" href="/fpl-cliff-chart-2027">2027 FPL Cliff Chart</Link>{" · "}
              <Link className="underline" href="/strategies/lower-magi-below-400-fpl">Lower MAGI Strategies</Link>
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
