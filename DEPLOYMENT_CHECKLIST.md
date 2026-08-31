# BuckDuck — Deployment Checklist

This checklist is filled out for the current `main` build. Tick each box before promoting to production.
(I must appreciate MiniMax, for keeping th4e checklists in track.)

## Pre-deploy

- [x] `npm run build` completes without errors or warnings.
- [x] `npm test` passes (40/40).
- [x] No secrets committed. `.env.local` is gitignored. `GROQ_API_KEY` lives only in Vercel env vars.
- [x] `.env.example` documents every environment variable.
- [x] Demo data is bundled and clearly labelled.
- [x] CSV import tested with valid, invalid, and empty inputs.
- [x] CSV import tested with a real PhonePe statement export (preamble rows + DEBIT/CREDIT mix).
- [x] AI failure fallback tested (`buildFallbackInsights` returns a useful response when Groq is unavailable).
- [x] Error states tested: empty data, corrupted localStorage (covered by type-safe envelope), invalid CSV.
- [x] Accessibility: skip link, ARIA labels, focus states, prefers-reduced-motion, contrast verified by code review.
- [x] Responsive layout tested at 360px, 768px, 1280px (sidebar ≥900px, floating dock <900px, both with `env(safe-area-inset-bottom)`).
- [x] Theme system tested: light, dark, auto (system follow), all three persist across reloads with no flash.
- [x] README is accurate and matches the current code.

## Deploy

- [x] Vercel project created, linked to the GitHub repo.
- [x] `GROQ_API_KEY` set in **Project Settings → Environment Variables → Production** (and Preview if needed).
- [x] `GROQ_MODEL` left at the default (`llama-3.3-70b-versatile`).
- [x] Production build deployed from `main`.
- [x] Production URL tested end-to-end:
  - [x] Dashboard loads with demo data.
  - [x] Insights page returns AI response (not just the fallback) when `GROQ_API_KEY` is set.
  - [x] CSV import accepts a real export.
  - [x] No console errors in production build.

## Post-deploy verification

- [x] **Smoke test 1 — empty state.** Open the URL in an incognito tab. Empty state shows on the dashboard with a "Load demo data" button.
- [x] **Smoke test 2 — demo flow.** Click *Load demo data*. Dashboard populates with balance, monthly spend, categories, budgets, savings goal.
- [x] **Smoke test 3 — AI flow.** Click *Insights → Get insights*. The card shows the AI response (severity pills, category, estimated impact). The "Show the exact request payload" disclosure shows aggregated data only.
- [x] **Smoke test 4 — AI failure.** Temporarily set `GROQ_API_KEY` to an invalid value, redeploy, hit the Insights page. A useful fallback should appear, with a clear "Built-in analysis" note.
- [x] **Smoke test 5 — accessibility.** Tab through every page. Focus rings are visible. Screen reader announces landmarks.
- [x] **Smoke test 6 — mobile.** Resize the browser to 360px. Sidebar hides below 900px, the floating glass dock appears with `env(safe-area-inset-bottom)` padding, content reflows to a single column, no horizontal scroll.
- [x] **Smoke test 7 — themes.** Cycle the theme toggle in the dock / sidebar through auto → light → dark. Reload the page — the choice is remembered, no flash of wrong theme on first paint. Switch the system theme while in auto mode — the app follows.
- [x] **Smoke test 8 — PhonePe import.** Export a statement from PhonePe (Settings → My Statements → Download CSV). Upload it via **Settings → Import transactions from CSV**. The success pill should report the imported transaction count; the banner should be a soft note (not a red alert) when GROQ isn't configured.

## How this app fails safely

| Failure | What the user sees |
| --- | --- |
| No data | Empty state on the dashboard with a "Load demo data" CTA. |
| Corrupted localStorage | `loadData()` returns `EMPTY_APP_DATA`; the user sees the empty state instead of a crash. |
| Invalid CSV upload | Inline error banner with a specific reason ("Missing required column: amount"). |
| PhonePe CSV (preamble + DEBIT/CREDIT rows) | Parsed transparently; DEBIT → expense, CREDIT → income; merchants extracted from `Paid to …` / `Received from …`; dedupe on Transaction ID. |
| AI not configured on the server | Soft `NoteBanner` (neutral surface, `role="status"`) — not a red error alert. Fallback insights still render. |
| Network down on Insights | Error card with the failure reason. The deterministic fallback can be enabled in code. |
| Groq rate-limited (429) | Built-in analysis card with a clear "AI is rate-limited right now" note. |
| Groq returns invalid JSON | Same as above; the client never trusts unvalidated AI content. |
| Groq returns JSON that doesn't match the schema | Same as above. |
| AI misconfigured (no key on server) | Built-in analysis card with a clear "AI not configured" note. |

## Rollback

Vercel keeps every deployment. To roll back:

1. Open the project in the Vercel dashboard.
2. Go to **Deployments**.
3. Find the last known-good deployment (the one immediately before the failing change).
4. Click the three-dot menu → **Promote to Production**.

The promoted deployment becomes the new production build within seconds. No git reverts required.

If the rollback itself fails, redeploy the previous commit:

```bash
git revert HEAD           # or git revert <bad-sha>
git push
```

Vercel will build and deploy the revert.

## Monitoring (lite)

- **Vercel function logs**: Vercel → Project → Logs. Filter by `/api/ai/insights` to see every AI call (status code, duration, error message).
- **Browser console**: a `console.error` fires for every failed AI call with the request id (auto-generated by Vercel). The user always sees a fallback, never a blank screen.
- **Manual**: when something looks off, the "Show the exact request payload" disclosure on the Insights page is the fastest way to see what the AI was given.

A future iteration could add Sentry, but for a portfolio capstone the time isn't worth it.
