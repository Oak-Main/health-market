"use client"

import * as React from "react"

export type StateGroup = "contiguous" | "alaska" | "hawaii"
export type BufferZone = "safe" | "caution" | "breach"

export interface MagiBufferResult {
  householdSize: number
  stateGroup: StateGroup
  magi: number
  fpl400Threshold: number
  bufferDollars: number
  zone: BufferZone
  rescueDollarsNeeded: number
}

const FPL_2026: Record<StateGroup, { base: number; inc: number; label: string }> = {
  contiguous: { base: 15960, inc: 5680, label: "48 contiguous states & DC" },
  alaska: { base: 19950, inc: 7100, label: "Alaska" },
  hawaii: { base: 18360, inc: 6530, label: "Hawaii" },
}

export function compute2027MagiBuffer(
  householdSize: number,
  stateGroup: StateGroup,
  magi: number,
): MagiBufferResult {
  const size = Math.max(1, Math.min(20, Math.floor(Number(householdSize) || 1)))
  const cleanMagi = Math.max(0, Number(magi) || 0)
  const region = FPL_2026[stateGroup] ?? FPL_2026.contiguous
  const fpl400Threshold = (region.base + region.inc * (size - 1)) * 4
  const bufferDollars = Number((fpl400Threshold - cleanMagi).toFixed(2))

  let zone: BufferZone
  let rescueDollarsNeeded: number
  if (bufferDollars > 2500) {
    zone = "safe"
    rescueDollarsNeeded = 0
  } else if (bufferDollars >= 0) {
    zone = "caution"
    rescueDollarsNeeded = 0
  } else {
    zone = "breach"
    rescueDollarsNeeded = Number(Math.abs(bufferDollars).toFixed(2))
  }

  return {
    householdSize: size,
    stateGroup,
    magi: cleanMagi,
    fpl400Threshold,
    bufferDollars,
    zone,
    rescueDollarsNeeded,
  }
}

const fmtUsd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n)

interface WebMcpSubmitEvent extends Event {
  agentInvoked?: boolean
  respondWith?: (result: Promise<unknown>) => void
}

export function MagiBufferGauge() {
  const [householdSize, setHouseholdSize] = React.useState(2)
  const [stateGroup, setStateGroup] = React.useState<StateGroup>("contiguous")
  const [magi, setMagi] = React.useState(82000)
  const formRef = React.useRef<HTMLFormElement | null>(null)

  const result = compute2027MagiBuffer(householdSize, stateGroup, magi)
  const resultRef = React.useRef(result)
  resultRef.current = result

  React.useEffect(() => {
    const form = formRef.current
    if (!form) return
    const onNativeSubmit = (event: Event) => {
      const wmEvent = event as WebMcpSubmitEvent
      if (wmEvent.agentInvoked && typeof wmEvent.respondWith === "function") {
        event.preventDefault()
        wmEvent.respondWith(Promise.resolve(resultRef.current))
      }
    }
    form.addEventListener("submit", onNativeSubmit)
    return () => form.removeEventListener("submit", onNativeSubmit)
  }, [])

  const zoneColor =
    result.zone === "safe"
      ? "#10B981"
      : result.zone === "caution"
        ? "#F59E0B"
        : "#EF4444"

  const zoneClasses =
    result.zone === "safe"
      ? "border-[#10B981] bg-[#ecfdf5] dark:bg-[#052e22]"
      : result.zone === "caution"
        ? "border-[#F59E0B] bg-[#fffbeb] dark:bg-[#352205] animate-pulse"
        : "border-[#EF4444] bg-[#fef2f2] dark:bg-[#3b0d0d]"

  const fillWidth = Math.max(
    2,
    Math.min(100, (result.magi / (result.fpl400Threshold * 1.2)) * 100),
  )

  const sliderMin = Math.max(0, Math.round(result.fpl400Threshold * 0.25))
  const sliderMax = Math.max(result.magi, Math.round(result.fpl400Threshold * 1.25))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
  }

  // Spread WebMCP attributes cleanly without violating JSX intrinsic typings or toolautosubmit
  const formWebMcpProps = {
    toolname: "calculate_2027_aca_400_fpl_dropoff",
    tooldescription:
      "Calculate 2027 ACA 400% FPL subsidy cliff threshold, MAGI buffer dollars, risk zone (safe, caution, breach), and pre-tax rescue dollars needed.",
  } as React.FormHTMLAttributes<HTMLFormElement>

  return (
    <section
      id="magi-cliff-buffer-calculator"
      data-aeo-interactive="true"
      className="mx-auto max-w-6xl px-6 py-10"
    >
      <h2 className="font-serif text-3xl">Interactive 2027 MAGI Cliff Buffer Gauge</h2>

      <div
        className={`mt-4 rounded-xl border-2 p-6 transition-colors ${zoneClasses}`}
        role="region"
        aria-label="MAGI cliff buffer status"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <span
            className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
            style={{
              backgroundColor: zoneColor,
              color: result.zone === "breach" ? "#ffffff" : "#0b0d0f",
            }}
          >
            {result.zone === "safe"
              ? "Safe Zone"
              : result.zone === "caution"
                ? "Caution Zone"
                : "Breach Zone"}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            2027 400% FPL Cliff: {fmtUsd(result.fpl400Threshold)}
          </span>
        </div>

        <p className="mt-3 font-serif text-2xl md:text-3xl">
          {result.zone === "breach"
            ? `${fmtUsd(result.rescueDollarsNeeded)} over the 2027 cliff — $0 federal credit`
            : `${fmtUsd(result.bufferDollars)} below the 2027 cliff`}
        </p>

        <div
          className="mt-4"
          role="meter"
          aria-label="MAGI percentage of 400% FPL threshold"
          aria-valuemin={0}
          aria-valuemax={120}
          aria-valuenow={Math.min(120, Math.round((result.magi / result.fpl400Threshold) * 100))}
          aria-valuetext={`${result.zone} zone: ${fmtUsd(result.magi)} MAGI vs ${fmtUsd(result.fpl400Threshold)} threshold`}
        >
          <svg className="h-5 w-full rounded-full" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
            <rect x="0" y="0" width="100" height="12" fill="#e2ded9" />
            <rect x="0" y="0" width={fillWidth.toFixed(1)} height="12" fill={zoneColor} />
            <rect x="83" y="0" width="0.8" height="12" fill="#0b0d0f" />
          </svg>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">400% FPL Cliff</dt>
            <dd className="tabular text-lg font-semibold">{fmtUsd(result.fpl400Threshold)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">MAGI Buffer</dt>
            <dd className="tabular text-lg font-semibold">
              {result.bufferDollars >= 0 ? `+${fmtUsd(result.bufferDollars)}` : `-${fmtUsd(result.rescueDollarsNeeded)}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">Risk Zone</dt>
            <dd className="text-lg font-semibold capitalize">{result.zone}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">Rescue Dollars Needed</dt>
            <dd className="tabular text-lg font-semibold">{fmtUsd(result.rescueDollarsNeeded)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="nextMagiSlider" className="text-sm font-medium">
            Slide 2027 MAGI: <span className="tabular font-semibold">{fmtUsd(result.magi)}</span>
          </label>
          <input
            id="nextMagiSlider"
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={1}
            value={result.magi}
            onChange={(e) => setMagi(Number(e.target.value))}
            className="w-full accent-accent"
          />
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              className="rounded-md border border-border bg-card px-3 py-1.5 font-medium hover:border-accent"
              onClick={() => { setHouseholdSize(2); setStateGroup("contiguous"); setMagi(82000) }}
            >
              Safe ($82,000)
            </button>
            <button
              type="button"
              className="rounded-md border border-border bg-card px-3 py-1.5 font-medium hover:border-accent"
              onClick={() => { setHouseholdSize(2); setStateGroup("contiguous"); setMagi(85500) }}
            >
              Caution ($85,500)
            </button>
            <button
              type="button"
              className="rounded-md border border-border bg-card px-3 py-1.5 font-medium hover:border-accent"
              onClick={() => { setHouseholdSize(2); setStateGroup("contiguous"); setMagi(86561) }}
            >
              Breach ($86,561)
            </button>
          </div>
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        {...formWebMcpProps}
        className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-6 sm:grid-cols-3"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="wm-region" className="text-sm font-medium">State Region</label>
          <select
            id="wm-region"
            name="stateGroup"
            value={stateGroup}
            onChange={(e) => setStateGroup(e.target.value as StateGroup)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            {...({ toolparamdescription: "HHS poverty guideline region: contiguous, alaska, or hawaii" } as Record<string, string>)}
          >
            <option value="contiguous">48 contiguous states &amp; DC</option>
            <option value="alaska">Alaska</option>
            <option value="hawaii">Hawaii</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="wm-size" className="text-sm font-medium">Household Size</label>
          <input
            id="wm-size"
            name="householdSize"
            type="number"
            min={1}
            max={20}
            value={householdSize}
            onChange={(e) => setHouseholdSize(Number(e.target.value))}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm tabular"
            {...({ toolparamdescription: "Number of people on the federal tax return (1 to 20)" } as Record<string, string>)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="wm-magi" className="text-sm font-medium">Annual MAGI ($)</label>
          <input
            id="wm-magi"
            name="magi"
            type="number"
            min={0}
            step={1}
            value={magi}
            onChange={(e) => setMagi(Number(e.target.value))}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm tabular"
            {...({ toolparamdescription: "Projected 2027 annual ACA Modified Adjusted Gross Income in USD" } as Record<string, string>)}
          />
        </div>
      </form>
    </section>
  )
}
