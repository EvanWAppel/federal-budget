// @vitest-environment node
// Launch polish (G6): self-hosted fonts, social meta, favicon, strict headers.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { JSDOM } from "jsdom";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { root } from "./helpers/paths";

const SITE = "https://federal-budget.evanappel.me/";
let out: string;
let doc: Document;
let css: string;

beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), "fb-polish-"));
  await build({ root, logLevel: "silent", build: { outDir: out, emptyOutDir: true } });
  doc = new JSDOM(readFileSync(join(out, "index.html"), "utf8")).window.document;
  const cssFile = readdirSync(join(out, "assets")).find((f) => f.endsWith(".css")) ?? "";
  css = readFileSync(join(out, "assets", cssFile), "utf8");
}, 30_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

const meta = (sel: string) => doc.querySelector(`meta[${sel}]`)?.getAttribute("content");

describe("built page", () => {
  it("loads nothing from Google Fonts", () => {
    expect(doc.querySelector('link[href*="fonts.googleapis"]')).toBeNull();
    expect(css).not.toContain("fonts.googleapis");
    expect(css).not.toContain("fonts.gstatic");
  });

  it("self-hosts Archivo, IBM Plex Sans and IBM Plex Mono, and nothing else (D-014)", () => {
    const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];
    const of = (family: string) =>
      faces.filter((f) => new RegExp(`font-family:\\s*['"]?${family}['"]?;`).test(f));
    // Archivo is variable in weight and width, so the narrowed headings need no extra files.
    expect(of("Archivo Variable").some((f) => /font-stretch:\s*62% 125%/.test(f))).toBe(true);
    for (const family of ["IBM Plex Sans", "IBM Plex Mono"])
      for (const w of [400, 500, 600, 700])
        expect(
          of(family).some((f) => new RegExp(`font-weight:\\s*${w}`).test(f)),
          `${family} ${w}`,
        ).toBe(true);
    expect(css).not.toContain("Manrope");
    for (const f of faces) expect(f).toMatch(/url\(\/assets\/[^)]+\.woff2\)/);
    // data: URIs would break font-src 'self'.
    expect(css).not.toContain("data:");
  });

  it("has a description and social preview tags", () => {
    // The description is the page's own intro, so a figure change can't leave it stale.
    const intro = doc.querySelector("header p")?.textContent?.replace(/\s+/g, " ") ?? "";
    const description = meta('name="description"') ?? "";
    expect(description.length).toBeGreaterThan(40);
    expect(intro.startsWith(description)).toBe(true);
    expect(meta('property="og:description"')).toBe(description);
    expect(meta('property="og:title"')).toBe("Balance the federal budget");
    expect(meta('property="og:type"')).toBe("website");
    expect(meta('property="og:url"')).toBe(SITE);
    expect(meta('property="og:image"')).toBe(`${SITE}og.png`);
    expect(meta('property="og:image:width"')).toBe("1200");
    expect(meta('property="og:image:height"')).toBe("630");
    expect(meta('property="og:image:alt"')).toBeTruthy();
    expect(meta('name="twitter:card"')).toBe("summary_large_image");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(SITE);
  });

  it("has a favicon", () => {
    expect(doc.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe("/favicon.svg");
    expect(readFileSync(join(out, "favicon.svg"), "utf8")).toContain("<svg");
  });

  it("ships a 1200×630 PNG social image", () => {
    const png = readFileSync(join(out, "og.png"));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it("has no inline script or style a strict CSP would block", () => {
    for (const s of doc.querySelectorAll("script")) expect(s.getAttribute("src")).toMatch(/^\//);
    expect(doc.querySelectorAll("style")).toHaveLength(0);
    expect(doc.querySelectorAll("[style]")).toHaveLength(0);
    for (const l of doc.querySelectorAll("link[href]"))
      expect(l.getAttribute("href"), l.outerHTML).toMatch(
        /^(\/|https:\/\/federal-budget\.evanappel\.me\/)/,
      );
  });
});

/** Parse Cloudflare's _headers format: a path line, then indented "Name: value" lines. */
function parseHeaders(text: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;
  for (const line of text.split("\n")) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
    } else {
      const i = line.indexOf(":");
      if (!current || i < 0) throw new Error(`bad _headers line: ${line}`);
      current.set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
    }
  }
  return rules;
}

describe("_headers", () => {
  const rules = parseHeaders(readFileSync(resolve(root, "public/_headers"), "utf8"));
  const all = rules.get("/*");
  const csp = Object.fromEntries(
    (all?.get("content-security-policy") ?? "")
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((d) => d[0])
      .map(([k, ...v]) => [k, v]),
  );

  it("ships in the build output", () => {
    expect(readFileSync(join(out, "_headers"), "utf8")).toContain("Content-Security-Policy");
  });

  it("sets a strict CSP (D-006): self only, plus the analytics beacon", () => {
    expect(csp["default-src"]).toEqual(["'none'"]);
    expect(csp["script-src"]).toEqual(["'self'", "https://static.cloudflareinsights.com"]);
    expect(csp["style-src"]).toEqual(["'self'"]);
    expect(csp["font-src"]).toEqual(["'self'"]);
    expect(csp["img-src"]).toEqual(["'self'"]);
    // The auto-injected beacon reports to same-origin /cdn-cgi/rum (D-010).
    expect(csp["connect-src"]).toContain("'self'");
    expect(csp["base-uri"]).toEqual(["'none'"]);
    expect(csp["form-action"]).toEqual(["'none'"]);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    const flat = JSON.stringify(csp);
    expect(flat).not.toContain("unsafe-inline");
    expect(flat).not.toContain("unsafe-eval");
  });

  it("sets the standard hardening headers", () => {
    expect(all?.get("strict-transport-security")).toMatch(/max-age=\d{8,}/);
    expect(all?.get("x-content-type-options")).toBe("nosniff");
    expect(all?.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(all?.get("permissions-policy")).toBeTruthy();
    expect(all?.get("cross-origin-opener-policy")).toBe("same-origin");
  });

  it("caches hashed assets forever, and never blocks analytics injection", () => {
    expect(rules.get("/assets/*")?.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
    for (const [, h] of rules) expect(h.get("cache-control") ?? "").not.toContain("no-transform");
  });
});
