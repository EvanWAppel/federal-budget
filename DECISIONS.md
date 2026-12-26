# DECISIONS — the Ledger

The durable *why*. One entry per decision with a **real trade-off** — what was chosen, what was rejected, and why. Append-only; newest at the bottom. The agent drafts the entry; the human confirms it.

## D-001 · 2026-12-23 · Rebuild in TypeScript, not ship the artifact as-is
**Chose:** a faithful rewrite to Vite + vanilla TypeScript, with pnpm, Vitest, Biome and tsc.
**Rejected:** shipping the single-file artifact with light hardening (fastest, but the logic stays untestable); a Python test harness (the project is TypeScript); Svelte, React or Astro (each adds a framework the plain-DOM page doesn't need).
**Why:** data and arithmetic in pure modules can be unit-tested. Vanilla TS keeps the bundle tiny and the port close to the original. This overrides the uv/pytest/ruff/ty defaults in the portfolio `CLAUDE.md` for this project only.

## D-002 · 2026-12-23 · Golden master against the frozen legacy page
**Chose:** keep the artifact as `legacy/index.html`, record its outputs across a fixed set of scenarios with jsdom, and require the TS build to match them exactly.
**Rejected:** unit tests against hand-computed expectations only.
**Why:** "faithful" needs an oracle. Hand-computed expectations test what we *think* the page does; the legacy page shows what it *does*. Cost: the legacy file has to stay in the repo, and jsdom needs stubs.

## D-003 · 2026-12-23 · Cloudflare Pages via Git integration
**Chose:** Cloudflare Pages connected to the GitHub repo. `main` deploys to production; PRs get previews.
**Rejected:** Vercel (would match mondaugen, but DNS is already on Cloudflare); GitHub Actions + wrangler (tests would gate the deploy, but it needs a stored API token); manual wrangler (no gate, no previews).
**Why:** no token stored anywhere, and the DNS is one hop away. Trade-off: Cloudflare doesn't run the test suite before deploying, so branch protection plus green checks on the PR are the gate.

## D-004 · 2026-12-23 · Port data verbatim; Evan verifies
**Chose:** port the published figures already in the artifact's code verbatim, with consistency tests. Evan spot-checks them against primary sources.
**Rejected:** Evan supplying the data file separately; the agent re-verifying every figure against CBO and Treasury.
**Why:** these are public numbers already in code, so porting them doesn't break the "agent never inspects raw data" rule. Re-verification doesn't fit the weekend. Risk: an error carried over from the artifact survives the port. The golden master can't catch it, by design.

## D-005 · 2026-12-23 · v1 departures from the artifact
**Chose:** drop the `old()` saved-plan migration and the `window.claude.hot` hooks; self-host Manrope; add OG/Twitter meta, an og:image and a favicon; enable Cloudflare Web Analytics.
**Rejected:** a strictly byte-faithful port.
**Why:** the migration and hooks served only the artifact runtime. Self-hosting removes the only third-party request and lets the CSP stay `self`-only apart from the analytics beacon. Golden scenarios exclude migrated plans for this reason.

## D-006 · 2026-12-23 · Strict CSP; set computed widths through the CSSOM
**Chose:** the TS port sets bar and panel widths with `el.style` instead of `style=""` inside HTML strings, so the CSP needs no `'unsafe-inline'` for styles.
**Rejected:** allowing `'unsafe-inline'` styles to keep the markup closer to legacy.
**Why:** review of PR #1 found the legacy page writes inline style attributes, which a strict CSP blocks, and the bars would collapse. CSSOM writes are allowed under CSP and render the same pixels. Goldens compare width values, not raw markup. Confirmed by Evan.

## D-007 · 2026-12-23 · GitHub Actions as a required check (amends D-003)
**Chose:** a CI workflow (lint, typecheck, test, build) that is a required status check on `main`.
**Rejected:** relying on local prek hooks and the orchestrator's central Check alone.
**Why:** D-003 assumed "green checks on the PR" would gate Cloudflare's deploy of `main`, but no checks existed. Review of PR #1 caught it. A required check means only green code merges, so only green code deploys. It needs no secrets. Confirmed by Evan.

## D-008 · 2026-12-24 · Reject non-integer option indexes in saved plans
**Chose:** when loading a saved plan, the port treats a non-integer value for the benefit-formula select (`fm`) as invalid and falls back to current law, as it already does for out-of-range values.
**Rejected:** copying legacy exactly. Legacy accepts `fm: 1.5` because it only checks the range, then crashes `draw()` on `opts[1.5]` and leaves a half-rendered page.
**Why:** review of PR #3 found it. Only a hand-edited or corrupted `localStorage` can produce it, but a crash is never the faithful behavior worth keeping. This is the only deliberate divergence from the oracle so far, so it is excluded from the goldens and gets its own unit test in G4. Confirmed by Evan.

## D-009 · 2026-12-24 · A saved plan whose `v` isn't an object falls back to current law
**Chose:** the port treats a saved plan like `{"v": 5}` or `{"v": "abc"}` as having no levers set. It keeps the saved goal and starts at current law.
**Rejected:** copying legacy, which crashes at boot. Its migration check `'it' in d.v` throws a TypeError on a primitive, and the page never draws.
**Why:** review of PR #5 found it. Like D-008, only hand-edited or corrupted `localStorage` reaches it, and a blank page is no behavior worth keeping. It is a consequence of dropping the migration (D-005). It amends D-008's note that the `fm: 1.5` case was the only deliberate divergence; there are now two, both unit-tested in `test/model.test.ts`, neither in the goldens. Confirmed by Evan.

## D-010 · 2026-12-24 · Cloudflare Workers static assets, not Pages (amends D-003)
**Chose:** an assets-only Cloudflare Worker (`federal-budget`) deployed by Workers Builds from the GitHub repo, configured by `wrangler.jsonc` to serve `./dist`.
**Rejected:** Cloudflare Pages, which Cloudflare is phasing out in favor of Workers.
**Why:** Evan's call when creating the deploy target. What carries over from D-003: there's still no token in the repo, DNS stays on Cloudflare, and `_headers` still works because the Worker has no script. Required CI (D-007) remains the gate on `main`. Wrangler's `esbuild` and `workerd` build scripts are denied in `pnpm-workspace.yaml`, because an assets-only deploy needs neither, and pnpm 11 fails the install on unapproved scripts. Web Analytics changes: Workers have no Pages-style toggle, so it comes from the zone's automatic setup on the proxied custom domain, with the beacon reporting to the site's own `/cdn-cgi/rum`. The CSP must allow that (T-P03). URL behavior also differs from Pages: Workers default to `html_handling: auto-trailing-slash` (`/index.html` redirects to `/`) and `not_found_handling: none`, so unknown paths return 404 instead of falling back to the page. That's harmless for a one-page site. The pnpm version is pinned exactly in `packageManager`, because Workers Builds otherwise falls back to its default pnpm 9, which can't read the pnpm 11 lockfile (PR #7 review).

## D-011 · 2026-12-24 · One public address: close workers.dev and preview URLs
**Chose:** `workers_dev: false` and `preview_urls: false`, so the only public address is `federal-budget.evanappel.me`. The custom domain is attached in the dashboard, not in config.
**Rejected:** leaving `federal-budget.appelew.workers.dev` reachable, which is harmless for a public static page; and declaring the custom domain in `wrangler.jsonc`, which would make production deploys depend on the Workers Builds token having DNS permissions.
**Why:** Evan's call, matching `origin_urls_closed = true` on his other launched sites. Analytics, which only injects on the proxied custom domain, then sees all traffic. Cost: per-version preview URLs live on `workers.dev`, so PRs get no preview link to curl. Required CI and the goldens remain the merge gate.

## D-012 · 2026-12-25 · v2 redesign: new look, same numbers and words (amends PRD non-goals, D-002)
**Chose:** an "instrument panel" redesign of layout, type, color and components, mocked up and approved on a design canvas first. The model and every scenario golden stay exactly as recorded, as do the element ids and hooks they read (`#big`, `#m`, `#split`, `#sB`/`#rB`, `.lev` controls and their `-v`/`-e`/`-d` outputs, `--fill`, `aria-pressed`, `#undo`). The boot golden stops comparing raw body markup. It now compares the page's reading text, every link (`href` plus its text) and every tooltip, exactly. Decorative additions (the "Fiscal 2026 · Federal budget" line, the $1T–$7T scale, panel numbers 01–03, icons) carry `data-deco` and are excluded from the text comparison. The rule-for-rule CSS parity test (T-U06) is retired and replaced by targeted checks: both themes through `light-dark()`, reduced motion, coarse-pointer targets, self-hosted fonts and no inline styles.
**Rejected:** a CSS-only reskin of the legacy markup, which caps how far the layout can move. Also rejected: a full redesign with new copy and interactions, which would need new goldens and throw away the oracle.
**Why:** Evan wants a page that would impress a graphic designer. The numbers and words are what the oracle protects, and they don't change. Markup and CSS do change, so the two tests that pinned them have to go. Cost: the oracle no longer catches a markup regression that keeps the same text, links and tooltips, such as a lost `<sup>`. The text, link and tooltip checks, plus a snapshot of every term's, segment's and control's accessibility attributes and the footnote targets (added after the PR review), narrow that gap without closing it. Confirmed by Evan 2026-12-26.

## D-013 · 2026-12-25 · Both themes, drawn dark-first
**Chose:** keep light and dark through `light-dark()`, chosen by the OS setting as today, with `color-scheme: dark light` so dark is preferred where no preference applies. Dark is the reference design, and light is derived from it: amber and cyan split into a bright fill and a darker text value that passes 4.5:1 on white. The headline readout stays a dark inset in both themes.
**Rejected:** dark only (less CSS, but it drops a theme readers have today); a manual theme toggle (new UI, not in the mockup).
**Why:** Evan's call. The instrument look started dark, but removing light mode would be a regression for readers whose OS is set to light. Confirmed by Evan 2026-12-26.

## D-014 · 2026-12-25 · Archivo, IBM Plex Sans and IBM Plex Mono replace Manrope (amends D-005)
**Chose:** Archivo (variable, narrowed) for headings, IBM Plex Sans for reading text and IBM Plex Mono for numbers. All three are self-hosted through @fontsource, as Manrope was, so the CSP stays `font-src 'self'`.
**Rejected:** keeping Manrope (it doesn't carry the console look); a single family (loses the split between reading text and readouts).
**Why:** part of the approved mockup. Monospace numbers line up in every column without relying on `tabular-nums`. Cost: three families instead of one. Subsets with `unicode-range` keep the download to the Latin files the page uses. Confirmed by Evan 2026-12-26.
