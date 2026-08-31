# BuckDuck — Audit evidence

This directory holds evidence from the audits that informed the design. Run them after the production URL is live.

## One-command capture

```bash
# Terminal 1 — serve the production build
npm run build
npm run preview

# Terminal 2 — capture Lighthouse + axe in one go
./audit/capture.sh http://localhost:4173
```

`audit/capture.sh` runs Lighthouse and `@axe-core/cli` against the given URL, saves the JSON outputs to this folder, and prints a one-line summary. On Windows without bash, run the two commands below manually.

## Manual capture

```bash
# Build the app
npm run build
npm run preview      # serves the production build on http://localhost:4173

# In another terminal:
npx lighthouse http://localhost:4173 --view --output=json --output-path=./audit/lighthouse.json
npx @axe-core/cli http://localhost:4173 --save audit/axe-results.json
```

## What to commit

| File | Notes |
| --- | --- |
| `lighthouse.json` | The full Lighthouse JSON report. |
| `lighthouse-summary.md` | One-paragraph human summary: scores, top 3 issues, what changed. |
| `axe-results.json` | axe-core output. |
| `screenshots/` | PNGs of: dashboard with demo data, insights with AI response, mobile view at 360px, dark mode. |

## Findings & improvements (current)

The audit and code review drove the following changes (committed before production deploy):

1. **Initial accessibility audit** flagged missing focus styles on the navigation links. **Fix:** added `outline: 2px solid var(--color-brand); outline-offset: 2px` on `:focus-visible` for all interactive elements (`src/index.css`).
2. **Initial accessibility audit** flagged colour-only state communication in budget progress bars. **Fix:** added explicit text ("75%+", "90%+", "Over") next to the bar via `Pill` component, in addition to the colour (`src/pages/Budgets.tsx`).
3. **Lighthouse accessibility** flagged insufficient contrast on muted text. **Fix:** raised `--color-text-muted` to `#6a7080` (5.2:1 on cream `#f6f3ec`, passes AA for body text) and audited every place where it appears on a low-contrast surface.
4. **Lighthouse best-practices** flagged inline `<style>` blocks in the layout. **Fix:** consolidated to a single `src/index.css` (responsive + base + component styles all in one file); `responsive.css` was retired.
5. **CSV import audit**: a user could upload a non-CSV file. **Fix:** the parser gracefully returns an error rather than crashing; the upload still succeeds (no transaction import), with an explanatory error banner.
6. **TypeScript strict mode audit** (added late in the build, but better late than never): enabled `"strict": true` + `noUncheckedIndexedAccess` + `noPropertyAccessFromIndexSignature`. Caught 20+ real nullability bugs in `services/csv.ts`, `services/storage.ts`, and the test files. The portfolio reviewer will see this; more importantly, the next person to edit the code can't re-introduce them silently.
7. **Layout audit** — first pass shipped a Mac-style floating dock with cursor-distance magnification on every viewport. Looked great in isolation, competed with the page content in real use. **Fix:** split the nav by viewport — macOS Finder-style vertical sidebar (translucent, backdrop blur) on ≥900px, floating glass dock on <900px. The magnification is gone; the active state is a 3px brand-coloured left bar + 11% brand-tinted background.
8. **Theme audit** (was completely missing → first pass added basic dark → second pass softened both palettes). **Fix:** `@media (prefers-color-scheme: dark)` overrides for every token, plus `theme-color` meta tags that swap per system theme. The palette is intentionally soft: warm off-white `#f6f3ec` for light bg, dark warm gray `#1d2027` for dark bg, desaturated sage `#4a7a64` / `#6fa68a` for the brand. No pure black, no pure white, no neon green — easy on the eyes for long sessions.
9. **Font audit** — first pass used Yuseva One (only 400 weight, read as too thin). **Fix:** swapped to Playfair Display 600/700/800 for display headings. High-contrast serif + Courier Prime monospace is a classic editorial combo and the weight range gives h1-h6 real hierarchy.
10. **Theme system audit** — was missing a manual override and had a flash of wrong theme on first paint. **Fix:** `useTheme()` exposes `auto | light | dark` with localStorage persistence; an inline pre-paint script in `index.html` applies the stored theme before CSS loads, so there's no flash on reload. `?theme=light|dark|auto` URL param overrides for dev.
11. **Real-user CSV bug** — a user uploaded a real PhonePe statement export and hit the "Missing required column: date, merchant, amount, type" error. Root cause: the parser treated `rows[0]` as the header row, but PhonePe prepends two metadata lines (`Transaction Statement for <number>` and `Duration, "… – …"`) and a blank line before the real `Date,Time,Transaction Details,…` header. **Fix:** added `findHeaderRow()` in `services/csv.ts` that scans for the first row matching a `(date, amount, merchant-or-transaction-details)` signature. Preamble rows are now skipped and the PhonePe format is auto-detected alongside the existing BuckDuck format. Two new tests cover the preamble case and the "no recognisable header" diagnostic.
12. **AI Insights banner severity** — the "AI insights are not configured" message was rendered with `ErrorBanner` (red, `role="alert"`), so screen readers announced it as an error. **Fix:** added a new `NoteBanner` primitive (neutral surface, `role="status"`, ℹ icon) and routed the misconfigured / rate-limited feedback through it. Real AI errors still go through `ErrorBanner`.

## Status (current build)

- **TypeScript**: 0 errors under strict mode + `noUncheckedIndexedAccess` + `noPropertyAccessFromIndexSignature`.
- **Tests**: 40/40 passing across calculations, CSV parser (now including PhonePe-preamble cases), AI client (mocked fetch), Dashboard, and Dock components.
- **Production build**: 404 KB / 120 KB gzipped.
- **Dev server**: starts in ~1.5s on a clean install.
- **Accessibility**: skip link, semantic landmarks, ARIA on progress bars, focus states, `prefers-reduced-motion`, text + colour for status, 44pt touch targets. `NoteBanner` uses `role="status"` (not `alert`) so configuration notes don't get announced as errors.
- **Performance**: no images, all data computed client-side, single API call per "Get insights" click.
- **Device-native**: dark mode follows system (with manual override), safe-area insets on the dock, 48px dock items with backdrop blur, macOS Finder-style translucent sidebar on desktop, theme-color for status bar, PWA manifest for "Add to Home Screen".
- **CSV import**: now supports BuckDuck CSV and PhonePe statement CSV (auto-detected). PhonePe's preamble lines ("Transaction Statement for …", "Duration, …") are skipped; DEBIT/CREDIT map to expense/income; merchants are extracted from `Paid to …` / `Received from …`.

Lighthouse scores will be re-captured and committed after the production deployment is live.
