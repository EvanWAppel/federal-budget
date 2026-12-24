// Evaluates a copy of the legacy script with one line appended that exposes its internal
// tables. legacy/index.html itself is never modified (D-002); the copy lives only in memory.
import { readFileSync } from "node:fs";
import { bootPage } from "../oracle/harness";
import { legacyPath } from "./paths";

type Fn = (v: number) => string;
export interface LegacyLever {
  id: string;
  name: string;
  min: number;
  max: number;
  step: number;
  z: number;
  per: number;
  fmt: Fn;
  say?: Fn;
  [k: string]: unknown;
}

export interface LegacyInternals {
  SP: number;
  RV: number;
  DEF: number;
  GDP: number;
  K: number;
  K10: number;
  K20: number;
  f: Fn;
  sg: Fn;
  bn: Fn;
  tr: Fn;
  cash: Fn;
  pc: Fn;
  ml: (v: number, a: string, b: string) => string;
  src: [string, string, string, string][];
  def: Record<string, [string, string, string[]]>;
  prog: LegacyLever[];
  pol: LegacyLever[];
  tax: LegacyLever[];
  rate: LegacyLever[];
  small: string[];
  presets: [string, Record<string, number>][];
  short: Record<string, string>;
}

const EXPOSE =
  "window.__legacy={SP,RV,DEF,GDP,K,K10,K20,f,sg,bn,tr,cash,pc,ml,src,def,prog,pol,tax,rate,small,presets,short};";

let cached: LegacyInternals | undefined;

export function legacyInternals(): LegacyInternals {
  if (cached) return cached;
  const html = readFileSync(legacyPath, "utf8");
  const end = html.lastIndexOf("}</script>");
  if (end < 0) throw new Error("legacy script no longer ends in a block; update the exposer");
  const page = bootPage(`${html.slice(0, end)}${EXPOSE}${html.slice(end)}`);
  if (page.errors.length) throw new Error(page.errors.join("\n"));
  cached = (page.window as unknown as { __legacy: LegacyInternals }).__legacy;
  return cached;
}
