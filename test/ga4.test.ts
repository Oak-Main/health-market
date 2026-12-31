import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

import { describe, expect, it } from "vitest";

const id = "G-J0DNS1H8NK";
const disabled = "ga-disable-" + id;
const key = "subsidydropoff:analytics-consent:v1";
const now = Date.UTC(2026, 11, 3);
const lifetime = 180 * 24 * 60 * 60 * 1000;
const read = (path: string) => readFileSync(new URL("../public/" + path, import.meta.url));
const source = read("ga4.js");
const assetPath = (name: string) => "/" + name + "?v=" + createHash("sha256").update(read(name)).digest("hex").slice(0, 16);
const preference = (analytics: string, updatedAt = now, version = 1) => JSON.stringify({ version, analytics, updatedAt });

describe("consent asset under the served CSP", () => {
  it.each(["index.html", "privacy.html", "terms.html", "contact.html"])("%s uses the current local assets", (file) => {
    const html = read(file).toString();
    expect(html.match(/<script\b[^>]*\/ga4\.js[^>]*>/g)).toEqual([
      '<script src="' + assetPath("ga4.js") + '" defer>',
    ]);
    expect(html).toContain('<link rel="stylesheet" href="' + assetPath("styles.css") + '">');
    expect(html).not.toMatch(/<script(?![^>]*\b(?:src=|type=["']application\/ld\+json["']))|\son[a-z]+=["']|\sstyle=["']/i);
    for (const [, jsonLd] of html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)) {
      expect(() => JSON.parse(jsonLd)).not.toThrow();
    }
    expect(html).not.toMatch(/googletagmanager\.com|static\.cloudflareinsights\.com/);
  });

  it("admits only the existing script and measurement origins", () => {
    const csp = read("_headers").toString().match(/^\s*Content-Security-Policy: (.+)$/m)?.[1];
    expect(csp?.split(";").map((part) => part.trim())).toEqual(expect.arrayContaining([
      "script-src 'self' https://www.googletagmanager.com https://static.cloudflareinsights.com",
      "style-src 'self'",
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://cloudflareinsights.com",
    ]));
  });
});

class Element extends EventTarget {
  attributes = new Map<string, string>();
  hidden = true;
  src = "";
  hasAttribute = (name: string) => this.attributes.has(name);
  setAttribute = (name: string, value: string) => this.attributes.set(name, value);
  contains = () => false;
  focus() {}
  click = () => this.dispatchEvent(new Event("click"));
}

function controller(
  initial?: string,
  storage = { readFails: false, writeFails: false },
  hostname = "preview.subsidydropoff.com",
) {
  const elements = {
    "analytics-consent": new Element(),
    "analytics-consent-title": new Element(),
    "cookie-settings": new Element(),
    "accept-analytics": new Element(),
    "reject-analytics": new Element(),
  };
  const loaders: Element[] = [];
  const cookieWrites: string[] = [];
  const window = Object.assign(new EventTarget(), { dataLayer: [] as IArguments[], [disabled]: false });
  let stored = initial ?? null;
  let time = now;
  const localStorage = {
    getItem(name: string) {
      expect(name).toBe(key);
      if (storage.readFails) throw Error("storage blocked");
      return stored;
    },
    setItem(name: string, value: string) {
      expect(name).toBe(key);
      if (storage.writeFails) throw Error("storage blocked");
      stored = value;
    },
    removeItem(name: string) {
      expect(name).toBe(key);
      stored = null;
    },
  };
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    getElementById: (element: keyof typeof elements) => elements[element],
    createElement: () => new Element(),
    head: { append: (loader: Element) => loaders.push(loader) },
  });
  Object.defineProperty(document, "cookie", {
    get: () => "_ga=legacy; _ga_J0DNS1H8NK=legacy; unrelated=keep",
    set: (cookie: string) => cookieWrites.push(cookie),
  });
  const context = createContext({
    Date: class extends Date { static now() { return time; } },
    window, document, localStorage,
    location: { hostname, pathname: "/privacy" },
  });
  const run = () => runInContext(source.toString(), context);
  run();
  return {
    run,
    loaders,
    cookieWrites,
    accept: elements["accept-analytics"].click,
    reject: elements["reject-analytics"].click,
    visible: () => !elements["analytics-consent"].hidden,
    disabled: () => window[disabled],
    commands: () => window.dataLayer.map((args) => Array.from(args)),
    stored: () => stored,
    complete: () => loaders[0].dispatchEvent(new Event("load")),
    setStorage(value: string | null, eventValue = value, eventKey: string | null = key) {
      stored = value;
      window.dispatchEvent(Object.assign(new Event("storage"), { key: eventKey, newValue: eventValue, storageArea: localStorage }));
    },
    foreground(at: number) {
      time = at;
      document.dispatchEvent(new Event("visibilitychange"));
    },
  };
}

describe("consent controller behavior", () => {
  it.each([
    undefined, "{", "null", "{}", "[]", preference("yes"), preference("granted", now + 1),
    preference("granted", now - lifetime), preference("granted", now, 0),
    JSON.stringify({ version: 1, analytics: "granted", updatedAt: String(now) }),
    JSON.stringify({ version: 1, analytics: "granted", updatedAt: now, extra: true }),
  ])("treats %s as unknown and removes only GA cookies", (value) => {
    const app = controller(value);
    expect(app.visible()).toBe(true);
    expect(app.disabled()).toBe(true);
    expect(app.loaders).toHaveLength(0);
    expect(app.commands()).toEqual([["consent", "default", {
      analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    }]]);
    expect(app.cookieWrites).toEqual(expect.arrayContaining([
      "_ga=; Max-Age=0; Path=/",
      "_ga_J0DNS1H8NK=; Max-Age=0; Path=/; Domain=subsidydropoff.com",
      "_ga=; Max-Age=0; Path=/privacy",
    ]));
    expect(app.cookieWrites.every((cookie) => /^_ga(?:_[^=]+)?=/.test(cookie))).toBe(true);
  });

  it("withdraws project-scoped Pages cookies without clearing unrelated domains", () => {
    const preview = "1234abcd.subsidy-dropoff.pages.dev";
    const app = controller(preference("granted"), undefined, preview);
    app.complete();
    expect(app.cookieWrites).toHaveLength(0);
    app.reject();
    expect(app.cookieWrites).toContain("_ga=; Max-Age=0; Path=/; Domain=subsidy-dropoff.pages.dev");
    expect(app.cookieWrites).not.toContain("_ga=; Max-Age=0; Path=/; Domain=pages.dev");
    expect(controller(undefined, undefined, "other-project.pages.dev").cookieWrites)
      .not.toContain("_ga=; Max-Age=0; Path=/; Domain=subsidy-dropoff.pages.dev");
  });

  it("keeps a persisted rejection disabled on the next document", () => {
    const app = controller();
    app.reject();
    const next = controller(app.stored() ?? undefined);
    expect(next.visible()).toBe(false);
    expect(next.loaders).toHaveLength(0);
    expect(next.disabled()).toBe(true);
  });

  it("initializes once after load, including across repeated execution and withdrawal/re-acceptance", () => {
    const app = controller();
    app.accept();
    app.accept();
    app.run();
    expect(app.loaders.map((loader) => loader.src)).toEqual(["https://www.googletagmanager.com/gtag/js?id=" + id]);
    expect(app.disabled()).toBe(true);
    expect(app.commands()).toHaveLength(1);
    app.complete();
    expect(app.commands().map(([type, arg]) => [type, type === "js" ? "<date>" : arg])).toEqual([
      ["consent", "default"], ["consent", "update"], ["js", "<date>"], ["config", id],
    ]);
    expect(app.disabled()).toBe(false);
    app.reject();
    expect(app.disabled()).toBe(true);
    expect(app.commands().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
    app.accept();
    expect(app.disabled()).toBe(false);
    expect(app.loaders).toHaveLength(1);
    expect(app.commands().filter(([type]) => type === "js" || type === "config")).toHaveLength(2);
  });

  it("does not initialize when rejection lands while the tag is loading", () => {
    const app = controller();
    app.accept();
    app.reject();
    app.complete();
    expect(app.commands()).toHaveLength(1);
    expect(app.disabled()).toBe(true);
  });

  it("re-reads storage over delayed events, handles clear/removal, and expires in the foreground", () => {
    const granted = preference("granted");
    const app = controller(granted);
    app.complete();
    app.setStorage(preference("denied"), granted);
    expect(app.disabled()).toBe(true);
    app.setStorage(granted);
    expect(app.disabled()).toBe(false);
    app.setStorage(null, null, null);
    expect(app.visible()).toBe(true);
    expect(app.disabled()).toBe(true);
    app.setStorage(granted);
    app.foreground(now + lifetime);
    expect(app.disabled()).toBe(true);
    expect(app.visible()).toBe(true);
  });

  it.each([
    { readFails: true, writeFails: false },
    { readFails: false, writeFails: true },
  ])("handles storage failure %j with a document-only choice", (storage) => {
    const app = controller(undefined, storage);
    expect(app.loaders).toHaveLength(0);
    app.accept();
    app.complete();
    expect(app.disabled()).toBe(false);
    expect(app.stored()).toBeNull();
    expect(controller(app.stored() ?? undefined).visible()).toBe(true);
    app.reject();
    expect(app.disabled()).toBe(true);
    expect(app.stored()).toBeNull();
  });
});
