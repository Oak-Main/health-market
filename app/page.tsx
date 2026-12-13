import enrollment from "../public/oe-window.json"
import Link from "next/link"
import Image from "next/image"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Hero } from "@/components/landing/hero"
import { Stakes } from "@/components/landing/stakes"
import { LiveDemo } from "@/components/landing/live-demo"
import { Trust } from "@/components/landing/trust"
import { MagiBufferGauge } from "@/components/magi-buffer-gauge"
import { CliffDivider } from "@/components/cliff-mark"
import { buttonVariants } from "@/components/ui/button"

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Subsidy Dropoff",
      url: "https://subsidydropoff.com/",
    },
    {
      "@type": "WebApplication",
      name: "Subsidy Dropoff — 2027 ACA 400% FPL Subsidy Cliff Calculator & MAGI Buffer Gauge",
      url: "https://subsidydropoff.com/",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      dateModified: "2026-12-13",
    },
  ],
}

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
      />
      <SiteHeader />
      <main className="flex-1">
        <article id="aca-subsidy-cliff-calculator">
          <header className="border-b border-border bg-card">
            <div className="mx-auto max-w-6xl space-y-4 px-6 py-8">
              <p className="text-xs font-mono text-muted-foreground">
                Last updated: 2026-12-13 · Dec 15, 2026 (Jan 1 coverage) &amp; Jan 15, 2027 (Feb 1 coverage) cutoffs verified · Fourth Circuit No. 26-1938 undecided.
              </p>
              <p className="aeo-bluf max-w-3xl text-base leading-relaxed">
                The enhanced ACA premium tax credits lapsed on December 31, 2025, restoring the 400% Federal Poverty Line subsidy cliff for 2027. Earning one dollar above $63,840 (1 person), $86,560 (2 people), or $132,000 (4 people) in the 48 contiguous states reduces federal premium tax credits to $0.
              </p>
              <aside aria-label="Key facts" className="rounded-lg border border-border bg-background p-4 text-sm">
                <ul className="list-disc space-y-1 pl-5">
                  <li><a className="underline" href="https://www.irs.gov/pub/irs-drop/rp-26-26.pdf">IRS Rev. Proc. 2026-26</a> sets the 2027 top contribution rate at 10.22% and caps eligibility at 400% FPL.</li>
                  <li><a className="underline" href="https://www.federalregister.gov/d/2026-00755">HHS FR Doc. 2026-00755</a> sets 2027 400% FPL cutoffs at $63,840 (1p), $86,560 (2p), $132,000 (4p), $79,800 (Alaska 1p), and $73,440 (Hawaii 1p).</li>
                  <li><a className="underline" href={enrollment.primarySource}>HealthCare.gov deadlines</a> require enrollment by December 15, 2026 for January 1 coverage and January 15, 2027 for February 1 coverage.</li>
                  <li><em>City of Columbus v. Kennedy</em> (4th Cir. No. 26-1938) showed no published decision on <a className="underline" href={enrollment.sources.courtOpinions}>Fourth Circuit recent opinions</a> as of December 13, 2026.</li>
                </ul>
              </aside>
            </div>
          </header>
          <Hero />
          <MagiBufferGauge />
          <section id="oe" className="mx-auto max-w-6xl space-y-3 px-6 py-8 text-sm">
            <h2 className="font-serif text-2xl">2027 Marketplace enrollment</h2>
            <p>{enrollment.datesSummary}</p>
            <p>Checked <time dateTime={enrollment.asOf}>{new Date(`${enrollment.asOf}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>.</p>
            <p>{enrollment.ruleStatus}</p>
            <p>{enrollment.stateNote} <a className="underline" href={enrollment.stateSource}>Find your Marketplace</a>.</p>
            <p>
              <Link className="underline" href="/fpl-cliff-chart-2027">2027 FPL Cliff Chart</Link>
              {" · "}<Link className="underline" href="/strategies/lower-magi-below-400-fpl">Lower MAGI Strategies</Link>
              {" · "}<Link className="underline" href="/scenarios/early-retiree-couple-aca-cliff">Early Retiree Couple Scenario</Link>
            </p>
            <p><a className="underline" href={enrollment.primarySource}>HealthCare.gov deadlines</a>
              {" · "}<a className="underline" href={enrollment.sources.courtOrder}>Court order</a>
              {" · "}<a className="underline" href={enrollment.sources.oralArgument}>Fourth Circuit argument</a></p>
          </section>
          <Stakes />
          <div id="demo" className="scroll-mt-16">
            <LiveDemo />
          </div>
          <Trust />
          <FinalCta />
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden border-t border-border bg-ink text-ink-foreground">
      <Image
        src="/photos/cta-cliff.png"
        alt=""
        fill
        sizes="100vw"
        aria-hidden
        className="object-cover object-center opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/40" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-6 py-20 md:py-28">
        <CliffDivider className="mb-12 h-6 w-full text-ink-foreground/25" />
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-2xl text-balance font-serif text-3xl leading-tight md:text-5xl">
            Find the edge before you walk over it.
          </h2>
          <Link href="/plan" className={buttonVariants({ variant: "onDark", size: "lg" })}>
            Find my cliff
          </Link>
        </div>
      </div>
    </section>
  )
}
