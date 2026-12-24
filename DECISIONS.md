# DECISIONS — the Ledger

The durable *why*. One entry per decision with a **real trade-off** — what was chosen, what was rejected, and why. Append-only; newest at the bottom. The agent drafts the entry; the human confirms it.

## D-001 · 2026-12-23 · Rebuild in TypeScript, not ship the artifact as-is *(drafted — awaiting Evan's confirmation)*
**Chose:** a faithful rewrite to Vite + vanilla TypeScript, with pnpm, Vitest, Biome and tsc.
**Rejected:** shipping the single-file artifact with light hardening (fastest, but the logic stays untestable); a Python test harness (the project is TypeScript); Svelte, React or Astro (each adds a framework the plain-DOM page doesn't need).
**Why:** data and arithmetic in pure modules can be unit-tested. Vanilla TS keeps the bundle tiny and the port close to the original. This overrides the uv/pytest/ruff/ty defaults in the portfolio `CLAUDE.md` for this project only.

## D-002 · 2026-12-23 · Golden master against the frozen legacy page *(drafted — awaiting confirmation)*
**Chose:** keep the artifact as `legacy/index.html`, record its outputs across a fixed set of scenarios with jsdom, and require the TS build to match them exactly.
**Rejected:** unit tests against hand-computed expectations only.
**Why:** "faithful" needs an oracle. Hand-computed expectations test what we *think* the page does; the legacy page shows what it *does*. Cost: the legacy file has to stay in the repo, and jsdom needs stubs.

## D-003 · 2026-12-23 · Cloudflare Pages via Git integration *(drafted — awaiting confirmation)*
**Chose:** Cloudflare Pages connected to the GitHub repo. `main` deploys to production; PRs get previews.
**Rejected:** Vercel (would match mondaugen, but DNS is already on Cloudflare); GitHub Actions + wrangler (tests would gate the deploy, but it needs a stored API token); manual wrangler (no gate, no previews).
**Why:** no token stored anywhere, and the DNS is one hop away. Trade-off: Cloudflare doesn't run the test suite before deploying, so branch protection plus green checks on the PR are the gate.

## D-004 · 2026-12-23 · Port data verbatim; Evan verifies *(drafted — awaiting confirmation)*
**Chose:** port the published figures already in the artifact's code verbatim, with consistency tests. Evan spot-checks them against primary sources.
**Rejected:** Evan supplying the data file separately; the agent re-verifying every figure against CBO and Treasury.
**Why:** these are public numbers already in code, so porting them doesn't break the "agent never inspects raw data" rule. Re-verification doesn't fit the weekend. Risk: an error carried over from the artifact survives the port. The golden master can't catch it, by design.

## D-005 · 2026-12-23 · v1 departures from the artifact *(drafted — awaiting confirmation)*
**Chose:** drop the `old()` saved-plan migration and the `window.claude.hot` hooks; self-host Manrope; add OG/Twitter meta, an og:image and a favicon; enable Cloudflare Web Analytics.
**Rejected:** a strictly byte-faithful port.
**Why:** the migration and hooks served only the artifact runtime. Self-hosting removes the only third-party request and lets the CSP stay `self`-only apart from the analytics beacon. Golden scenarios exclude migrated plans for this reason.
