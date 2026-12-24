import { describe, expect, it } from "vitest";
import { definitions } from "../../src/data/definitions";
import { footnote, sources } from "../../src/data/sources";
import { legacyInternals } from "../helpers/legacyInternals";

const L = legacyInternals();

describe("sources", () => {
  it("match legacy verbatim, in footnote order", () => {
    expect(sources.map((s) => [s.key, s.publisher, s.title, s.url])).toEqual(L.src);
  });

  it("have unique keys numbered from 1", () => {
    expect(new Set(sources.map((s) => s.key)).size).toBe(sources.length);
    sources.forEach((s, i) => {
      expect(footnote(s.key)).toBe(i + 1);
    });
  });

  it("are all https", () => {
    for (const s of sources) expect(s.url, s.key).toMatch(/^https:\/\//);
  });

  it("throw on an unknown key", () => {
    expect(() => footnote("nope")).toThrow(/nope/);
  });
});

describe("definitions", () => {
  it("match legacy verbatim", () => {
    const ported = Object.fromEntries(
      Object.entries(definitions).map(([id, d]) => [id, [d.title, d.text, [...d.sources]]]),
    );
    expect(ported).toEqual(L.def);
  });

  it("cite only sources that exist", () => {
    for (const [id, d] of Object.entries(definitions))
      for (const k of d.sources) expect(() => footnote(k), `${id} cites ${k}`).not.toThrow();
  });
});
