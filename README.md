# federal-budget

**Live:** https://federal-budget.evanappel.me

What would it take to balance the federal budget? The page opens on fiscal 2026 actuals, $7.40 trillion
spent and $5.40 trillion collected, and hands you the levers: tax rates, Social Security and Medicare
reforms CBO has scored, percentage cuts to every other program, and the interest rate on the debt. Move
a lever and the yellow deficit block shrinks or grows. Every dotted term opens a definition with
numbered sources.

## How it's built

Vite and vanilla TypeScript, with no framework. The page began as a single-file claude.ai artifact, kept
frozen in `legacy/index.html`. The rewrite is a faithful port, and the old page is the proof: a test
harness drives it through 127 scenarios and records everything a reader would see, and the new page has
to reproduce every recording exactly. It works like tracing paper over an original drawing. See `PRD.md`
and `DECISIONS.md` (D-002).

| Path | What |
|---|---|
| `src/data/` | Sources, definitions, levers, presets, baseline: ported verbatim from the artifact |
| `src/model.ts` | Pure state and view: lever effects, totals, bars, headline, copy text |
| `src/ui/` | DOM rendering, events, tooltip |
| `test/oracle/` | The golden-master harness and its scenarios; recordings in `test/golden/legacy/` |

## Commands

```sh
pnpm install
pnpm dev              # local server
pnpm check            # lint, typecheck, tests, build
pnpm golden:record    # re-record goldens from the legacy page (it never changes, so neither should they)
node scripts/og-image.ts   # re-render the social card after a figure changes
```

## Deploy

An assets-only Cloudflare Worker (`wrangler.jsonc`) deployed by Workers Builds on every merge to `main`.
Security headers, including a strict CSP, live in `public/_headers`. `main` is protected, and the CI
check must pass before anything merges.
