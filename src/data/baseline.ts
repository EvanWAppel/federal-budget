// Fiscal 2026 starting point, $ billions. Ported verbatim from the legacy page; Evan
// verifies figures against the primary sources (D-004). Don't "correct" them here.

/** Outlays. */
export const SP = 7395.8;
/** Revenue. */
export const RV = 5403.3;
export const DEF = SP - RV;
export const GDP = 32100;
/** The "deficit of 3% of GDP" goal. */
export const GOAL_3PCT = 963;

/** GDP scaling: 2026 ÷ 2029 projected, for tax options' fully phased-in year. */
export const K = 31902 / 36010;
/** GDP scaling: 2026 ÷ 2036, for benefit options' tenth year. */
export const K10 = 31902 / 46712;
/** GDP scaling for payroll rates from CBO's December 2020 estimates for 2026. */
export const K20 = 31902 / 26130;

/** Net interest, locked: owed on debt already issued. */
export const INTEREST = 1051.8;
/** Offsetting receipts netted out of "all other programs". No lever. */
export const OFFSETTING = 155;

export const REVENUE_PARTS = Object.freeze({
  incomeTax: 2845.5,
  payroll: 1754.3,
  corporate: 381.4,
  tariffs: 173.2,
  other: 248.9,
});

/** Programs drawn as their own bar segments. */
export const BIG: readonly string[] = Object.freeze(["ss", "mc", "nd", "md", "is", "va", "he"]);
/** Programs folded into "All other programs". */
export const SMALL: readonly string[] = Object.freeze(["tr", "ju", "ed", "fa", "sc", "ot"]);
