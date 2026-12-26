# TASKS — federal-budget

`[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked.

All groups run **linear** (decided in the interview). There is one branch per group, a PR per
group, and a fresh-context review before each merge to `main`.

## G0 · Requirements
- [x] T-R01 PRD, TASKS and DECISIONS drafted from the interview; Evan confirmed 2026-12-23
- [x] T-R02 Switch `CLAUDE.md`/`AGENTS.md` toolchain rules from Python to TypeScript

## G1 · Scaffold
- [x] T-S01 Create public repo `EvanWAppel/federal-budget`, push, apply branch protection
- [x] T-S02 pnpm + Vite + strict TS + Vitest (jsdom) + Biome; scripts `dev build test lint typecheck`
- [x] T-S03 prek hooks: Biome, tsc, Vitest
- [x] T-S04 Move `site/index.html` → `legacy/index.html` (frozen oracle); drop Python ignores; set `project.toml` `[commands]` to pnpm
- [x] T-S05 GitHub Actions CI (lint, typecheck, test, build); make it a required status check on `main` (D-007)

## G2 · Oracle
- [x] T-O01 jsdom harness that loads `legacy/index.html`. Install stubs (ResizeObserver, `document.fonts`, clipboard) *before* the script runs. Use a fresh JSDOM with a real URL per scenario so localStorage doesn't leak, and fake timers for the copy feedback. Exclude the jsdom-only `tiny` class from comparisons, since `clientWidth` is always 0
- [x] T-O02 Scenario list: zero, 6 presets, every lever at min/max, both goals, undo/reset sequences. Also snapshot the static DOM after startup (definitions, superscripts, footnotes) and the tooltip HTML for every `data-t`
- [x] T-O03 Record goldens to `test/golden/*.json`; harness test asserts legacy page matches its own goldens

## G3 · Data (test-first)
- [x] T-D00 Move T-M01 here: `src/format.ts` first, since lever data carries format closures. Legacy internals exposed for exact cross-checks
- [x] T-D01 `src/data/sources.ts` + `definitions.ts`; tests: every cited key exists, footnote order preserved
- [x] T-D02 `src/data/levers.ts` (programs, policies, taxes, rate) + `baseline.ts`; tests: revenue parts sum to 5,403.3, bounds sane
- [x] T-D03 `src/data/presets.ts`; tests: presets reference real levers within bounds

## G4 · Model (test-first, against goldens)
- [x] T-M01 ~~`format.ts`~~ moved to T-D00
- [x] T-M02 `model.ts` lever effects: ch/gain/mul incl. policy × across-the-board and cap × SS rate
- [x] T-M03 Totals, bar segments with fit scaling, headline, meter, split text
- [x] T-M04 Reference panels (Z, Y, A) and copy-plan text
- [x] T-M05 Plan load/validate (no legacy migration, D-008 integer selects), undo stack + drag grouping as a pure reducer

## G5 · UI (test-first, against goldens)
- [x] T-U01 Port CSS verbatim; `index.html` shell
- [x] T-U02 Render lever rows, bars, scoreboard, reference panels, footnotes
- [x] T-U03 Events: inputs, presets, goals, undo (per-drag grouping), reset, copy, localStorage
- [x] T-U04 Tooltip: hover/focus/tap/pin, Esc, scroll-hide, positioning. Must match `_tooltip-trace` golden; focus-visible show is unit-tested (jsdom never matches `:focus-visible`)
- [x] T-U05 DOM golden test: TS build bundled to an inline IIFE, booted via `bootPage()`, reproduces every scenario (harness boot contract)
- [x] T-U06 CSS parity test: built CSS keeps every legacy rule, including `light-dark()`, coarse-pointer and reduced-motion; pin `build.cssTarget`

## G6 · Launch polish
- [x] T-P01 Self-host Manrope (@fontsource) and remove the Google Fonts `<link>` from `index.html`, or the strict CSP blocks it (PR #6 review)
- [x] T-P02 OG/Twitter meta, `og:image`, favicon
- [x] T-P03 `public/_headers`: strict CSP (no `'unsafe-inline'`, D-006; `script-src` adds `https://static.cloudflareinsights.com`; the auto-injected beacon reports to same-origin `/cdn-cgi/rum`, so `connect-src 'self'`), HSTS, nosniff, referrer, frame-ancestors

## G7 · Deploy
- [x] T-L01 Worker `federal-budget` deploys `main` via Workers Builds (D-010). Root cause of the failed builds: npm 11 enforces `devEngines.packageManager`, so `npx wrangler deploy` refused while it said pnpm; removed in PR #7
- [x] T-L02 Custom domain `federal-budget.evanappel.me` on the Worker (proxied, so Web Analytics automatic setup works)
- [x] T-L03 curl smoke test of live domain: every `_headers` header on `/`, `/assets/*`, the 404 and the `/index.html` 307; grep live HTML for Cloudflare-injected `<script>` (Bot Fight Mode / JS Detections would be CSP-blocked, PR #8 review); record `*.workers.dev` status. Done 2026-12-24 on federal-budget.evanappel.me: 200, all headers on / and 404 and 307, valid cert, HTTP→HTTPS 301, assets 200, no Bot Fight script, Web Analytics beacon injected for browsers. workers.dev confirmed closed (404, error 1042) after PR #9
- [x] T-L04 Update `project.toml`, README; refresh domain atlas

## G8 · v2 redesign (linear; one branch `g8/redesign`, one PR)
- [x] T-V00 Mockup on the design canvas; Evan approved the direction 2026-12-25
- [x] T-V01 PRD v2 section, G8 tasks, D-012–D-014; Evan confirmed 2026-12-26
- [x] T-V02 Light theme tokens on the canvas; Evan approved 2026-12-26
- [x] T-V03 Tests first: boot golden compares text (minus `[data-deco]`), links and tooltips; retire CSS parity; add design checks (`light-dark()` tokens, reduced motion, coarse pointer, fonts self-hosted, no Manrope)
- [x] T-V04 Fonts: Archivo (variable), IBM Plex Sans, IBM Plex Mono via @fontsource; remove Manrope
- [x] T-V05 Markup: decorative eyebrow, scale and panel numbers (`data-deco`), goal switch wrapper; switches, faders and icons are pure CSS; `view()` gains `scale`, `met` and per-lever `widens`; all golden ids and hooks kept
- [x] T-V06 Stylesheet rewritten to the mockup, both themes, phone width, coarse pointer, reduced motion
- [x] T-V07 Regenerate `og.png` in the new look
- [~] T-V08 Full Check (lint, typecheck, tests, build), fresh-context review, PR
- [x] T-V09 Review fixes folded in: locked note layout, narrow-segment labels, visible select arrow, accessibility hooks and footnote targets in the boot golden, scroll padding under the wrapped scoreboard, light-mode 3:1 marks and switch outline, forced-colors fallback, tighter tick and decoration tests

