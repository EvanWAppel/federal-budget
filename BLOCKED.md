# BLOCKED — what I need from Evan

- [ ] 🟡 **Confirm D-009 (saved plan with a non-object `v`).** Read D-009 in `DECISIONS.md` on `main`. Reply "D-009 confirmed" or choose another behavior. Non-blocking: the code already falls back to current law; confirming just closes the ledger entry.
- [ ] 🟡 **Turn off PR builds for the Worker (T-L01).** Every PR's Workers Build fails (its Preview command is the beta `wrangler preview`), while `main` deploys fine. Once PR #9 closes preview URLs (D-011), PR builds can't produce anything useful, and required CI is the merge gate. In Cloudflare → Workers & Pages → `federal-budget` → Settings → Build → Branch control, uncheck **Enable Preview Builds**. The red ✗ then disappears from PRs.
