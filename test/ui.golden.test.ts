// @vitest-environment node
// The TypeScript page must reproduce every legacy golden exactly (D-002, T-U05).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { bootTs } from "./helpers/bootTs";
import { root } from "./helpers/paths";
import {
  act,
  bootSnapshot,
  copyFeedback,
  copyText,
  snapshot,
  tooltipTrace,
} from "./oracle/harness";
import { scenarios } from "./oracle/scenarios";

const golden = (name: string) =>
  JSON.parse(readFileSync(resolve(root, `test/golden/legacy/${name}.json`), "utf8"));
const roundTrip = (x: unknown) => JSON.parse(JSON.stringify(x));

describe("TypeScript page matches the legacy goldens", () => {
  it("boot DOM and tooltips", async () => {
    const page = await bootTs();
    expect(page.errors).toEqual([]);
    expect(roundTrip(bootSnapshot(page))).toEqual(golden("_boot"));
  });

  it("tooltip behavior trace", async () => {
    const page = await bootTs();
    expect(roundTrip(await tooltipTrace(page))).toEqual(golden("_tooltip-trace"));
    expect(page.errors).toEqual([]);
  }, 10_000);

  it("copy button feedback", async () => {
    const feedback = {
      accepted: await copyFeedback(await bootTs()),
      blocked: await copyFeedback(await bootTs({ clipboard: "reject" })),
    };
    expect(feedback).toEqual(golden("_copy-feedback"));
  }, 10_000);

  it.each(scenarios.map((s) => [s.name, s] as const))(
    "%s",
    async (name, s) => {
      const page = await bootTs(s.saved === undefined ? {} : { saved: s.saved });
      for (const a of s.actions) act(page, a);
      const snap = snapshot(page);
      const copied = await copyText(page);
      expect(page.errors).toEqual([]);
      expect(roundTrip({ ...snap, copied })).toEqual(golden(name));
    },
    30_000,
  );
});
