// Subsidy Dropoff — interim front end.
//
// Binds to the /api/estimate contract in src/api/handler.ts. Every `unavailable`
// reason is rendered as its own designed state; nothing is ever filled in with a
// guessed number. Replaced by the v0 build (see design/v0-prompt.md) — the API
// contract does not change when it is.

const $ = (id) => document.getElementById(id);
const form = $("f");
const out = $("out");
const err = $("err");
const go = $("go");

const usd = (cents, opts = {}) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : 0,
  }).format(cents / 100);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

function notice(title, body, extra = "") {
  return `<div class="notice"><h3>${esc(title)}</h3><p>${body}</p>${extra}</div>`;
}

const MEDICAID_HELP = "https://www.medicaid.gov/about-us/where-can-people-get-help-medicaid-chip";
const MEDICARE_HELP = "https://www.healthcare.gov/medicare/changing-from-marketplace-to-medicare/";

// What the visitor has told us about other coverage. Kept in memory only, and
// cleared whenever the household details change.
const NO_ANSWERS = { medicaidDenied: false, noFreeMedicare: false };
let answers = { ...NO_ANSWERS };

const list = (items) => new Intl.ListFormat("en-US", { type: "conjunction" }).format(items);
const people = (ages) => (ages.length === 1 ? `the ${ages[0]}-year-old` : `the people aged ${list(ages.map(String))}`);
const answerButton = (key, value, label) =>
  `<button class="choice" type="button" data-answer="${key}" data-value="${value}">${label}</button>`;

/** Medicaid, CHIP and Medicare checks. `size` is the tax household. */
function renderOtherCoverage(oc, size) {
  if (!oc) return "";
  const household = size === 1 ? "one person" : `a household of ${size}`;
  const denied = oc.answers.medicaidDenied;
  const programs = oc.medicaidAges.length > 0 || oc.childAges.length > 0;
  const nobodyPriced = oc.pricedAges.length === 0;
  const parts = [];

  if (programs && denied) {
    parts.push(notice(
      "Medicaid or CHIP said no",
      `This estimate includes ${people([...oc.medicaidAges, ...oc.childAges])} because you told us they were found ineligible.`,
      `<div class="choices">${answerButton("medicaidDenied", false, "Undo")}</div>`,
    ));
  } else if (programs) {
    const adults = oc.medicaidAges.length > 0
      ? `<p>In ${esc(oc.stateName)}, adults under 65 can generally get Medicaid with income up to about ${usd(oc.adultMedicaidIncome)} a year for ${household}. That range may include ${people(oc.medicaidAges)}.</p>`
      : "";
    const children = oc.childAges.length > 0
      ? `<p>In ${esc(oc.stateName)}, children under 19 can generally get Medicaid or CHIP with income up to about ${usd(oc.childMedicaidIncome)} a year for ${household}. That range may include ${people(oc.childAges)}.</p>`
      : "";
    const title = oc.medicaidAges.length > 0
      ? "You may qualify for Medicaid instead"
      : `Check CHIP or Medicaid for ${people(oc.childAges)}`;
    parts.push(`<div class="notice"><h3>${esc(title)}</h3>
      ${adults}${children}
      <p>People who can get Medicaid or CHIP generally can't get the premium tax credit, so we left them out of the estimate. Your state decides, using your current monthly income.</p>
      <p><a href="${MEDICAID_HELP}" rel="noopener">Find your state's Medicaid and CHIP office</a></p>
      <p>Already found ineligible because of income or immigration status? You can include them. Losing Medicaid for missing a work requirement does not open up the credit.</p>
      <div class="choices">${answerButton("medicaidDenied", true, "Medicaid or CHIP said no: include them")}</div>
    </div>`);
  }

  if (oc.medicareAges.length > 0) {
    parts.push(oc.answers.noFreeMedicare
      ? notice(
          "No premium-free Medicare",
          `This estimate includes ${people(oc.medicareAges)} because you told us they can't get Medicare Part A without paying a premium.`,
          `<div class="choices">${answerButton("noFreeMedicare", false, "Undo")}</div>`,
        )
      : `<div class="notice"><h3>Can ${people(oc.medicareAges)} get Medicare?</h3>
          <p>Most people can at 65. Once someone can get Medicare Part A without a premium, or has enrolled in it, they can't get the premium tax credit. We left ${people(oc.medicareAges)} out of the estimate.</p>
          <p><a href="${MEDICARE_HELP}" rel="noopener">HealthCare.gov: Medicare and the Marketplace</a></p>
          <div class="choices">${answerButton("noFreeMedicare", true, "They can't, or would have to pay for Part A: include them")}</div>
        </div>`);
  }

  const leftOut = (programs && !denied) || (oc.medicareAges.length > 0 && !oc.answers.noFreeMedicare);
  if (leftOut && !nobodyPriced) {
    parts.push(`<p class="hint">The estimate below covers ${people(oc.pricedAges)}.</p>`);
  } else if (nobodyPriced) {
    parts.push('<p class="hint">No credit is shown because everyone listed may have other coverage.</p>');
  }
  return parts.join("");
}

function renderUnavailable(u, size) {
  const other = renderOtherCoverage(u.otherCoverage, size);
  return u.reason === "other-coverage" ? other : other + renderReason(u);
}

function renderReason(u) {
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
      return notice("Local premium unavailable", esc(u.message),
        '<p><a href="https://www.healthcare.gov/marketplace-in-your-state/">Find your Marketplace</a></p>');
    case "unknown-zip":
      return notice("We don't recognise that ZIP code", esc(u.message));
    default:
      return notice(
        "We don't have verified data for this yet",
        `${esc(u.message)} We would rather show you nothing than a number we can't stand behind &mdash; with the repayment caps repealed, a wrong estimate is now your liability, not ours.`,
      );
  }
}

function renderMagiBuffer(cutoff) {
  if (!Number.isSafeInteger(cutoff) || cutoff <= 0) return "";
  const windowCents = 500_000;
  return `<section class="magi-buffer" data-range="near" aria-labelledby="magi-buffer-title">
    <h3 id="magi-buffer-title">MAGI cliff buffer</h3>
    <label for="magi-buffer">Illustrative annual MAGI</label>
    <input id="magi-buffer" type="range" min="${Math.max(0, cutoff - windowCents)}"
      max="${cutoff + windowCents}" step="100" value="${cutoff}" data-cutoff="${cutoff}"
      aria-describedby="magi-buffer-note" aria-valuetext="${usd(cutoff)}, at the upper income threshold">
    <output id="magi-buffer-value" for="magi-buffer" aria-live="polite">${usd(cutoff)} · At the upper income threshold</output>
    <p id="magi-buffer-note">Compare an income with the upper federal limit for this household and year. The slider does not change your estimate or determine eligibility.</p>
  </section>`;
}

function renderResult(d, size) {
  const r = d.result;
  const { ptc, cliff, csr, benchmark } = r;

  const over = ptc.ineligibilityReason === "income-above-400-percent";
  const live = cliff.cliffIsLive;
  const tone = live && over ? "over" : live && ptc.eligible ? "live" : "";
  const fadeOut = usd(cliff.subsidyExitIncome ?? 0);
  // Below this income the credit stops or Medicaid may apply instead.
  const floor = usd(Math.max(ptc.fpl.fplAmount, r.otherCoverage?.adultMedicaidIncome ?? 0));

  let headline;
  if (ptc.ineligibilityReason === "income-below-minimum") {
    headline = `<h3>Below the usual federal income range</h3><p>Your Marketplace can check Medicaid and any special eligibility rules that apply to your household.</p>`;
  } else if (over && live) {
    headline = `
      <p class="big">${usd(cliff.cliffCost, { cents: true })} a year.</p>
      <p>That is what you are currently giving up. Your income is
      ${usd(-cliff.headroom, { cents: true })} above the
      ${usd(cliff.cliffIncome)} cutoff, and above that line the credit is not
      reduced &mdash; it is zero. Deductible HSA, traditional IRA, SEP-IRA and solo
      401(k) contributions all reduce the income figure this test uses.</p>`;
  } else if (live) {
    headline = `
      <p class="big">${usd(cliff.headroom)} of headroom.</p>
      <p>You can take on that much more income before your subsidy disappears.
      Crossing ${usd(cliff.cliffIncome)} by a single cent costs you
      ${usd(cliff.cliffCost, { cents: true })} a year. Capital gains, Roth
      conversions and year-end bonuses all count toward it.</p>`;
  } else if (ptc.monthlyPtc > 0) {
    headline = `
      <p class="big">${usd(ptc.monthlyPtc, { cents: true })} a month, with no sudden cutoff.</p>
      <p>Your estimated credit shrinks a little as income rises and reaches zero
      at about ${fadeOut}, before the ${usd(cliff.cliffIncome)} federal limit.
      It works the other way too: a lower income means a larger credit,
      as long as it stays above about ${floor}.</p>`;
  } else {
    headline = `
      <p class="big">No credit at this income.</p>
      <p>Based on local premiums, your credit would fade out gradually and reach
      zero at about ${fadeOut}. ${over
        ? `Your income is also above the ${usd(cliff.cliffIncome)} federal limit, but crossing that limit did not cost you anything.`
        : `That is before the ${usd(cliff.cliffIncome)} federal limit, so there is no sudden cutoff.`}
      Below about ${fadeOut}, a credit starts and grows as income falls,
      down to about ${floor}.</p>`;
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
    ${renderOtherCoverage(r.otherCoverage, size)}
    <div class="headline ${tone ? `headline--${tone}` : ""}">${headline}</div>
    <dl class="grid">
      <div class="cell"><dt>Benchmark plan</dt><dd>${usd(benchmark.monthlySlcsp, { cents: true })}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>Benchmark after estimated credit</dt><dd>${usd(benchmark.monthlySlcsp - ptc.monthlyPtc, { cents: true })}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>Estimated credit</dt><dd>${usd(ptc.monthlyPtc, { cents: true })}<span class="hint">/mo</span></dd></div>
      <div class="cell"><dt>% of poverty line</dt><dd>${ptc.fpl.form8962Percent > 400 ? "over 400" : ptc.fpl.form8962Percent}%</dd></div>
      ${ptc.monthlyPtc > 0
        ? `<div class="cell"><dt>Your share of income</dt><dd>${(ptc.applicablePercentage / 100).toFixed(2)}%</dd></div>`
        : `<div class="cell"><dt>Federal income limit</dt><dd>${usd(cliff.cliffIncome)}</dd></div>`}
      <div class="cell"><dt>Cost-sharing level</dt><dd>${esc(csr.variant.replace("csr-", "").replace("-", " "))}</dd></div>
    </dl>
    ${live ? renderMagiBuffer(cliff.cliffIncome) : ""}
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
  return notice(`Your income is ${lead} the ${data.planYear} federal income range`,
    `For this household, the range is ${range}, including both endpoints. ${details.join(" ")}`);
}

async function submit(event) {
  event?.preventDefault();
  err.textContent = "";
  const incomeOnly = event?.submitter?.id === "check-limits";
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
    ...answers,
  };

  try {
    const incomeBody = {
      planYear: body.planYear, region: $("region").value, income: body.income, householdSize: body.householdSize,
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
      out.innerHTML = `${renderIncomeCheck(data)}${renderMagiBuffer(data.maximumIncome)}<p class="disclaimer">${esc(data.disclaimer)}</p>`;
    } else if (data.ok) {
      out.innerHTML = renderResult(data, body.householdSize);
      renderProvenance(data);
    } else if (data.unavailable) {
      out.innerHTML = renderUnavailable(data.unavailable, body.householdSize);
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
    go.textContent = "Find my dropoff point";
  }
}

form.addEventListener("submit", submit);
$("income-check").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.isComposing && event.target.matches("input")) {
    event.preventDefault();
    if (!$("check-limits").disabled) form.requestSubmit($("check-limits"));
  }
});

// County disambiguation: re-run the estimate pinned to the chosen county.
out.addEventListener("click", async (event) => {
  const answer = event.target.closest("[data-answer]");
  if (answer) {
    answers = { ...answers, [answer.dataset.answer]: answer.dataset.value === "true" };
    await submit();
    // The button just pressed is gone, so keep keyboard users at the result.
    out.tabIndex = -1;
    out.focus({ preventScroll: true });
    return;
  }
  const button = event.target.closest("[data-fips]");
  if (!button) return;
  $("countyFips").value = button.dataset.fips;
  void submit();
});

// Answers about other coverage belong to the household they were given for.
form.addEventListener("input", () => {
  answers = { ...NO_ANSWERS };
});

// A fresh ZIP invalidates any previously chosen county.
$("zip").addEventListener("input", () => {
  $("countyFips").value = "";
});

out.addEventListener("input", (event) => {
  const slider = event.target;
  if (slider.id !== "magi-buffer") return;
  const delta = slider.valueAsNumber - Number(slider.dataset.cutoff);
  const difference = usd(Math.abs(delta));
  const status = delta === 0 ? "At the upper income threshold"
    : delta > 0 ? `${difference} above the upper income threshold`
    : `${difference} below the upper income threshold`;
  slider.closest(".magi-buffer").dataset.range = delta > 0 ? "above" : delta > -100_000 ? "near" : "below";
  const valueText = `${usd(slider.valueAsNumber)} · ${status}`;
  $("magi-buffer-value").textContent = valueText;
  slider.setAttribute("aria-valuetext", valueText);
});
