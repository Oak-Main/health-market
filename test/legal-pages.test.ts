import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// Pages serves these standalone documents by their extensionless routes.
const read = (p: string): string => readFileSync(new URL(`../public/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pages = {
  privacy: { file: "privacy.html", h1: "Privacy Policy" },
  terms: { file: "terms.html", h1: "Terms of Use" },
  contact: { file: "contact.html", h1: "Contact" },
} as const;
const disclaimer = read("index.html").match(/<p id="disclaimer">[\s\S]*?<\/p>/)?.[0];

describe("legal pages are real static pages", () => {
  it("keeps the top-level 404.html that disables the Pages SPA fallback", () => {
    expect(existsSync(new URL("../public/404.html", import.meta.url))).toBe(true);
  });

  for (const [route, { file, h1 }] of Object.entries(pages)) {
    describe(`/${route}`, () => {
      const html = read(file);

      it("is its own document, not the calculator shell", () => {
        expect(html).toContain(`<h1>${h1}</h1>`);
        expect(html).toContain(`<title>${h1} — Subsidy Dropoff</title>`);
        expect(html).toContain(`<link rel="canonical" href="https://subsidydropoff.com/${route}">`);
        expect(html).not.toMatch(/<form\b/);
        expect(html).not.toMatch(/\/app\.js/);
        expect(disclaimer).toBeDefined();
        expect(html).toContain(disclaimer);
      });

      it("uses the site stylesheet and the CSP-safe GA4 wiring, with no inline script", () => {
        expect(html).toMatch(/<link rel="stylesheet" href="\/styles\.css\?v=[a-f0-9]{16}">/);
        expect(html.match(/<script\b[^>]*>/g)).toEqual([
          expect.stringMatching(/^<script src="\/ga4\.js\?v=[a-f0-9]{16}" defer>$/),
          ...(route === "contact" ? [expect.stringMatching(/^<script src="\/contact\.js\?v=[a-f0-9]{16}" defer>$/)] : []),
        ]);
      });

      it("names the operator and contact, and provides footer navigation", () => {
        if (route !== "contact") {
          expect(html).toMatch(/Effective [A-Z][a-z]+ \d{1,2}, \d{4}\./);
          expect(html).toContain("operated by Oak and Main Developers LLC");
        }
        expect(html).toContain(
          "Oak and Main Developers LLC, 1223 Cleveland Ave, Suite 200, San Diego, CA 92103. Email: <a href=\"mailto:admin@oakandmain.dev\">admin@oakandmain.dev</a>.",
        );
        expect(html).toContain('<a href="/privacy">Privacy Policy</a>');
        expect(html).toContain('<a href="/terms">Terms of Use</a>');
        expect(html).toContain('<a href="/contact">Contact</a>');
        expect(html).toContain('id="cookie-settings" aria-controls="analytics-consent">Cookie settings</button>');
      });
    });
  }

  it("privacy separates optional Google cookies, Cloudflare Web Analytics and hosting/security", () => {
    const html = read("privacy.html");
    expect(html).toContain("<li>Google Analytics 4 (Google LLC)</li>");
    expect(html).toContain("<li>Cloudflare Web Analytics (Cloudflare, Inc.)</li>");
    const google = html.match(/<p>If you accept analytics,[^<]+/)?.[0];
    expect(google).toContain("first-party cookies (_ga and _ga_&lt;ID&gt;)");
    expect(google).toContain("refuse Google Analytics or withdraw consent at any time through Cookie settings");
    expect(google).not.toMatch(/without cookies|no cookies|deletes? historical/i);
    expect(html).toContain("Cloudflare Web Analytics measures aggregate visits and page performance without cookies");
    expect(html).toContain("our hosting and security provider (Cloudflare) processes technical data");
    expect(html).toContain(
      "This site does not use affiliate links and is not paid for any product or service it mentions. If that changes, this page will say so first and those links will be labelled.",
    );
  });

  it("terms carry the approved information-only and links text", () => {
    const html = read("terms.html");
    expect(html).toContain(
      "Everything on this site is general information, not professional, legal, financial, medical or safety advice. Check anything important with the original source or a qualified professional before you rely on it.",
    );
    expect(html).toContain(
      "We link to other sites for reference. We do not control them and are not responsible for their content or practices.",
    );
    expect(html).not.toMatch(/affiliate link/i);
  });

  it("lists each standalone route in the sitemap", () => {
    const sitemap = read("sitemap.xml");
    for (const route of Object.keys(pages)) {
      expect(sitemap).toContain(`<loc>https://subsidydropoff.com/${route}</loc>`);
    }
  });
});
