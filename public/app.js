// Subsidy Dropoff — MAGI Cliff Buffer Gauge, WebMCP Tool Handler & Estimator Front End.
//
// Zero PII stored. Strict CSP compliant (no inline styles or eval).
// Binds to /api/estimate and /api/income-check while providing instantaneous
// deterministic 400% FPL buffer math client-side and via WebMCP SubmitEvent.

const $ = (id) => document.getElementById(id);
const form = $("f");
const out = $("out");
const err = $("err");
const go = $("go");

// Verified HHS Poverty Guidelines (in whole USD)
// PY2027 uses 2026 HHS Guidelines (91 FR 1797-1798, FR Doc. 2026-00755)
// PY2026 uses 2025 HHS Guidelines (90 FR 5917-5918, FR Doc. 2025-01377)
const FPL_TABLES = {
  2027: {
    contiguous: { base: 15960, inc: 5680, label: "48 contiguous states & DC" },
    alaska: { base: 19950, inc: 7100, label: "Alaska" },
    hawaii: { base: 18360, inc: 6530, label: "Hawaii" },
  },
  2026: {
    contiguous: { base: 15650, inc: 5500, label: "48 contiguous states & DC" },
    alaska: { base: 19550, inc: 6880, label: "Alaska" },
    hawaii: { base: 17990, inc: 6330, label: "Hawaii" },
  },
};

const ZONE_META = {
  safe: {
    label: "Safe Zone",
    shortLabel: "Safe",
    color: "#10B981",
    cssClass: "gauge--safe",
  },
  caution: {
    label: "Caution Zone",
    shortLabel: "Caution",
    color: "#F59E0B",
    cssClass: "gauge--caution",
  },
  breach: {
    label: "Breach Zone",
    shortLabel: "Breach",
    color: "#EF4444",
    cssClass: "gauge--breach",
  },
};

const usd = (cents, opts = {}) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : 0,
  }).format(cents / 100);

const usdWhole = (dollars) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(dollars);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export function computeMagiBuffer({ planYear = 2027, householdSize = 2, stateGroup = "contiguous", magi = 82000 }) {
  const yr = planYear === 2026 ? 2026 : 2027;
  const region = Object.prototype.hasOwnProperty.call(FPL_TABLES[yr], stateGroup) ? stateGroup : "contiguous";
  const size = Math.max(1, Math.min(20, Math.floor(Number(householdSize) || 1)));
  const cleanMagi = Math.max(0, Number(magi) || 0);

  const row = FPL_TABLES[yr][region];
  const fpl100 = row.base + row.inc * (size - 1);
  const fpl400Threshold = fpl100 * 4;
  const rawBuffer = Number((fpl400Threshold - cleanMagi).toFixed(2));

  let zone;
  let rescueDollarsNeeded;
  if (rawBuffer > 2500) {
    zone = "safe";
    rescueDollarsNeeded = 0;
  } else if (rawBuffer >= 0) {
    zone = "caution";
    rescueDollarsNeeded = 0;
  } else {
    zone = "breach";
    rescueDollarsNeeded = Number(Math.abs(rawBuffer).toFixed(2));
  }

  return {
    householdSize: size,
    stateGroup: region,
    magi: cleanMagi,
    fpl400Threshold,
    bufferDollars: rawBuffer,
    zone,
    rescueDollarsNeeded,
  };
}

function updateBufferUI(result) {
  const gauge = $("bufferGauge");
  if (!gauge) return;

  const yr = Number($("planYear")?.value) === 2026 ? 2026 : 2027;
  const regionLabel = FPL_TABLES[yr][result.stateGroup]?.label ?? "48 contiguous states & DC";
  const meta = ZONE_META[result.zone];

  gauge.classList.remove("gauge--safe", "gauge--caution", "gauge--breach");
  gauge.classList.add(meta.cssClass);

  $("gaugeBadge").textContent = meta.label;
  $("gaugeThresholdLabel").textContent = `${yr} 400% FPL Cutoff: ${usdWhole(result.fpl400Threshold)}`;
  $("gaugeCliffTick").textContent = `400% FPL Cliff (${usdWhole(result.fpl400Threshold)})`;
  $("gaugeMaxTick").textContent = usdWhole(Math.round(result.fpl400Threshold * 1.2));

  const pctOfCliff = result.fpl400Threshold > 0 ? Math.round((result.magi / result.fpl400Threshold) * 100) : 0;
  // Bar scale maps 0..120% of cliff onto 0..100 SVG viewBox width (cliff marker sits at x=83.3)
  const fillWidth = Math.max(2, Math.min(100, (result.magi / (result.fpl400Threshold * 1.2)) * 100));
  const fillRect = $("gaugeFill");
  if (fillRect) {
    fillRect.setAttribute("width", fillWidth.toFixed(1));
    fillRect.setAttribute("fill", meta.color);
  }

  let headline;
  let summary;
  let bufferDisplay;
  if (result.zone === "safe") {
    headline = `${usdWhole(result.bufferDollars)} below the ${yr} cliff`;
    summary = `Your ${usdWhole(result.magi)} MAGI sits more than $2,500 below the ${usdWhole(result.fpl400Threshold)} threshold (${result.householdSize}-person household, ${regionLabel}). Pre-tax rescue needed: $0.`;
    bufferDisplay = `+${usdWhole(result.bufferDollars)}`;
  } else if (result.zone === "caution") {
    headline =
      result.bufferDollars === 0
        ? `At the exact ${yr} cliff ($0 headroom)`
        : `Only ${usdWhole(result.bufferDollars)} below the ${yr} cliff`;
    summary = `Caution: Your ${usdWhole(result.magi)} MAGI is within $2,500 of the ${usdWhole(result.fpl400Threshold)} cliff (${regionLabel}). One unexpected dividend, bonus, or Roth conversion could wipe out your entire credit.`;
    bufferDisplay = `+${usdWhole(result.bufferDollars)}`;
  } else {
    headline = `${usdWhole(result.rescueDollarsNeeded)} over the ${yr} cliff — $0 federal credit`;
    summary = `Breach: Earning ${usdWhole(result.magi)} exceeds the ${usdWhole(result.fpl400Threshold)} cliff by ${usdWhole(result.rescueDollarsNeeded)}. Contribute at least ${usdWhole(result.rescueDollarsNeeded)} to a pre-tax 401(k), deductible IRA, or HSA to drop MAGI to ${usdWhole(result.fpl400Threshold)} and restore eligibility.`;
    bufferDisplay = `-${usdWhole(result.rescueDollarsNeeded)}`;
  }

  $("gaugeHeadline").textContent = headline;
  $("gaugeSummary").textContent = summary;
  $("metricCliff").textContent = usdWhole(result.fpl400Threshold);
  $("metricBuffer").textContent = bufferDisplay;
  $("metricZone").textContent = meta.shortLabel;
  $("metricRescue").textContent = usdWhole(result.rescueDollarsNeeded);

  const meter = $("gaugeMeter");
  if (meter) {
    meter.setAttribute("aria-valuenow", String(Math.min(120, pctOfCliff)));
    meter.setAttribute("aria-valuetext", `${meta.label}: ${headline}. ${summary}`);
  }

  const slider = $("magiSlider");
  const sliderReadout = $("sliderReadout");
  if (slider) {
    const minVal = Math.max(0, Math.round(result.fpl400Threshold * 0.25));
    const maxVal = Math.max(result.magi, Math.round(result.fpl400Threshold * 1.25));
    slider.min = String(minVal);
    slider.max = String(maxVal);
    slider.value = String(Math.round(result.magi));
  }
  if (sliderReadout) {
    sliderReadout.textContent = usdWhole(result.magi);
  }
}

function readCurrentBuffer() {
  return computeMagiBuffer({
    planYear: Number($("planYear")?.value) || 2027,
    householdSize: Number($("householdSize")?.value) || 2,
    stateGroup: $("region")?.value || "contiguous",
    magi: Number($("income")?.value) || 0,
  });
}

function syncBufferFromInputs() {
  updateBufferUI(readCurrentBuffer());
}

function notice(title, body, extra = "") {
  return `<div class="notice"><h3>${esc(title)}</h3><p>${body}</p>${extra}</div>`;
}

function renderUnavailable(u) {
  switch (u.reason) {
    case "ambiguous-zip": {
      const buttons = (u.candidateCounties ?? [])
        .map(
          (c) =>
            `<button class="choice" type="button" data-fips="${esc(c.fips)}">${esc(c.name)} County, ${esc(c.state)}</button>`,
        )
        .join("");
      return notice(
        "Which county?",
        "This ZIP code spans more than one county, and neighbouring counties can sit in different rating areas with different benchmark premiums. Pick yours and we'll give you an exact figure rather than an average.",
        `<div class="choices">${buttons}</div>`,
      );
    }
    case "state-based-exchange":
      return notice(
        `${esc(u.exchangeName ?? "Your state")} runs its own Marketplace`,
        `${esc(u.message)}`,
        u.exchangeUrl
          ? `<p><a href="${esc(u.exchangeUrl)}" rel="noopener">Continue to ${esc(u.exchangeName)}</a></p>`
          : "",
      );
    case "plan-year-not-published":
    case "dataset-not-loaded":
      return notice(
        "Local premium unavailable",
        esc(u.message),
        '<p><a href="https://www.healthcare.gov/marketplace-in-your-state/">Find your Marketplace</a></p>',
      );
    case "unknown-zip":
      return notice("We don't recognise that ZIP code", esc(u.message));
    default:
      return notice(
        "We don't have verified data for this yet",
        `${esc(u.message)} We would rather show you nothing than a number we can't stand behind &mdash; with the repayment caps repealed, a wrong estimate is now your liability, not ours.`,
      );
  }
}

function renderResult(d) {
  const r = d.result;
  const { ptc, cliff, csr, benchmark } = r;

  const over = ptc.ineligibilityReason === "income-above-400-percent";
  const tone = over ? "over" : ptc.eligible && cliff.cliffIsLive ? "live" : "";

  let headline;
  if (ptc.ineligibilityReason === "income-below-minimum") {
    headline = `<h3>Below the usual federal income range</h3><p>Your Marketplace can check Medicaid and any special eligibility rules that apply to your household.</p>`;
  } else if (over) {
    headline = `
      <p class="big">${usd(cliff.cliffCost, { cents: true })} a year.</p>
      <p>That is what you are currently giving up. Your income is
      ${usd(-cliff.headroom, { cents: true })} above the
      ${usd(cliff.cliffIncome)} cutoff, and above that line the credit is not
      reduced &mdash; it is zero. Deductible HSA, traditional IRA, SEP-IRA and solo
      401(k) contributions all reduce the income figure this test uses.</p>`;
  } else if (cliff.cliffIsLive) {
    headline = `
      <p class="big">${usd(cliff.headroom)} of headroom.</p>
      <p>You can take on that much more income before your subsidy disappears.
      Crossing ${usd(cliff.cliffIncome)} by a single cent costs you
      ${usd(cliff.cliffCost, { cents: true })} a year. Capital gains, Roth
      conversions and year-end bonuses all count toward it.</p>`;
  } else {
    headline = `
      <p class="big">You have no cliff.</p>
      <p>Your credit tapers to zero on its own at
      ${usd(cliff.subsidyExitIncome ?? 0, { cents: true })}, below the
      ${usd(cliff.cliffIncome)} threshold. There is nothing here to fall off, and
      holding your income down buys you nothing.</p>`;
  }

  const steps = [...ptc.workings, ...cliff.workings]
    .map(
      (w) => `<div class="step">
        <h3>${esc(w.label)}</h3>
        <p>${esc(w.detail)}</p>
        ${w.citation ? `<cite>${esc(w.citation)}</cite>` : ""}
      </div>`,
    )
    .join("");

  return `
    <div class="headline ${tone ? `headline--${tone}` : ""}">${headline}</div>
    <dl class="grid">
      <div class="cell"><dt>Benchmark plan</dt><dd>${usd(benchmark.monthlySlcsp)}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>Benchmark after estimated credit</dt><dd>${usd(benchmark.monthlySlcsp - ptc.monthlyPtc, { cents: true })}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>Estimated credit</dt><dd>${usd(ptc.monthlyPtc)}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>% of poverty line</dt><dd>${ptc.fpl.form8962Percent > 400 ? "over 400" : ptc.fpl.form8962Percent}%</dd></div>
      <div class="cell"><dt>Your share of income</dt><dd>${(ptc.applicablePercentage / 100).toFixed(2)}%</dd></div>
      <div class="cell"><dt>Cost-sharing level</dt><dd>${esc(csr.variant.replace("csr-", "").replace("-", " "))}</dd></div>
    </dl>
    <details>
      <summary>Show the arithmetic</summary>
      ${steps}
    </details>`;
}

function renderProvenance(d) {
  const p = d.provenance ?? {};
  const t = p.applicablePercentageTable ?? {};
  const oe = p.openEnrollment ?? {};
  const bits = [];
  if (t.source) {
    bits.push(
      `Subsidy schedule: ${t.url ? `<a href="${esc(t.url)}" rel="noopener">${esc(t.source)}</a>` : esc(t.source)}${t.published ? `, published ${esc(t.published)}` : ""}.`,
    );
  }
  if (p.benchmarkSource) bits.push(`Premiums: ${esc(p.benchmarkSource)}.`);
  if (oe.endIsContested) {
    bits.push(
      `${oe.publishedEnd ? `HealthCare.gov lists ${esc(oe.start)} through ${esc(oe.publishedEnd)}. ` : ""}<a href="#oe">See coverage dates and the appeal status</a>.`,
    );
  }
  $("prov").innerHTML = bits.join(" ");
}

function renderIncomeCheck(data) {
  const range = `${usd(data.minimumIncome)} to ${usd(data.maximumIncome)}`;
  const lead = { within: "within", below: "below", above: "above" }[data.incomeStatus];
  const details = [];
  if (data.annualRequiredContribution !== null) {
    details.push(`The benchmark contribution in the federal formula is ${usd(data.annualRequiredContribution, { cents: true })} per year (${(data.applicablePercentage / 100).toFixed(2)}% of income).`);
  }
  if (data.estimatedMonthlyBenchmarkCredit !== null) {
    details.push(`Using the monthly benchmark you entered, the estimated credit toward that benchmark is ${usd(data.estimatedMonthlyBenchmarkCredit, { cents: true })} per month. Your enrolled plan’s qualifying premium can limit the actual credit.`);
  }
  if (data.incomeStatus === "below") details.push("This is below the usual income floor. Your Marketplace can check Medicaid and any special rules that apply.");
  if (data.incomeStatus === "above") details.push("The estimated federal premium tax credit is $0 above this ceiling.");
  return notice(
    `Your income is ${lead} the ${data.planYear} federal income range`,
    `For this household, the range is ${range}, including both endpoints. ${details.join(" ")}`,
  );
}

async function submit(event) {
  event?.preventDefault();
  err.textContent = "";

  const bufferResult = readCurrentBuffer();
  updateBufferUI(bufferResult);

  // WebMCP structured agent invocation hook (strictly non-autonomous; requires explicit submit)
  if (event && event.agentInvoked && typeof event.respondWith === "function") {
    event.respondWith(Promise.resolve(bufferResult));
    return;
  }

  const submitterId = event?.submitter?.id;
  if (submitterId === "check-buffer") {
    return;
  }

  const incomeOnly = submitterId === "check-limits";
  if (!incomeOnly && !$("zip").value.trim()) {
    err.textContent = "Enter a 5-digit ZIP code for a local benchmark quote, or use Update MAGI Buffer / Check income limits above.";
    return;
  }
  if (incomeOnly && (!$("region").value || !$("income").value.trim() || !$("householdSize").value.trim())) {
    err.textContent = "Choose your location and enter your household size and annual income.";
    out.replaceChildren();
    $("prov").replaceChildren();
    return;
  }

  $("check-limits").disabled = true;
  $("prov").replaceChildren();
  go.disabled = true;
  go.textContent = "Calculating…";

  const ages = $("ages")
    .value.split(",")
    .map((a) => Number(a.trim()))
    .filter((a) => Number.isFinite(a));

  const body = {
    planYear: Number($("planYear").value),
    zip: $("zip").value.trim(),
    householdSize: Number($("householdSize").value),
    income: Number($("income").value),
    ages,
    countyFips: $("countyFips").value || undefined,
  };

  try {
    const incomeBody = {
      planYear: body.planYear,
      region: $("region").value,
      income: body.income,
      householdSize: body.householdSize,
      ...($("monthlyBenchmark").value ? { monthlyBenchmark: Number($("monthlyBenchmark").value) } : {}),
    };
    const response = await fetch(incomeOnly ? "/api/income-check" : "/api/estimate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(incomeOnly ? incomeBody : body),
    });
    const data = await response.json();

    if (data.error === "validation_failed") {
      err.textContent = data.problems.map((p) => `${p.field}: ${p.message}`).join(" · ");
      out.innerHTML = "";
    } else if (data.ok && incomeOnly) {
      out.innerHTML = `${renderIncomeCheck(data)}<p class="disclaimer">${esc(data.disclaimer)}</p>`;
    } else if (data.ok) {
      out.innerHTML = renderResult(data);
      renderProvenance(data);
    } else if (data.unavailable) {
      out.innerHTML = renderUnavailable(data.unavailable);
      if (data.unavailable.reason === "dataset-not-loaded") $("income-check").open = true;
      renderProvenance(data);
    } else {
      err.textContent = data.message ?? "Something went wrong.";
      out.innerHTML = "";
    }
  } catch (error) {
    err.textContent = `Could not reach the estimator: ${error.message}`;
  } finally {
    $("check-limits").disabled = false;
    go.disabled = false;
    go.textContent = "Estimate with ZIP benchmark";
  }
}

if (form) {
  form.addEventListener("submit", submit);

  for (const id of ["planYear", "region", "householdSize", "income"]) {
    $(id)?.addEventListener("input", syncBufferFromInputs);
    $(id)?.addEventListener("change", syncBufferFromInputs);
  }

  $("magiSlider")?.addEventListener("input", (event) => {
    $("income").value = event.target.value;
    syncBufferFromInputs();
  });

  document.querySelectorAll("[data-preset-magi]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("planYear").value = "2027";
      $("region").value = "contiguous";
      $("householdSize").value = "2";
      $("income").value = btn.getAttribute("data-preset-magi");
      syncBufferFromInputs();
    });
  });

  $("income-check")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing && event.target.matches("input")) {
      event.preventDefault();
      if (!$("check-limits").disabled) form.requestSubmit($("check-limits"));
    }
  });

  out?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-fips]");
    if (!button) return;
    $("countyFips").value = button.dataset.fips;
    void submit();
  });

  $("zip")?.addEventListener("input", () => {
    $("countyFips").value = "";
  });

  // Initial render
  syncBufferFromInputs();
}
