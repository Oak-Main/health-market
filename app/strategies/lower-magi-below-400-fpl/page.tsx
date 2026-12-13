import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
  title: "How to Lower ACA MAGI Below 400% FPL in 2027",
  description:
    "Official 2027 IRS pre-tax limits ($25,500 401(k), $7,500 IRA, $4,500 self / $9,000 family HSA + $1,000 catch-up) and statutory ACA MAGI add-backs.",
}

const LEVERS = [
  ["Traditional 401(k), 403(b), 457(b)", "$25,500", "Payroll deferral by Dec 31, 2027; age 50+ catch-up applies"],
  ["Deductible Traditional IRA", "$7,500", "Fund through April 2028 tax deadline; requires earned income"],
  ["HSA (Self-Only HDHP)", "$4,500", "+$1,000 catch-up at age 55+; fund through April 2028"],
  ["HSA (Family HDHP)", "$9,000", "+$1,000 per eligible spouse age 55+ in separate HSA"],
  ["Self-Employed SEP-IRA / Solo 401(k)", "Up to 25% comp", "Employer contribution reduces Schedule 1 AGI"],
] as const

export default function LowerMagiStrategiesPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <article id="lower-magi-below-400-fpl" className="mx-auto max-w-4xl space-y-10 px-6 py-12">
          <header className="space-y-4 border-b border-border pb-8">
            <p className="font-mono text-xs text-muted-foreground">Last updated: 2026-12-13 · 2027 IRS Limits &amp; IRC §36B(d)(2)(B)</p>
            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              How to Lower ACA MAGI Below 400% FPL in 2027
            </h1>
            <p className="aeo-bluf text-base leading-relaxed text-muted-foreground">
              Households above the 2027 ACA 400% FPL cutoff reduce ACA MAGI dollar-for-dollar using pre-tax 401(k) deferrals ($25,500), deductible traditional IRAs ($7,500), and HSAs ($4,500 self-only or $9,000 family plus $1,000 at age 55+). Unlike regular AGI, ACA MAGI adds back tax-exempt interest, untaxed Social Security, and foreign earned income.
            </p>
          </header>

          <section id="2027-irs-pre-tax-levers" className="space-y-4">
            <h2 className="font-serif text-2xl">Official 2027 IRS Pre-Tax Levers</h2>
            <p className="text-muted-foreground">
              Above-the-line deductions and pre-tax workplace salary deferrals lower Form 1040 Adjusted Gross Income directly, reducing ACA MAGI dollar-for-dollar on Form 8962. Standard and itemized deductions do not reduce Adjusted Gross Income and never rescue a household from the 400% FPL cliff.
            </p>
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-left text-sm">
                <caption className="border-b border-border p-4 text-left font-medium">
                  2027 IRS Pre-Tax Contribution Limits That Reduce ACA MAGI
                </caption>
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3">Account</th>
                    <th className="p-3">2027 Limit</th>
                    <th className="p-3">Catch-Up &amp; Timing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {LEVERS.map(([acct, limit, rule]) => (
                    <tr key={acct}>
                      <td className="p-3 font-medium">{acct}</td>
                      <td className="p-3 font-semibold tabular">{limit}</td>
                      <td className="p-3 text-muted-foreground">{rule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm">
              <Link className="underline" href="/">Back to MAGI Buffer Gauge</Link>{" · "}
              <Link className="underline" href="/fpl-cliff-chart-2027">2027 FPL Cliff Chart</Link>{" · "}
              <Link className="underline" href="/scenarios/early-retiree-couple-aca-cliff">Early Retiree Couple Scenario</Link>
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
