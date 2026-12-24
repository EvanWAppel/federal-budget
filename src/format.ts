// Number formatting, ported verbatim from the legacy page. Amounts are $ billions.

/** Whole number with thousands separators, sign dropped. */
export const f = (n: number): string => Math.round(Math.abs(n)).toLocaleString("en-US");

/** Sign prefix: "+", "−" (U+2212) or nothing for zero. */
export const sg = (n: number): string => (n > 0 ? "+" : n < 0 ? "−" : "");

export const bn = (n: number): string => `$${f(n)} billion`;

/** Billions under $999.5B, otherwise trillions to 2 dp. */
export const tr = (n: number): string =>
  Math.abs(n) >= 999.5 ? `$${(Math.abs(n) / 1000).toFixed(2)} trillion` : bn(n);

/** Pick a word by sign: a for negative, b otherwise. */
export const ml = (v: number, a: string, b: string): string => (v < 0 ? a : b);

export const cash = (n: number): string => `$${f(n)}`;

/** Percent to at most 1 dp, trailing zero dropped. */
export const pc = (v: number): string => `${+v.toFixed(1)}%`;
