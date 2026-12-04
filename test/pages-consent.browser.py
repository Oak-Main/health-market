"""Opt-in browser regressions. Run with Python Playwright + Chromium and local Wrangler Pages."""
import json
import os
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8788").rstrip("/")
COOKIE_ORIGIN = "https://preview.subsidydropoff.com"
KEY = "subsidydropoff:analytics-consent:v1"
ID = "G-J0DNS1H8NK"
DISABLED = "ga-disable-" + ID
GOOGLE = "https://www.googletagmanager.com/gtag/js?id=" + ID
COLLECT = "https://www.google-analytics.com/g/collect?tid=" + ID + "&en=page_view"
CF = "https://static.cloudflareinsights.com/beacon.min.js"
APEX = "subsidydropoff.com"

# Observe ordered gtag commands and make real browser cookies/requests, locally intercepted.
TAG = """
window.stubGoogleLoaded = true;
function processCommand([command, property]) {
  if (command !== "config" || property !== "%s" || window["%s"]) return;
  document.cookie = "_ga=host; Path=/";
  if (location.hostname.endsWith(".%s")) {
    document.cookie = "_ga=apex; Path=/; Domain=%s; Secure";
    document.cookie = "_ga_%s=apex; Path=/; Domain=%s; Secure";
  }
  navigator.sendBeacon("%s");
}
const data = window.dataLayer;
data.forEach(processCommand);
const push = data.push.bind(data);
data.push = (...commands) => {
  const length = push(...commands);
  commands.forEach(processCommand);
  return length;
};
""" % (ID, DISABLED, APEX, APEX, ID.removeprefix("G-"), APEX, COLLECT)

PAGES = {
    "/": ("Subsidy Dropoff — find the income where your ACA subsidy disappears", "Find the dollar that costs you everything."),
    "/privacy": ("Privacy Policy — Subsidy Dropoff", "Privacy Policy"),
    "/terms": ("Terms of Use — Subsidy Dropoff", "Terms of Use"),
    "/contact": ("Contact — Subsidy Dropoff", "Contact"),
}
INPUTS = ["zip", "planYear", "householdSize", "income", "ages", "countyFips", "region", "monthlyBenchmark"]


def receipt(name, **proof):
    print(json.dumps({"check": name, "result": "passed", **proof}), flush=True)


def open_browser_context(browser, *, viewport=None, google="stub", cloudflare=False, cookie_origin=False):
    ctx = browser.new_context(viewport=viewport, reduced_motion="reduce", service_workers="block")
    origin = COOKIE_ORIGIN if cookie_origin else BASE
    events = {"loaders": [], "measurement": [], "pending": [], "rum": [], "beacon": []}

    def intercept(route):
        request = route.request
        url = request.url
        parts = urlsplit(url)
        request_origin = f"{parts.scheme}://{parts.netloc}"
        if parts.netloc == "www.googletagmanager.com":
            events["loaders"].append(url)
            assert url == GOOGLE
            if google == "blocked":
                route.abort("blockedbyclient")
            elif google == "delay":
                events["pending"].append(route)
            else:
                route.fulfill(content_type="application/javascript", body=TAG)
        elif parts.netloc == "www.google-analytics.com":
            events["measurement"].append({"url": url, "method": request.method, "body": request.post_data})
            route.fulfill(status=204)
        elif url == CF and cloudflare:
            events["beacon"].append(url)
            route.fulfill(content_type="application/javascript", body='navigator.sendBeacon("/cdn-cgi/rum", "synthetic")')
        elif request_origin == origin and parts.path == "/cdn-cgi/rum" and cloudflare:
            events["rum"].append(request.method)
            route.fulfill(status=204)
        elif request_origin == origin:
            if not cookie_origin and not (cloudflare and request.resource_type == "document"):
                route.continue_()
                return
            response = route.fetch(url=BASE + parts.path + ("?" + parts.query if parts.query else ""), max_redirects=0)
            if cloudflare and request.resource_type == "document":
                html = response.text().replace("</body>", f'<script defer src="{CF}"></script></body>')
                route.fulfill(response=response, body=html)
            else:
                route.fulfill(response=response)
        else:
            route.abort()

    ctx.route("**/*", intercept)
    return ctx, events, origin


def open_page(ctx, origin, path="/"):
    page = ctx.new_page()
    response = page.goto(origin + path, wait_until="load")
    assert response and response.status == 200, path
    assert "script-src 'self' https://www.googletagmanager.com https://static.cloudflareinsights.com" in response.headers["content-security-policy"]
    return page


def commands(page):
    return page.evaluate("dataLayer.map(command => Array.from(command))")


def ga_cookies(ctx):
    return [c for c in ctx.cookies() if c["name"] == "_ga" or c["name"].startswith("_ga_")]


def no_google(ctx, events, page):
    assert not events["loaders"] and not events["measurement"] and not ga_cookies(ctx)
    assert [c[:2] for c in commands(page)] == [["consent", "default"]]
    assert page.evaluate("key => window[key]", DISABLED)


def settings(page):
    page.locator("#cookie-settings").click()
    expect(page.locator("#analytics-consent-title")).to_be_focused()


def quote(page, fill=False):
    if fill:
        for field, value in {"zip": "99501", "householdSize": "1", "ages": "40", "income": "46000"}.items():
            page.locator("#" + field).fill(value)
        page.locator("#countyFips").evaluate("(el) => { el.value = '02020'; }")
    with page.expect_response(lambda res: res.url.endswith("/api/estimate")) as observed:
        page.locator("#go").click()
    response = observed.value
    assert response.status == 200
    result = response.json()["result"]
    assert result["benchmark"]["monthlySlcsp"] == 129893
    assert result["benchmark"]["slcspPlanId"] == "38344AK1100002"
    expect(page.locator("#out")).to_contain_text("$1,298.93")
    return page.locator("#out").inner_html(), result


def route_and_layout(browser):
    for path, (title, heading) in PAGES.items():
        ctx, events, origin = open_browser_context(browser)
        page = open_page(ctx, origin, path)
        expect(page).to_have_title(title)
        expect(page.locator("h1")).to_have_text(heading)
        expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://" + APEX + path)
        expect(page.locator("#analytics-consent")).to_be_visible()
        for link in ["/privacy", "/terms", "/contact"]:
            expect(page.locator(f'footer nav a[href="{link}"]')).to_be_visible()
        no_google(ctx, events, page)
        assert page.evaluate("document.activeElement.tagName") == "BODY"
        if path != "/":
            assert page.locator("form").count() == 0
        receipt("fresh direct route", path=path, status=200, title=title, heading=heading, google_requests=0, ga_cookies=0)
        ctx.close()
    for width, height in [(390, 844), (1440, 900)]:
        ctx, _, origin = open_browser_context(browser, viewport={"width": width, "height": height})
        page = open_page(ctx, origin)
        panel = page.locator("#analytics-consent")
        assert panel.bounding_box()["y"] + panel.bounding_box()["height"] <= height
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert page.evaluate("""() => {
          const panel = document.querySelector('#analytics-consent').getBoundingClientRect();
          return ['#zip', '#go', '#out', 'footer nav', 'header nav'].every(selector => {
            const el = document.querySelector(selector);
            const rect = el.getBoundingClientRect();
            return rect.bottom <= panel.top || rect.top >= panel.bottom;
          });
        }""")
        css = "(b) => [b.type, b.form === null, b.offsetWidth, b.offsetHeight, getComputedStyle(b).backgroundColor, getComputedStyle(b).fontWeight]"
        accept = page.locator("#accept-analytics")
        reject = page.locator("#reject-analytics")
        assert accept.evaluate(css) == reject.evaluate(css)
        assert accept.evaluate(css)[:2] == ["button", True]
        for _ in range(3):
            page.keyboard.press("Tab")
        expect(accept).to_be_focused()
        page.keyboard.press("Tab")
        expect(reject).to_be_focused()
        page.keyboard.press("Enter")
        expect(panel).to_be_hidden()
        expect(page.locator("main")).to_be_focused()
        page.locator("#cookie-settings").focus()
        page.keyboard.press("Enter")
        expect(page.locator("#analytics-consent-title")).to_be_focused()
        page.keyboard.press("Escape")
        expect(page.locator("#cookie-settings")).to_be_focused()
        expect(panel).to_be_hidden()
        assert page.locator("#cookie-settings").get_attribute("aria-expanded") == "false"
        page.evaluate("""() => {
          const inline = document.createElement('script');
          inline.textContent = 'window.inlineProbeRan = true;';
          document.head.append(inline);
        }""")
        assert not page.evaluate("Boolean(window.inlineProbeRan)")
        receipt("layout, keyboard and CSP", viewport=[width, height], button_style=accept.evaluate(css)[4:], inline_probe_blocked=True)
        ctx.close()


def acceptance_and_withdrawal(browser):
    ctx, events, origin = open_browser_context(browser, cookie_origin=True)
    ctx.add_cookies([
        {"name": "_ga", "value": "legacy-host", "url": origin},
        {"name": "_ga_J0DNS1H8NK", "value": "legacy-apex", "domain": "." + APEX, "path": "/", "secure": True},
        {"name": "other", "value": "keep", "url": origin},
    ])
    assert len(ga_cookies(ctx)) == 2
    page = open_page(ctx, origin)
    no_google(ctx, events, page)
    assert any(c["name"] == "other" for c in ctx.cookies())
    original = quote(page, fill=True)
    page.locator("#reject-analytics").click()
    no_google(ctx, events, page)
    assert quote(page) == original
    settings(page)
    with page.expect_response(COLLECT) as observed:
        page.locator("#accept-analytics").click()
        page.locator("#accept-analytics").evaluate("(button) => button.click()")
    assert observed.value.status == 204
    accepted = ga_cookies(ctx)
    assert sorted((c["name"], c["domain"], c["path"]) for c in accepted) == [
        ("_ga", ".subsidydropoff.com", "/"), ("_ga", "preview.subsidydropoff.com", "/"),
        ("_ga_J0DNS1H8NK", ".subsidydropoff.com", "/"),
    ]
    assert quote(page) == original
    settings(page)
    form_values = page.evaluate("(ids) => ids.map(id => document.getElementById(id).value)", INPUTS)
    page.locator("#reject-analytics").click()
    assert page.url == origin + "/"
    assert page.evaluate("(ids) => ids.map(id => document.getElementById(id).value)", INPUTS) == form_values
    assert page.locator("#out").inner_html() == original[0]
    assert not ga_cookies(ctx) and any(c["name"] == "other" for c in ctx.cookies())
    expect(page.locator("#cookie-settings")).to_be_focused()
    assert quote(page) == original
    assert page.evaluate("key => window[key]", DISABLED)
    settings(page)
    page.locator("#accept-analytics").click()
    controller_path = page.locator('script[src^="/ga4.js?"]').get_attribute("src")
    with page.expect_response(lambda res: res.url.endswith(controller_path)):
        page.add_script_tag(url=origin + controller_path)
    assert quote(page) == original  # independent activity after re-accept
    assert events["loaders"] == [GOOGLE]
    assert events["measurement"] == [{"url": COLLECT, "method": "POST", "body": None}]
    allowed = {"default": {"analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"},
               "update": {"analytics_storage"}}
    for command in commands(page):
        if command[0] == "consent":
            assert set(command[2]) == allowed[command[1]]
        else:
            assert (command[0] == "js" and len(command) == 2) or command == ["config", ID]
    assert [c[0] for c in commands(page)].count("config") == 1
    receipt("stub accept, duplicate execution, withdrawal and re-accept",
            benchmark_cents=129893, plan_id="38344AK1100002", parity=["unknown", "rejected", "granted", "withdrawn", "re-accepted"],
            loaders=events["loaders"], measurements=events["measurement"], accepted_cookies=[
                {"name": c["name"], "domain": c["domain"], "path": c["path"]} for c in accepted],
            fresh_legacy_cleanup=True, withdrawal_kept_form_and_results=True, withdrawal_cleared_ga=True)
    ctx.close()


def pending_and_blocked(browser):
    ctx, events, origin = open_browser_context(browser, google="delay")
    page = open_page(ctx, origin)
    with page.expect_request(GOOGLE):
        page.locator("#accept-analytics").click()
    settings(page)
    page.locator("#reject-analytics").click()
    with page.expect_response(GOOGLE):
        events["pending"][0].fulfill(content_type="application/javascript", body=TAG)
    page.wait_for_function("window.stubGoogleLoaded")
    assert page.evaluate("key => window[key]", DISABLED)
    assert [c[0] for c in commands(page)] == ["consent"]
    assert not events["measurement"] and not ga_cookies(ctx)
    page.reload(wait_until="load")
    expect(page.locator("#analytics-consent")).to_be_hidden()
    page.locator('footer a[href="/privacy"]').click()
    expect(page.locator("#analytics-consent")).to_be_hidden()
    assert len(events["loaders"]) == 1 and not events["measurement"]
    receipt("delayed tag withdrawn before response, then reload and policy navigation", loaders=1, configurations=0, measurements=0)
    ctx.close()

    ctx, events, origin = open_browser_context(browser, google="blocked")
    page = open_page(ctx, origin)
    with page.expect_event("requestfailed", predicate=lambda req: req.url == GOOGLE):
        page.locator("#accept-analytics").click()
    quote(page, fill=True)
    settings(page)
    page.locator("#accept-analytics").click()
    page.locator('footer a[href="/contact"]').click()
    expect(page.locator("h1")).to_have_text("Contact")
    page.wait_for_load_state()
    assert len(events["loaders"]) == 2 and not events["measurement"]
    receipt("blocked Google, calculator and contact remain usable", loader_attempts_per_document=1, measurements=0)
    ctx.close()


def cross_tab_and_cloudflare(browser):
    ctx, events, origin = open_browser_context(browser)
    first = open_page(ctx, origin)
    second = open_page(ctx, origin, "/terms")
    with first.expect_response(COLLECT), second.expect_response(COLLECT):
        first.locator("#accept-analytics").click()
    settings(second)
    second.locator("#reject-analytics").click()
    first.wait_for_function("(flag) => window[flag]", arg=DISABLED)
    assert not ga_cookies(ctx)
    second.evaluate("(key) => localStorage.removeItem(key)", KEY)
    expect(first.locator("#analytics-consent")).to_be_visible()
    assert len(events["measurement"]) == 2
    receipt("real browser storage events", prior_grant_pages=2, cross_tab_reject_and_remove=True, new_measurements=0)
    ctx.close()

    ctx, events, origin = open_browser_context(browser, cloudflare=True)
    page = open_page(ctx, origin)
    expect(page.locator('script[src="' + CF + '"]')).to_have_count(1)
    assert events["beacon"] == [CF] and events["rum"] == ["POST"]
    no_google(ctx, events, page)
    receipt("simulated edge beacon remains independent of Google", cloudflare_loaders=1, rum_methods=["POST"])
    ctx.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"))
    print(json.dumps({"browser": browser.version, "runtime": BASE, "google": "intercepted; no third-party Google traffic"}), flush=True)
    route_and_layout(browser)
    acceptance_and_withdrawal(browser)
    pending_and_blocked(browser)
    cross_tab_and_cloudflare(browser)
    browser.close()
