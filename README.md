# BuckDuck

> Where did my money actually go? An AI-enhanced personal finance awareness app for UPI-first students and individuals.

A small, production-ready React + Vite + TypeScript capstone that turns messy transaction history into a clear picture of "where it went" + "one specific thing to do about it." The app runs entirely in the browser; the AI feature is a thin serverless proxy so the API key never leaves the server.

## Live Demo

**Production:** https://buckduck-ecru.vercel.app/

## Screenshots

Screenshots of the production application will be added here.

## Project Brief

Students and young professionals in India now make the majority of their payments through UPI — dozens of small daily transactions across food, transport, subscriptions, and impulse buys. Bank apps answer "what's my balance" but not "where is it going" or "what should I change"; spreadsheets die after a week; full finance apps like Money Manager or YNAB demand bank-account linking that most people refuse for trust reasons, or are too heavy for a student.

BuckDuck sits in the middle: **CSV import (no bank linking, no trust issue)**, deterministic dashboards, and AI that turns spending patterns into one or two specific, non-judgmental suggestions the user can act on this week.

## Features

* **Dashboard** — current balance, this-month spend with month-over-month change, top categories, budget progress, recent transactions, savings goals.
* **Transactions** — search, filter by category, sort by date or amount, delete. The page is a real `<table>` for semantics and screen readers; on viewports <720px the same table CSS-collapses into a labeled card list so each transaction is easy to scan on a phone.
* **Budgets** — monthly limits per category, automatic 75% / 90% / over-budget warnings, with text and color (never color alone).
* **Savings goals** — target + saved + target date, with required-monthly-savings calculation and on-track indicator.
* **AI Insights** — aggregated data goes to a hosted LLM (Groq, Llama 3.3 70B); response is JSON-schema validated; deterministic fallback runs if the AI is down, rate-limited, or returns garbage.
* **CSV import** — accepts a BuckDuck CSV (`date, merchant, amount, type[, category, note]`) **or** a PhonePe statement export (`Date, Time, Transaction Details, Transaction ID, UTR, Transaction Type, Credit/debit instrument, Amount`). The parser auto-detects which format it got, skips PhonePe's preamble lines, parses `Aug 31, 2026` style dates to `YYYY-MM-DD`, maps `DEBIT`/`CREDIT` to `expense`/`income`, extracts merchant names from `Paid to …` / `Received from …` strings, and dedupes on PhonePe's Transaction ID. Also handles missing columns, invalid rows, duplicates, quoted fields.
* **Demo data** — a 3-month realistic dataset (UPI-style, Indian student/young professional) loads with one click, clearly labelled.
* **Local-first** — all data in `localStorage`; survives reloads; corrupted storage is detected and recovered.
* **Manual + auto theme** — light, dark, or follow the system. Persisted in `localStorage`, applied pre-paint so there's no flash of wrong theme. The toggle is icon-only with a tooltip inside the floating dock (mobile) and a labelled row at the bottom of the sidebar (desktop).
* **Device-native layout** — macOS Finder-style vertical sidebar on desktop, floating glass dock on mobile.

## Tech Stack

| Layer                | Choice                                            | Why                                                                                     |
| -------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Framework            | React 19 + TypeScript                             | Standard, type-safe, easy to hire for.                                                  |
| Bundler / dev server | Vite 8                                            | Fast, simple config, excellent DX.                                                      |
| Routing              | React Router 7                                    | Standard SPA routing.                                                                   |
| Validation           | zod 4                                             | Used to validate every AI response, CSV rows, and localStorage envelopes.               |
| Dates                | date-fns 4                                        | Lightweight, tree-shakeable.                                                            |
| Testing              | Vitest + React Testing Library + jsdom            | Standard React testing stack.                                                           |
| Styling              | Vanilla CSS with design tokens                    | No Tailwind, no UI library — see "Why no Tailwind" below.                               |
| Fonts                | Playfair Display (display) + Courier Prime (body) | Loaded from Google Fonts. High-contrast serif + monospace is a classic editorial combo. |
| AI                   | Groq API, Llama 3.3 70B Versatile                 | Open-weights model, fast inference, and a suitable API for the prototype.               |
| Hosting              | Vercel                                            | Free tier, native serverless functions at `/api/*`, easy rollback.                      |

### Why no Tailwind / UI library?

Two reasons. First, the brief asked for "vanilla CSS" — a deliberate constraint to show that components can be built cleanly without utility-first scaffolding. Second, a 120 KB gzipped bundle (the current production build) is plenty small; pulling in a UI library would add more weight than it saves.

## Architecture

```text
┌────────────────────────────┐
│  React SPA (Vite)          │
│  src/pages, src/components │
│                            │
│  ┌──────────────────────┐  │
│  │ Data layer           │  │
│  │  useAppData (context)│  │       ┌──────────────────┐
│  │  localStorage        │  │       │  Vercel serverless│
│  │  csv.ts              │  │       │  /api/ai/insights │
│  │  calculations.ts     │  │       │  api/ai/insights  │
│  └──────────────────────┘  │       │  .ts              │
│                            │       │                   │
│  ┌──────────────────────┐  │  POST │  ┌────────────┐  │
│  │ AI client            │──│───────│─▶│  Groq API  │  │
│  │ services/ai/client  │  │       │  │  Llama 3.3 │  │
│  │ zod schema +        │  │       │  │   70B      │  │
│  │ fallback            │  │       │  └────────────┘  │
│  └──────────────────────┘  │       └──────────────────┘
└────────────────────────────┘
```

* **React layer** owns the UI and the deterministic data model. It never reaches out to the AI directly.
* **Data layer** (`useAppData`, `services/storage.ts`, `utils/calculations.ts`) is the source of truth. Calculations are pure functions; storage is local; corruption is detected and recovered.
* **AI client** (`services/ai/client.ts`) is the only place that talks to the network. It sends a typed, zod-validated request and zod-validates every response. If the AI fails, it returns a structured error and the UI uses `buildFallbackInsights()` so the user still gets something useful.
* **Serverless route** (`api/ai/insights.ts`) is the only place the API key exists. It validates input, calls Groq, validates the response, and returns JSON. The frontend never sees the key.

## Design System

The app is a hand-built vanilla-CSS design system in `src/index.css`. No Tailwind, no UI library, no CSS-in-JS — just design tokens (`:root` custom properties) and component classes.

**Palette (soft sage + warm neutrals)** — chosen for long-session comfort. The original deep emerald (#0b3d2e) and pure-black dark mode were too harsh. The current palette:

* **Light**: warm off-white background (`#f6f3ec`), soft sage brand (`#4a7a64`), warm soft text (`#2e3340`).
* **Dark**: dark warm gray background (`#1d2027`), muted sage brand (`#6fa68a`), soft off-white text (`#d6d9df`).

**Typography** — Playfair Display (600/700/800) for display headings, Courier Prime for body. The earlier Yuseva One only ships at 400 weight and read as too thin; Playfair gives real visual presence.

**Layout** — macOS Finder-style vertical sidebar on desktop (≥900px), floating glass dock on mobile (<900px). The dock has `backdrop-filter: blur(24px) saturate(180%)` for a translucent iOS feel. The sidebar is also translucent with a backdrop blur.

**Theme system** — `useTheme()` exposes `mode: 'auto' | 'light' | 'dark'` and `resolved: 'light' | 'dark'`. Auto follows `prefers-color-scheme`. The mode is stored in `localStorage` and the resolved theme is written to `data-theme` on `<html>` for CSS. An inline pre-paint script in `index.html` applies the stored theme before CSS loads, so there's no flash of the wrong theme on reload.

**Dev URL helpers** — `?theme=light|dark|auto` overrides the stored mode (useful for shareable screenshots). `?demo=1` auto-loads the demo dataset on first paint.

## AI Integration

### What the AI does

Groq is used **only** for Insights. CSV import never sends merchant names or individual rows to the model.

1. **Categorization (client-side, not AI)** — on import, `categorizeByKeyword()` maps merchant strings to categories. Unrecognised merchants become `Other`. This path is fully local.
2. **Pattern detection** — given this month's totals per category and last month's, identify the largest *change*, not the largest category.
3. **Suggestions** — translate one specific pattern into one specific, non-judgmental recommendation, with an estimated impact in the user's currency.

### What the AI sees

**Only aggregated numbers.** The request body sent to `/api/ai/insights` is a zod-validated `InsightsRequest`:

```ts
{
  currency: '₹',
  currentMonth: '2026-08',
  currentMonthSpending: 5000,
  lastMonthSpending: 4000,
  monthOverMonthRatio: 0.25,
  categoryBreakdown: [{ category: 'Food', thisMonth: 3000, lastMonth: 1500 }, ...],
  budgetWarnings: [{ category: 'Food', limit: 2500, spent: 3000, percentUsed: 1.2 }],
  totalIncomeThisMonth: 10000
}
```

The AI never sees merchant names, specific dates, or anything that could identify a single transaction. This is documented in-app under **Settings → Privacy**.

### Prompt design

The system prompt is in `src/services/ai/prompts.ts` and includes:

* Explicit role ("careful, non-judgmental personal-finance analyst")
* Strict rules: base every claim on the data, no investment/tax advice, no moralising language
* Exact JSON schema for the response
* Severity guide (info / positive / warning)
* Currency symbol substitution

The model is asked to return `response_format: { type: "json_object" }` (Llama 3.3 supports this). The response is then parsed and validated against a `zod` schema (`InsightsResponseSchema`) before being returned to the client. Invalid responses fall back to the deterministic function.

### API protection

The AI endpoint is deliberately kept narrow and server-side:

* `GROQ_API_KEY` exists only in the Vercel serverless environment.
* Requests must use `POST`.
* Incoming requests are validated using `InsightsRequestSchema`.
* Request fields have explicit bounds, including a maximum of 20 category breakdown entries and 20 budget warning entries.
* AI output is also bounded, with a maximum of 5 insights.
* Individual generated strings have maximum lengths to keep the response predictable for the UI.
* The upstream Groq request has a 25-second `AbortController` timeout.
* Groq `429` responses are handled explicitly.
* The endpoint is non-streaming and therefore does not require a streaming-specific `maxDuration` configuration.

These protections limit the size and cost of individual requests while keeping the architecture simple enough for a small portfolio application.

### Fallback

If the AI request fails for any reason (network, rate limit, misconfigured key, invalid response, schema mismatch), the UI calls `buildFallbackInsights()` which applies the same severity rules using only the aggregated numbers. The UI shows a small "Built-in analysis (AI unavailable)" pill so the user knows what they're looking at.

## How AI Tools Built This

AI coding tools were used as development assistants throughout the project rather than as an autonomous replacement for implementation or verification.

They were used for:

* generating and refining React/TypeScript implementation ideas;
* debugging TypeScript, React, Vite, and deployment issues;
* proposing component structures and vanilla-CSS approaches;
* reviewing accessibility concerns and suggesting semantic HTML, ARIA attributes, keyboard behavior, and focus states;
* helping design and refine the AI prompt/schema architecture;
* generating test cases and identifying edge cases for CSV parsing and local storage;
* reviewing Lighthouse and WAVE findings;
* assisting with documentation and README structure.

Generated suggestions were reviewed, adapted, and tested against the actual application. The final implementation, design decisions, verification, and acceptance of changes remained under manual control.

The AI feature inside BuckDuck is also intentionally separate from the AI tools used during development: BuckDuck uses Groq/Llama 3.3 70B at runtime to generate spending insights, while development-time AI tools were used to assist with building and reviewing the application.

## Local Setup

Requires **Node 20+** (tested on Node 24).

```bash
git clone https://github.com/Abhi-Codz/BuckDuck_A-FlyRank-Capstone-Project.git
cd BuckDuck_A-FlyRank-Capstone-Project
npm install
cp .env.example .env.local        # optional — see below
npm run dev
```

The dev server starts on `http://localhost:5173`. Click **Settings → Load demo data** to populate the dashboard, then **Insights → Get insights** to try the AI. Or open `http://localhost:5173/?demo=1&theme=dark` to land directly on a populated dark dashboard.

### Environment variables

| Variable       | Required?         | Default                   | Notes                                                                                    |
| -------------- | ----------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `GROQ_API_KEY` | Optional (in dev) | —                         | Set to call the real AI. If unset, the app still works using the deterministic fallback. |
| `GROQ_MODEL`   | No                | `llama-3.3-70b-versatile` | Override the model.                                                                      |

In production (`/api/ai/insights` on Vercel), `GROQ_API_KEY` **must** be set or every AI call returns a `500 misconfigured` response.

## Testing

```bash
npm test              # run all tests once
npm run test:watch    # watch mode
npm run test:coverage # with v8 coverage
```

The test suite covers:

* **Calculations** (`utils/calculations.test.ts`) — balance, monthly spending, month-over-month, category totals, budget usage thresholds (safe / warning / danger / over), savings progress, recent transactions.
* **CSV parser** (`services/csv.test.ts`) — valid CSV, missing columns, invalid rows, duplicates, quoted fields, keyword categorizer, **PhonePe statement with preamble rows**, **unknown header diagnostic**.
* **AI client** (`services/ai/client.test.ts`) — schema-validated fallback, mocked fetch (valid response, invalid JSON, network error).
* **Dashboard component** (`pages/Dashboard.test.tsx`) — empty state, populated state.
* **Dock component** (`components/layout/Dock.test.tsx`) — all routes render, `aria-current` follows the active route, theme toggle is present.

The Transactions page intentionally has no unit test — its logic lives in the pure `useMemo` and the rendered DOM is verified visually at three breakpoints (1280px, 720px, 360px).

## Accessibility

Targeted at **WCAG 2.1 AA**.

* Skip-link to main content (`AppShell.tsx`).
* Semantic landmarks: `<aside>` for sidebar, `<main id="main">` for content, `<nav aria-label>` for nav.
* All buttons have accessible names (`aria-label` where the visible text is ambiguous).
* Status pills use text + color, never color alone.
* Form fields have associated `<label>`s.
* Budget thresholds communicated via text ("75%+", "Over") in addition to color.
* Progress bars have `role="progressbar"`, `aria-valuenow/min/max`, and `aria-label`.
* `prefers-reduced-motion` respected — transitions and animations are disabled.
* Keyboard navigation works (Tab, Enter, Space).
* Visible focus states on every interactive element.
* **44pt minimum touch targets** (Apple HIG / WCAG 2.5.5) on every button, input, and nav link.
* Color contrast: brand sage on cream in light mode and brand sage on dark gray in dark mode both pass AA for body text and large headings.

## Device-native behaviour

* **Dark mode** follows `prefers-color-scheme` by default; users can override with the theme toggle (auto / light / dark). Every token has both light and dark variants. `theme-color` meta tags swap too, so the iOS / Android status bar matches.
* **Layout** — macOS Finder-style vertical sidebar on desktop (≥900px) with translucent surface + backdrop blur. Floating glass dock on mobile (<900px) with the same blur. Both include `env(safe-area-inset-bottom)` padding for notched devices.
* **Touch targets** are 44px minimum everywhere.
* **PWA manifest** (`public/manifest.webmanifest`) for "Add to Home Screen". iOS gets `apple-mobile-web-app-capable` and an Apple touch icon.
* **Native form controls** with `color-scheme: light dark` so pickers, the date input, and selection colors follow the system.
* **`-webkit-tap-highlight-color: transparent`** + custom focus styles = no blue flash on tap.
* **`overscroll-behavior-y: contain`** on the body = no rubber-band on the page itself; inner scrollers bounce naturally.

## Performance

Production build is **404 KB / 120 KB gzipped** — well within Vite's defaults. No images shipped (favicon is inline SVG, demo data is generated client-side). React 19 + Vite 8 handle the routing and code-splitting.

A Lighthouse mobile audit recorded:

* **Performance: 88**
* **Accessibility: 95**
* **Best Practices: 96**
* **SEO: 91**

The same audit recorded:

* **FCP: 2.0 s**
* **LCP: 2.0 s**
* **TBT: 0 ms**
* **CLS: 0**
* **Speed Index: 16.4 s**

The most notable Lighthouse diagnostics were render-blocking requests, the Google Fonts stylesheet, and unused JavaScript. These were documented during the accessibility/performance audit without introducing changes that could unnecessarily affect the existing application.

To run the Lighthouse audit locally: build with `npm run build`, serve with `npm run preview`, and run Lighthouse in Chrome DevTools.

## Deployment

Designed for **Vercel**.

1. Push the repo to GitHub.
2. Import the repo in Vercel.
3. Add `GROQ_API_KEY` to **Project Settings → Environment Variables**.
4. Deploy. Vercel builds the Vite application and serves the `/api/*` serverless functions.

The current production deployment is:

**https://buckduck-ecru.vercel.app/**

For rollback and deployment verification, see `DEPLOYMENT_CHECKLIST.md`.

## Project Structure

```text
src/
  components/
    layout/AppShell.tsx      # Sidebar (desktop) + Dock (mobile) + main outlet
    layout/Sidebar.tsx       # macOS Finder-style vertical nav for ≥900px
    layout/Dock.tsx          # Floating glass dock for <900px
    ui/primitives.tsx        # Card, Button, Pill, ProgressBar, EmptyState, ErrorBanner, NoteBanner, Spinner
    ui/ThemeToggle.tsx       # auto / light / dark cycle, adapts to sidebar or dock
  data/
    categories.ts            # Category metadata
    demoTransactions.ts      # 3-month anchored demo dataset
  hooks/
    useAppData.tsx           # AppData context + reducer
    useTheme.ts              # auto/light/dark + localStorage + system follow
  pages/
    Dashboard.tsx
    Transactions.tsx
    Budgets.tsx
    Savings.tsx
    Insights.tsx
    Settings.tsx
  services/
    csv.ts                   # CSV parser + keyword categorizer
    storage.ts               # localStorage with corruption recovery + version envelope
    ai/
      client.ts              # fetch + zod validate + fallback
      prompts.ts              # System + user prompt templates
      schemas.ts              # zod schemas for request/response
  test/
    setup.ts
  types/
    index.ts
  utils/
    calculations.ts          # Pure functions
    format.ts                # Money / date formatters
  index.css                  # Design tokens, sidebar, dock, primitives (vanilla CSS)
api/
  ai/
    insights.ts              # Vercel serverless: Groq proxy
vite-plugins/
  api-dev.ts                 # Dev-mode mirror of /api/ai/insights
public/
  manifest.webmanifest       # PWA manifest
  favicon.svg               # BuckDuck mark
audit/                       # Lighthouse + axe output, screenshots, capture.sh
DEPLOYMENT_CHECKLIST.md
REFLECTION.md
README.md
```

## Known Limitations

* **No real bank/UPI integration.** v1 is CSV-only. The transaction-import layer is structured so a real provider could be added later without rewriting the app.
* **Local storage only.** Data is per-device, per-browser. No multi-device sync, no accounts.
* **AI quality depends on the model.** The AI provider's quotas and limits can change. The deterministic fallback keeps the app useful regardless.
* **CSV format variance.** The parser handles the common shape (`date, merchant, amount, type, category?, note?`) with quoted fields, plus PhonePe statement exports (auto-detected, with preamble-line skipping). Heavily customised bank exports from other providers may need reformatting — only the two documented formats are supported.
* **One currency, one locale.** Formatters assume ₹ and `en-IN` conventions.

## Future Improvements

* Real bank/UPI provider integration (Account Aggregator, Setu, etc.) behind a feature flag.
* Cloud sync with authenticated accounts.
* Recurring-transaction detection.
* Multi-account support.
* Editable categories.
* More sophisticated budget types (weekly, per-paycheck).
* Anomaly detection (a single very large transaction vs the user's baseline).
* A small service worker for offline mode (PWA manifest is already in place).

## License

MIT — do what you want, no warranty.

## Acknowledgements

* Llama 3.3 70B by Meta, served by Groq.
* This is a portfolio capstone, not a financial product. Nothing in this app is investment, tax, or professional financial advice.
