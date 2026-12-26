// @vitest-environment node
// Behaviour jsdom can't record from legacy, tested directly on the TypeScript page.
import { describe, expect, it } from "vitest";
import { boot, reduce, view } from "../src/model";
import { bootTs } from "./helpers/bootTs";
import { act } from "./oracle/harness";

describe("TypeScript page", () => {
  it("shows a term's tooltip on keyboard focus (:focus-visible)", async () => {
    const page = await bootTs();
    const w = page.window;
    const term = page.document.querySelector<HTMLElement>(".term");
    if (!term) throw new Error("no term");
    // jsdom never matches :focus-visible; pretend this focus came from the keyboard.
    const matches = w.Element.prototype.matches;
    w.Element.prototype.matches = function (this: Element, sel: string) {
      return sel === ":focus-visible" ? this === term : matches.call(this, sel);
    } as typeof matches;
    term.focus();
    const tip = page.document.getElementById("tip") as HTMLElement;
    expect(tip.hidden).toBe(false);
    expect(tip.querySelector("b")?.textContent).toBe("Fiscal year");
    page.document.querySelector<HTMLElement>("#reset")?.focus();
    expect(tip.hidden).toBe(true);
  });

  it("boots when localStorage is blocked from the start", async () => {
    const page = await bootTs({ storage: "blocked" });
    expect(page.errors).toEqual([]);
    expect(page.document.getElementById("big")?.textContent).not.toBe("");
  });

  it("still works when localStorage throws", async () => {
    const page = await bootTs();
    Object.defineProperty(page.window, "localStorage", {
      configurable: true,
      get() {
        throw new page.window.DOMException("denied", "SecurityError");
      },
    });
    act(page, { kind: "preset", index: 0 });
    expect(page.errors).toEqual([]);
    expect(page.document.getElementById("big")?.textContent).not.toBe("");
  });

  it("never writes inline style markup, so a strict CSP holds (D-006)", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { root } = await import("./helpers/paths");
    const dir = join(root, "src");
    const files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) =>
      f.endsWith(".ts"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(readFileSync(join(dir, f), "utf8"), f).not.toMatch(/style=/);
  });

  it("places the scale ticks from the model's scale (v2)", async () => {
    const page = await bootTs();
    const ticks = [...page.document.querySelectorAll<HTMLElement>(".scale span")];
    expect(ticks.map((t) => t.style.left)).toEqual(
      // Rounded the way jsdom's CSSOM stores percentages (4 decimals).
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${+((i * 1000 * 100) / 7395.8).toFixed(4)}%`),
    );
    // Taxes only lifts revenue past baseline outlays, so the scale (and every tick) shifts.
    act(page, { kind: "preset", index: 3 });
    const scale = view(reduce(boot(null), { type: "preset", index: 3 })).scale;
    expect(scale).toBeGreaterThan(7395.8);
    expect(ticks[1]?.style.left).toBe(`${+(100000 / scale).toFixed(4)}%`);
  });

  it("marks the readout when the goal is met (v2)", async () => {
    const page = await bootTs();
    const big = page.document.getElementById("big") as HTMLElement;
    expect(big.hasAttribute("data-met")).toBe(false);
    act(page, { kind: "preset", index: 0 });
    expect(big.hasAttribute("data-met")).toBe(true);
    act(page, { kind: "undo" });
    expect(big.hasAttribute("data-met")).toBe(false);
  });

  it("every in-page link lands on an element that exists", async () => {
    const page = await bootTs();
    const hrefs = [...page.document.querySelectorAll("a[href^='#']")].map((a) =>
      (a.getAttribute("href") ?? "").slice(1),
    );
    expect(hrefs.length).toBeGreaterThan(40);
    for (const id of hrefs) expect(page.document.getElementById(id), id).not.toBeNull();
  });
});
