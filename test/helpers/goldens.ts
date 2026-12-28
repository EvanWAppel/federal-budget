// Reads recorded goldens and normalizes CSS the way the harness did (through jsdom's CSSOM),
// so model output can be compared with what the legacy page rendered.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { bootLegacy, type Snapshot } from "../oracle/harness";
import { root } from "./paths";

export type Golden = Snapshot & { copied: string };

export function golden(name: string): Golden {
  return JSON.parse(readFileSync(resolve(root, `test/golden/legacy/${name}.json`), "utf8"));
}

/** The legacy page as first rendered. The boot golden no longer keeps its markup (D-012). */
export function bootBody(): Document {
  return bootLegacy().document;
}

const probe = () => document.createElement("div");

/** A width as the CSSOM stores it, e.g. "calc(14.2214% - 2px)". */
export function cssWidth(value: string): string {
  const el = probe();
  el.style.width = value;
  return el.style.width;
}

/** A custom property as the CSSOM stores it. */
export function cssVar(name: string, value: string): string {
  const el = probe();
  el.style.setProperty(name, value);
  return el.style.getPropertyValue(name);
}

/** A lever note's innerHTML: escaped text, then ". " and the warning span if any. */
export function noteHtml(text: string, warn: string | null): string {
  const el = probe();
  el.textContent = text;
  if (warn !== null) {
    const w = document.createElement("span");
    w.className = "warn";
    w.textContent = warn;
    if (el.textContent) el.append(". ");
    el.append(w);
  }
  return el.innerHTML;
}
