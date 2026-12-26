// @vitest-environment node
// The v2 stylesheet (D-012, D-013): both themes from one set of tokens, readable text in
// each, and the accessibility rules the legacy sheet had. Replaces the CSS parity test.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bootTs } from "./helpers/bootTs";
import { root } from "./helpers/paths";

let out: string;
let css: string;

beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), "fb-design-"));
  await build({ root, logLevel: "silent", build: { outDir: out, emptyOutDir: true } });
  const cssFile = readdirSync(join(out, "assets")).find((f) => f.endsWith(".css")) ?? "";
  css = readFileSync(join(out, "assets", cssFile), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
}, 30_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** Custom properties declared in the first plain `:root{…}` rule. */
function tokens(): Map<string, string> {
  const block = css.match(/(?:^|})\s*:root\s*{([^}]*)}/)?.[1] ?? "";
  const map = new Map<string, string>();
  for (const decl of block.split(";")) {
    const m = decl.match(/^\s*(--[\w-]+)\s*:\s*(.+?)\s*$/s);
    if (m?.[1] && m[2]) map.set(m[1], m[2]);
  }
  return map;
}

/** [light, dark] hex values of a token, following var() references. */
function pair(name: string, t = tokens()): [string, string] {
  const v = t.get(name);
  if (!v) throw new Error(`no token ${name}`);
  const ld = v.match(/^light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)$/i);
  if (ld?.[1] && ld[2]) return [ld[1], ld[2]];
  if (/^#[0-9a-f]{6}$/i.test(v)) return [v, v];
  const ref = v.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (ref) return pair(ref, t);
  throw new Error(`${name}: can't read ${v}`);
}

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("theme tokens", () => {
  it("prefers dark and supports light (D-013)", () => {
    expect(css).toMatch(/:root\s*{[^}]*color-scheme:\s*dark light/);
    // Attribute values may be quoted or not; Biome quotes them.
    expect(css).toMatch(/:root\[data-theme="?light"?\]\s*{\s*color-scheme:\s*light/);
    expect(css).toMatch(/:root\[data-theme="?dark"?\]\s*{\s*color-scheme:\s*dark/);
  });

  it.each([
    "--bg",
    "--panel",
    "--rule",
    "--line",
    "--seg",
    "--ink",
    "--soft",
    "--dim",
    "--amber-ink",
    "--cyan",
    "--cyan-ink",
  ])("%s has a light and a dark value", (name) => {
    expect(tokens().get(name)).toMatch(/^light-dark\(/);
  });

  it.each(["--ink", "--soft", "--dim", "--amber-ink", "--cyan-ink"])(
    "%s text passes 4.5:1 on the ground and on panels, in both themes",
    (name) => {
      const [fl, fd] = pair(name);
      for (const ground of ["--bg", "--panel"]) {
        const [gl, gd] = pair(ground);
        expect(contrast(fl, gl), `${name} on ${ground}, light`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(fd, gd), `${name} on ${ground}, dark`).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("dark text on the amber deficit block passes 4.5:1", () => {
    const [amber] = pair("--amber");
    const [onAmber] = pair("--on-amber");
    expect(contrast(onAmber, amber)).toBeGreaterThanOrEqual(4.5);
  });

  it("the headline readout is a dark inset in both themes", () => {
    const [l, d] = pair("--inset");
    expect(l).toBe(d);
    expect(contrast(pair("--amber")[0], l)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("marks and controls (WCAG 1.4.11, 3:1)", () => {
  const grounds = ["--bg", "--panel", "--moved"];
  it.each(["--amber-mark", "--switch-edge"])("%s stands out from every ground", (name) => {
    const [ml, md] = pair(name);
    for (const ground of grounds) {
      const [gl, gd] = pair(ground);
      expect(contrast(ml, gl), `${name} on ${ground}, light`).toBeGreaterThanOrEqual(3);
      expect(contrast(md, gd), `${name} on ${ground}, dark`).toBeGreaterThanOrEqual(3);
    }
  });

  it("an off switch's knob stands out from its track", () => {
    const [kl, kd] = pair("--knob-off");
    const [cl, cd] = pair("--cell");
    expect(contrast(kl, cl)).toBeGreaterThanOrEqual(3);
    expect(contrast(kd, cd)).toBeGreaterThanOrEqual(3);
  });

  it("uses the mark token, not the raw fill, for goal lines and widening faders", () => {
    expect(css).toMatch(/\.track\s*{[^}]*border-right:\s*2px solid var\(--amber-mark\)/);
    expect(css).toMatch(/\.meter::after\s*{[^}]*background:\s*var\(--amber-mark\)/);
    expect(css).toMatch(
      /data-widen\]\)\s*input\[type="?range"?\]\s*{[^}]*--ink:\s*var\(--amber-mark\)/,
    );
    expect(css).toMatch(
      /input\[type="?checkbox"?\]\s*{[^}]*border:\s*1px solid var\(--switch-edge\)/,
    );
  });

  it("draws the select arrow light enough to see on the dark inset", () => {
    const svg = readFileSync(join(root, "public/icons/chevron.svg"), "utf8");
    const stroke = svg.match(/stroke="(#[0-9a-f]{6})"/i)?.[1] ?? "";
    expect(contrast(stroke, pair("--inset")[0])).toBeGreaterThanOrEqual(3);
  });

  it("falls back to native controls in forced-colors mode", () => {
    const fc = css.match(/@media\s*\(forced-colors:\s*active\)\s*{([\s\S]*?})\s*}/)?.[1] ?? "";
    expect(fc).toMatch(/input\[type="?checkbox"?\][^{]*{[^}]*appearance:\s*auto/);
    expect(fc).toMatch(/input\[type="?range"?\][^{]*{[^}]*appearance:\s*auto/);
  });
});

describe("accessibility rules carried over from legacy", () => {
  it("turns off transitions and animations under reduced motion", () => {
    const rm = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*{([\s\S]*?})\s*}/)?.[1];
    expect(rm).toMatch(/transition:\s*none\s*!important/);
    expect(rm).toMatch(/animation:\s*none\s*!important/);
  });

  it("gives buttons, selects and sliders 44px targets on touch screens", () => {
    const coarse = css.match(/@media\s*\(pointer:\s*coarse\)\s*{([\s\S]*?})\s*}/)?.[1] ?? "";
    for (const sel of ["button", "select", 'input\\[type="?range"?\\]'])
      expect(coarse, sel).toMatch(new RegExp(`${sel}[^{]*{[^}]*(min-)?height:\\s*44px`));
  });

  it("shows a visible focus ring", () => {
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:\s*\d+px solid/);
  });

  it("hides a narrow segment's whole label, first line included", () => {
    expect(css).toMatch(/\.bar \.tiny::first-line\s*{[^}]*font-size:\s*0/);
  });

  it("keeps jump targets clear of the taller sticky scoreboard on small screens", () => {
    const small = css.match(/@media\s*\(max-width:\s*899px\)\s*{([\s\S]*?})\s*}/)?.[1] ?? "";
    const px = Number(small.match(/scroll-padding-top:\s*(\d+)px/)?.[1]);
    expect(px).toBeGreaterThanOrEqual(210);
  });

  it("keeps modern CSS through the build", () => {
    expect(css).toContain("light-dark(");
  });
});

describe("decoration (D-012)", () => {
  it("hides every decorative element from screen readers", async () => {
    const page = await bootTs();
    const deco = [...page.document.querySelectorAll("[data-deco]")];
    expect(deco.length).toBeGreaterThan(0);
    for (const el of deco) expect(el.getAttribute("aria-hidden"), el.outerHTML).toBe("true");
  });

  it("marks only decoration as decoration, so no real text drops out of the golden", async () => {
    const page = await bootTs();
    const texts = [...page.document.querySelectorAll("[data-deco]")].map((el) =>
      (el.textContent ?? "").replace(/\s+/g, ""),
    );
    expect(texts).toEqual(["Fiscal2026·Federalbudget", "0$1T$2T$3T$4T$5T$6T$7T", "01", "02", "03"]);
  });

  it("draws the spending scale from $1T to $7T", async () => {
    const page = await bootTs();
    const ticks = [...page.document.querySelectorAll(".scale span")].map((s) => s.textContent);
    expect(ticks).toEqual(["0", "$1T", "$2T", "$3T", "$4T", "$5T", "$6T", "$7T"]);
  });
});
