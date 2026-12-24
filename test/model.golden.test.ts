// The model must reproduce every recorded legacy scenario, field for field (D-002).
import { describe, expect, it } from "vitest";
import { lever } from "../src/data/levers";
import { presets } from "../src/data/presets";
import { type Action, boot, copyText, panels, reduce, type State, view } from "../src/model";
import { bootBody, cssVar, cssWidth, golden, noteHtml } from "./helpers/goldens";
import type { Action as PageAction } from "./oracle/harness";
import { scenarios } from "./oracle/scenarios";

/** What the page's event handlers receive for one harness action. */
function translate(s: State, a: PageAction): Action[] {
  switch (a.kind) {
    case "set": {
      const l = lever(a.id);
      let value: number;
      if (typeof a.to === "number") value = a.to;
      else if (l.control === "select")
        value = a.to === "min" ? 0 : a.to === "max" ? l.opts.length - 1 : 1;
      // jsdom (like a browser) clamps a range value to its max, so a nudge can't overshoot.
      else
        value =
          a.to === "min"
            ? l.min
            : a.to === "max"
              ? l.max
              : Math.min(l.max, (s.v[a.id] ?? l.z) + l.step);
      return [
        { type: "input", id: a.id, value },
        { type: "release", id: a.id },
      ];
    }
    case "drag":
      return [{ type: "input", id: a.id, value: a.to }];
    case "release":
      return [{ type: "release", id: a.id }];
    case "toggle":
      return [
        { type: "input", id: a.id, value: s.v[a.id] ? 0 : 1 },
        { type: "release", id: a.id },
      ];
    case "preset":
      return [{ type: "preset", index: a.index }];
    case "goal":
      return [{ type: "goal", goal: a.value }];
    case "undo":
      return [{ type: "undo" }];
    case "reset":
      return [{ type: "reset" }];
  }
}

const GOAL_LABEL: Record<number, string> = { 0: "Balanced budget", 963: "Deficit of 3% of GDP" };

describe("model reproduces every legacy scenario", () => {
  it.each(scenarios.map((s) => [s.name, s] as const))("%s", (name, sc) => {
    let s = boot(sc.saved ?? null);
    for (const a of sc.actions) for (const m of translate(s, a)) s = reduce(s, m);
    const g = golden(name);
    const out = view(s);

    expect({ v: s.v, goal: s.goal }).toEqual(g.state);
    expect(out.headline).toBe(g.headline);
    expect(cssWidth(out.meter)).toBe(g.meter);
    expect(out.split).toBe(g.split);
    expect([out.spendingTotal, out.revenueTotal]).toEqual([g.spendingTotal, g.revenueTotal]);

    const bar = (segs: typeof out.spendingBar) =>
      segs.map((x) => ({ ...x, width: cssWidth(x.width) }));
    const strip = (segs: typeof g.spendingBar) => segs.map(({ tip: _, ...rest }) => rest);
    expect(bar(out.spendingBar)).toEqual(strip(g.spendingBar));
    expect(bar(out.revenueBar)).toEqual(strip(g.revenueBar));

    for (const [id, gl] of Object.entries(g.levers)) {
      const lv = out.levers[id];
      expect(lv, id).toBeDefined();
      if (!lv) continue;
      expect(
        {
          shown: lv.shown,
          effect: lv.effect,
          note: noteHtml(lv.note, lv.warn),
          valueText: lv.valueText,
          fill: lv.fill === null ? "" : cssVar("--fill", lv.fill),
          checked: lv.checked,
          value: lv.value,
        },
        id,
      ).toEqual({
        shown: gl.shown,
        effect: gl.effect,
        note: gl.note,
        valueText: gl.valueText,
        fill: gl.fill,
        checked: gl.checked,
        value: gl.value,
      });
    }

    expect([GOAL_LABEL[out.goal]]).toEqual(g.goalsPressed);
    expect(out.presetsPressed.map((i) => presets[i]?.name)).toEqual(g.presetsPressed);
    expect(out.undoDisabled).toBe(g.undoDisabled);
    expect(copyText(s.v)).toBe(g.copied);
  });
});

describe("reference panels match the booted legacy page", () => {
  const body = bootBody();
  const p = panels();
  const rows = (id: string) =>
    [...body.querySelectorAll(`#${id} .hb`)].map((r) => {
      const [label, track, shown] = [...r.children] as HTMLElement[];
      return {
        label: label?.innerHTML,
        width: (track?.firstElementChild as HTMLElement | null)?.style.width,
        shown: shown?.textContent,
      };
    });
  const port = (rs: typeof p.eliminate) =>
    rs.map((r) => ({ label: r.label, width: cssWidth(r.width), shown: r.shown }));

  it("no single program is big enough", () => {
    expect(port(p.eliminate)).toEqual(rows("Z"));
  });

  it("benefit reforms start small", () => {
    expect(port(p.reforms)).toEqual(rows("Y"));
  });

  it("no single tax gets there easily", () => {
    const legacy = [...body.querySelectorAll("#A > div")].map((d) => [
      d.querySelector("dt")?.textContent,
      d.querySelector("dd")?.textContent,
    ]);
    expect(p.alone).toEqual(legacy);
  });
});
