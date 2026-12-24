// @vitest-environment node
// Behaviour jsdom can't record from legacy, tested directly on the TypeScript page.
import { describe, expect, it } from "vitest";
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
});
