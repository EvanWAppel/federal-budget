# PRD — federal-budget

**Status:** draft from the Requirements interview, 2026-12-23. **Target:** live at
`https://federal-budget.evanappel.me` by Sunday 2026-12-27.

## What it is

An interactive page that asks one question: *what would it take to balance the federal
budget?* It opens on fiscal 2026 actuals, $7.40 trillion spent and $5.40 trillion collected,
and hands the reader the levers: tax rates, Social Security and Medicare reforms that CBO has
scored, percentage cuts to every other program, and the interest rate on the debt. Move a
lever and the yellow deficit block shrinks or grows. Every dotted term opens a definition
with numbered sources.

The page already exists. It was built as a claude.ai artifact and imported as
`site/index.html`: one 46 KB file with all of its data, logic and styling inline. This
project rebuilds it as a proper TypeScript codebase without changing what a reader sees.

## Goals

1. **Faithful port.** The rebuilt page matches the artifact's layout, levers, presets, copy,
   numbers, dark mode, undo, saved plan and "Copy my plan" output. A reader moving from one
   to the other should notice nothing except speed.
2. **Proof of faithfulness.** The old page is the oracle. A test harness drives it through a
   fixed set of scenarios, records every number and string it shows, and the new build has
   to reproduce them exactly. Think of it as a tracing: the original stays under the paper,
   and every line drawn on top is checked against it.
3. **Real unit tests.** Data, arithmetic and formatting live in pure TypeScript modules that
   can be tested without a browser.
4. **Shipped.** Hosted on a Cloudflare Worker (static assets, D-010) at the subdomain, with HTTPS, security headers,
   social previews and cookieless analytics.

## Non-goals (v1)

*(v2 lifts the redesign non-goal; see the v2 section below and D-012.)*

- New levers, new presets, new copy or a redesign. Fixes are limited to bugs the port uncovers,
  and each one is logged in `DECISIONS.md`.
- Re-verifying the figures against primary sources. The figures are ported verbatim; Evan
  spot-checks them (see Data).
- Shareable plan URLs, accounts, or any server-side code. The site is static.
- Multi-year projections or economic feedback. The page's own "What is left out" note stands.

## Users

Curious general readers, mostly arriving from a shared link, on a phone as often as a desktop.
They know the budget is big and contested. They don't know which parts are big.

## Functional requirements

Carried over from the artifact unchanged:

| Area | Behavior |
|---|---|
| Baseline | FY2026 outlays $7,395.8B, revenue $5,403.3B, GDP $32,100B; stacked spending and revenue bars; deficit block |
| Scoreboard | Sticky headline ("$X short" / "to go" / "Balanced" / "Goal met" / surplus), progress meter, spending/revenue split line, Undo, Reset |
| Goals | Balanced budget, or deficit of 3% of GDP ($963B) |
| Presets | Six plans; the active preset's button shows as pressed |
| Social Security and Medicare | Ten CBO-scored policies (checkboxes, one select, two sliders) plus across-the-board % sliders; policy savings scale with the across-the-board cut |
| Interest | Locked net interest note; interest-rate slider (2–7%) applied to all publicly held debt |
| Other programs | Eleven programs, −100% to +50% |
| Taxes | Twelve tax levers; the eleven sliders warn when moved beyond what CBO tested; the wage-cap lever scales with the Social Security payroll rate |
| Reference panels | Program-elimination shares, benefit-reform shares, rate each tax would need alone |
| Definitions | Hover, focus or tap a dotted term or bar segment for a tooltip with sources; Esc closes; scroll hides |
| Footnotes | Numbered source list; superscripts link to it |
| Persistence | Plan and goal saved to `localStorage` under `budget-plan`; undo history of 100 steps |
| Copy my plan | Plain-text plan summary to the clipboard |
| Theme | Light and dark via `light-dark()`; reduced motion respected; coarse-pointer sizing |

Changes from the artifact, all chosen in the interview:

- Drop the legacy saved-plan migration (`old()`) and the `window.claude.hot` hooks. Both
  served earlier artifact versions; the new domain starts with empty storage.
- Self-host the Manrope font instead of loading Google Fonts.
- Add Open Graph and Twitter meta tags, an `og:image`, and a favicon.
- Enable Cloudflare Web Analytics.

## Technical approach

- **Stack:** Vite + vanilla TypeScript (strict), pnpm, Vitest (jsdom for DOM tests), Biome for
  lint and format, `tsc --noEmit` for typecheck, prek for pre-commit hooks. No UI framework:
  the page is plain DOM and should stay that way.
- **Layout:**
  - `legacy/index.html`: the artifact, frozen. It is the oracle and never edited.
  - `src/data/`: typed, verbatim ports of sources, definitions, programs, policies, taxes,
    presets and baseline constants.
  - `src/model.ts`: pure functions for plan state, lever effects, totals, bar segments,
    headline text, copy-plan text and reference panels.
  - `src/format.ts`: number and currency formatting.
  - `src/ui/`: DOM rendering, events, tooltip, persistence.
  - `test/golden/`: scenarios recorded from the legacy page.
- **Golden master.** A Vitest + jsdom harness loads `legacy/index.html` and stubs what jsdom
  lacks (`ResizeObserver`, `document.fonts`, the clipboard). It then plays each scenario: the
  zero plan, every preset, each lever at its min and max, both goals, and undo/reset
  sequences. For each one it records the headline, split line, meter width, bar segments,
  every lever's value, effect and note text, the reference panels and the copied plan text.
  The model tests and the DOM tests must both match those recordings exactly.
- **Hosting:** an assets-only Cloudflare Worker deployed by Workers Builds (D-010). `main` deploys
  to production. There are no PR previews: the custom domain is the only public address (D-011). No API token is stored anywhere. A `_headers` file sets the
  security headers, including a strict CSP that allows only self and the analytics beacon (D-006).
- **CI:** a GitHub Actions workflow runs lint, typecheck, tests and build. It is a required check on `main`, so only green code reaches Cloudflare (D-007).

## Data

The figures are public, published numbers that already sit in the artifact's code. They are
ported verbatim into `src/data/`, and each one keeps its source key. Tests check internal
consistency: revenue components sum to $5,403.3B, every definition cites a source that
exists, footnotes stay in the same order, and presets reference only levers that exist. Evan
spot-checks the figures against the primary sources. The agent does not re-research them.

## Definition of done

- [ ] Golden-master suite green: the TS build reproduces every recorded scenario.
- [ ] Unit tests, Biome and `tsc` green; prek hooks installed.
- [ ] Public GitHub repo with standard branch protection on `main`, and CI as a required check.
- [ ] `https://federal-budget.evanappel.me` serves the build over HTTPS (curl-verified: 200,
      title, security headers, font and assets served from self).
- [ ] `*.workers.dev` origin status recorded in `project.toml`.
- [ ] `project.toml`, README and the domain atlas updated.

## Open questions

- `project.toml`'s `deploy.host` enum (`railway | vercel | render | self | none`) has no
  Cloudflare value. Decide with `_system` before launch (see `BLOCKED.md`).

## v2 — instrument-panel redesign (2026-12-25)

**Goal:** a page that would impress a graphic designer. It gets a new visual design and layout, while every number, string, lever and behavior stays as it is. The approved mockup is a private design canvas: https://claude.ai/artifact/XzKgsHwwoSQXUYPoZHr7n8 (desktop, phone, spec sheet, light theme).

**Look:** a console theme, drawn dark-first, with a light theme derived from it (D-013). Headings use narrowed Archivo in capitals, reading text uses IBM Plex Sans and every number uses IBM Plex Mono (D-014). Color has one meaning each: amber is money still missing (the deficit block, the readout while short, a lever that widens the gap, warnings), cyan is a lever doing work, and hatching means locked (net interest).

**Components:**
- Headline readout: a dark inset box with an amber lamp and glow, cyan once the goal is met.
- Meter: 50 cells ending at an amber goal mark.
- Sliders: faders with a cyan fill from where the lever starts.
- On/off policies: switches.
- Undo/Reset: console keys.
- Goal: a segmented switch. Presets: chips with a lamp.
- Bars: a $1T–$7T scale above, a hatched interest segment and an amber deficit block.
- Panels: numbered 01–03.

**Unchanged:** copy, figures, lever set, presets, persistence, undo, the copy-plan text, the tooltip behavior and the CSP. The only new text is decorative and marked `data-deco` (D-012).

**Checks:** every scenario golden, plus the boot golden's text, links and tooltips (D-012). Targeted CSS checks replace the rule-for-rule parity test.

