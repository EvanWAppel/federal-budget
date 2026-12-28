// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  act,
  bootLegacy,
  bootPage,
  bootSnapshot,
  copyFeedback,
  copyText,
  snapshot,
  tooltipTrace,
} from "./harness";

describe("oracle harness on the legacy page", () => {
  it("boots without script errors and shows the starting gap", () => {
    const page = bootLegacy();
    expect(page.errors).toEqual([]);
    expect(snapshot(page).headline).toBe("$1.99 trillion short");
  });

  it("isolates saved plans between boots", () => {
    const a = bootLegacy();
    act(a, { kind: "preset", index: 0 });
    expect(snapshot(a).state.v.nd).not.toBe(0);
    // The page saves on every draw, boot included, so a fresh page holds the zero plan.
    const fresh = snapshot(bootLegacy());
    expect(fresh.state.v.nd).toBe(0);
    expect(fresh.presetsPressed).toEqual([]);
  });

  it("boots from a preloaded saved plan", () => {
    const page = bootLegacy({ saved: JSON.stringify({ v: { co: 28 }, goal: 963 }) });
    const s = snapshot(page);
    expect(s.state.goal).toBe(963);
    expect(s.state.v.co).toBe(28);
  });

  it("groups one drag into one undo step", () => {
    const page = bootLegacy();
    act(page, { kind: "drag", id: "nd", to: -10 });
    act(page, { kind: "drag", id: "nd", to: -20 });
    act(page, { kind: "release", id: "nd" });
    act(page, { kind: "set", id: "md", to: -5 });
    act(page, { kind: "undo" });
    expect(snapshot(page).state.v).toMatchObject({ nd: -20, md: 0 });
    act(page, { kind: "undo" });
    expect(snapshot(page).state.v).toMatchObject({ nd: 0 });
    expect(snapshot(page).undoDisabled).toBe(true);
  });

  it("captures lever, bar and button state", () => {
    const page = bootLegacy();
    act(page, { kind: "toggle", id: "fra" });
    const s = snapshot(page);
    expect(s.levers.fra?.checked).toBe(true);
    expect(s.levers.fra?.effect).not.toBe("");
    expect(s.spendingBar.length).toBeGreaterThan(0);
    expect(s.revenueBar.at(-1)?.t).toBe("def");
    expect(s.spendingBar.every((seg) => !seg.className.includes("tiny"))).toBe(true);
  });

  it("captures the copied plan text", async () => {
    const page = bootLegacy();
    act(page, { kind: "preset", index: 3 });
    const text = await copyText(page);
    expect(text.split("\n")[0]).toBe("My federal budget plan (fiscal 2026 dollars)");
  });

  it("captures the booted text, links and a tooltip for every term (D-012)", () => {
    const b = bootSnapshot(bootLegacy());
    expect(b.text).toContain("Tobalancethebudget,find$1.99trillionayear");
    expect(b.text).not.toMatch(/\s/);
    expect(b.links.length).toBeGreaterThan(40);
    expect(b.links).toContainEqual({ href: "#fn-1", text: "1" });
    expect(b.tooltips.length).toBeGreaterThan(40);
    for (const tip of b.tooltips) expect(tip.html).toContain("Sources:");
  });

  it("records the accessibility hooks on terms, segments and controls (D-012)", () => {
    const b = bootSnapshot(bootLegacy());
    expect(b.hooks).toContainEqual({
      key: "term:fy",
      role: "button",
      tabindex: "0",
      label: null,
      describedby: "tip",
      term: true,
    });
    expect(b.hooks).toContainEqual(
      expect.objectContaining({ key: "control:sr", label: "Social Security payroll tax" }),
    );
    expect(b.hooks).toContainEqual(expect.objectContaining({ key: "target:fn-1" }));
  });

  it("leaves scripts, the tooltip and decoration out of the booted text", () => {
    const b = bootSnapshot(
      bootPage(
        '<body><p>Real <span data-deco>01</span>words</p><div id="tip">Tip</div><script>1</script></body>',
      ),
    );
    expect(b.text).toBe("Realwords");
  });

  it("boots any HTML page and captures its uncaught errors", () => {
    const page = bootPage("<!DOCTYPE html><body><script>throw new Error('boom')</script></body>");
    expect(page.errors.join()).toContain("boom");
  });

  it("refuses off-step slider values a browser could not reach", () => {
    expect(() => act(bootLegacy(), { kind: "set", id: "sr", to: 12.5 })).toThrow(/step/);
  });

  it("records the warning markup in a lever's note", () => {
    const page = bootLegacy();
    act(page, { kind: "set", id: "co", to: "max" });
    expect(snapshot(page).levers.co?.note).toContain('<span class="warn">');
  });

  it("records the tooltip each bar segment opens, including new taxes", () => {
    const page = bootLegacy();
    act(page, { kind: "set", id: "vt", to: 5 });
    const nt = snapshot(page).revenueBar.find((seg) => seg.t === "nt");
    expect(nt?.tip).toContain("New taxes");
  });

  it("records the copy button's feedback and its reset", async () => {
    expect(await copyFeedback(bootLegacy())).toEqual({ during: "Copied", after: "Copy my plan" });
    const blocked = bootLegacy({ clipboard: "reject" });
    expect((await copyFeedback(blocked)).during).toBe("Copy was blocked");
  }, 10_000);

  it("traces tooltip hover, pin, keyboard and scroll behavior", async () => {
    const trace = await tooltipTrace(bootLegacy());
    const byStep = Object.fromEntries(trace.map((s) => [s.step, s.hidden]));
    expect(byStep).toMatchObject({
      "hover term": false,
      "hover away, after delay": true,
      "touch hover term": true,
      "click term, hover away, after delay": false,
      Escape: true,
      "Enter on term": false,
      scroll: true,
      "hover term then tip, after delay": false,
    });
  }, 10_000);
});
