// @vitest-environment node
// Records the legacy page's outputs. CI never writes goldens; record locally with
//   pnpm golden:record
import { describe, expect, it } from "vitest";
import {
  act,
  bootLegacy,
  bootSnapshot,
  copyFeedback,
  copyText,
  snapshot,
  tooltipTrace,
} from "./harness";
import { scenarios } from "./scenarios";

const golden = (name: string) => `../golden/legacy/${name}.json`;
const json = (x: unknown) => `${JSON.stringify(x, null, 1)}\n`;

describe("legacy golden master", () => {
  it("scenario names are unique", () => {
    const names = scenarios.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("boot DOM and tooltips", async () => {
    const page = bootLegacy();
    await expect(json(bootSnapshot(page))).toMatchFileSnapshot(golden("_boot"));
    expect(page.errors).toEqual([]);
  });

  it("tooltip behavior trace", async () => {
    const page = bootLegacy();
    await expect(json(await tooltipTrace(page))).toMatchFileSnapshot(golden("_tooltip-trace"));
    expect(page.errors).toEqual([]);
  }, 10_000);

  it("copy button feedback", async () => {
    const feedback = {
      accepted: await copyFeedback(bootLegacy()),
      blocked: await copyFeedback(bootLegacy({ clipboard: "reject" })),
    };
    await expect(json(feedback)).toMatchFileSnapshot(golden("_copy-feedback"));
  }, 10_000);

  it.each(scenarios.map((s) => [s.name, s] as const))(
    "%s",
    async (name, s) => {
      const page = bootLegacy(s.saved === undefined ? {} : { saved: s.saved });
      for (const a of s.actions) act(page, a);
      const snap = snapshot(page);
      const copied = await copyText(page);
      expect(page.errors).toEqual([]);
      await expect(json({ ...snap, copied })).toMatchFileSnapshot(golden(name));
    },
    30_000,
  ); // undo-depth redraws ~300 times
});
