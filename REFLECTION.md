# Reflection — BuckDuck Capstone

**Heuchler - Mishra, Abhinav** · ~1 week of focused build time (this session) · React 19 / Vite 8 / TypeScript / Groq (Llama 3.3 70B) [I'll perhaps switch to Claude later].

## What was hardest, and why?

(This section's AI summarized, so please bear with me:)
The hardest part was not the React or the AI, since LLMs can tackle that easily, these days. It was the **discipline of not building more**. The spec had 33 sections; the brief had six routes, three AI jobs, CSV import, budgets, goals, accessibility, tests, deployment. That's a six-week project if you do all of it. The first version of `package.json` had every dependency; the first page list had Settings, Transactions, Budgets, Savings, Insights, and three sub-views of Settings. The trap is that each piece is small and each one is fun to build, and the failure mode is shipping a half-broken "everything" instead of a polished "one thing."

The decision that hurt most was cutting. I cut edit transaction, custom categories, recurring-payment detection, and a full Settings page. Each of those is a real feature. None of them was the hero flow. The hero flow is *demo data → dashboard → one specific AI insight*, and every hour spent on a feature that doesn't tighten that flow is an hour stolen from it.

The second hardest part was the AI integration. The technical bits are easy — a Vercel serverless function calling Groq, zod-validating the response. The hard bit was the **prompt**. A weak prompt returns a useless insight or, worse, a confident wrong one. I rewrote the system prompt three times before it stopped producing generic advice ("track your expenses more carefully") and started producing grounded ones ("you spent ₹1,400 more on food delivery this month — that's about 4 extra Swiggy orders. Two fewer dinners/week would close the gap"). The single highest-leverage thing in the prompt is the explicit rule: *"base every claim on the numbers provided. Never invent amounts."* Without that line, the model invents merchants and the JSON parses but the insight is a lie.

## What I'd do differently next time?

1. **Lock the hero flow first, before the calculator.** I built `calculations.ts` with seven pure functions before I had decided what the dashboard would show. If I started again, I'd write a single Storybook-style component — empty dashboard, three transactions, click "Get insights" and only build the data layer needed to make that component render. The other functions are still useful, but they were YOLO'd, not designed.

2. **Write the AI request contract first, then the UI.** I had built the dashboard cards with hard-coded copy before the AI service existed. When the AI came online, the data flow was a one-way shove from the dashboard into a request. The cleaner order is: write the request schema, write the system prompt, get one real AI response in your hand, *then* design the cards around what the response actually looks like. AI outputs are not under your control; design for them.

3. **Test the AI failure path before the success path.** I wrote `buildFallbackInsights` late, when the AI was already working. That was backwards. The fallback is what the user sees 90% of the time (no key, rate-limited, network down, schema mismatch). Build the fallback first. Make it good enough that the user doesn't even want the AI. Then add the AI on top, as a strict improvement.

4. **Enable `"strict": true` on day one.** I added it at the end and TypeScript immediately flagged 20+ real issues I'd papered over — `noUncheckedIndexedAccess` alone is worth the upgrade. Every one of them was a place where the code would have crashed on unusual input in production. The portfolio reviewer will look for this. More importantly, the next person who edits the code won't accidentally re-introduce the bug.

5. **Update  the README whilst building, and not after.** Unfortunately, I wrote the entire README rather after I built it. Would prefer documenting whilst the process, since I had to update thrice.

## What surprised me?

**The thing I didn't expect to care about: the localStorage envelope.** I almost wrote the storage layer as a raw JSON blob. Then I asked "what if the user upgrades the app and the shape changes?" and added a `{ version, data }` envelope with a `safeParse()` that returns `null` on any corruption. That single decision turned the "the app crashed because localStorage is from an old version" bug into a "the app shows an empty state and lets you start fresh" feature. It's three lines of code. It's the kind of thing that separates a portfolio piece from a production app.

The other surprise: **the demo dataset carried the whole demo.** The AI insight is only as good as the data it sees. I spent an hour hand-crafting 60+ transactions in `demoTransactions.ts` so the food-delivery spike and the transport spike were visible in the first month. Without that work, the AI would have returned "your spending looks normal" and the demo would have looked broken. The data *is* the demo, the AI is just the narrator.

## What I'd add if I had another week?

To be fair, it's on me, I didn't utilize the time properly. Eitherways:
- **Account Aggregator / Setu integration** behind a feature flag. The CSV importer was always a placeholder; the architecture (a `TransactionImporter` interface) is shaped to drop in a real provider without rewriting pages.
- **Recurring-transaction detection.** "This Swiggy ₹280 every Friday for 3 weeks" should auto-suggest a budget line.
- **A small service worker** for offline mode. PWA manifest is already in place; SW is the missing piece.

## One concrete thing I learned

**The AI is a feature, not a product.** I went in thinking the AI would be the centerpiece. After building it, the AI is a thin layer on top of a working app. The dashboard, the calculations, the budget warnings, the savings progress those are merely the product. The AI is the bit that turns numbers into a sentence. If you- well to be fair, I removed the AI tomorrow, the app would still be useful. That's the test of whether the AI is integrated meaningfully or just tacked on.

## On the visual layer (the second pass)

The first round shipped a working app with a placeholder UI: system fonts, a deep emerald brand (#0b3d2e), pure-white / pure-black surfaces. It was correct but it looked like a 2018 internal tool. I went back and the design iteration was its own little arc.

**The font choice broke first.** I picked Yuseva One because it looked distinctive in Google Fonts' preview, I often use it for the posters of my short films I direct. Once it rendered in the app, the headings read as too thin. Yuseva only ships at 400 weight, so there's no "bold" you can push to. I swapped to Playfair Display at 600/700/800, that's what I'm concurrently using for my in development Portfolio as-well. High-contrast serif + monospace is a classic editorial combo, and Playfair has real weight options so h1-h6 can have actual hierarchy. The lesson: check that the display font you picked has the weights you need *before* you wire it up. A font with no bold is not a "display" font, it's a delicate font.
Also I used Courier Prime like text, to replicate that screenplay element. Yes, I write my own screenplays for the film.

**The dock experiment taught me about context.** I built a Mac-style floating dock with cursor-distance magnification. I mean, then again as apparent the entire website is MAC inspired, however on the contrary the maginfication was slightly too flashy for the look I was trying to achieve, based on it's minimal functionality. The user is reading their budget breakdown; an animated icon bar at the bottom of the screen demands attention. I went back and split the nav by viewport:  macOS Finder style vertical sidebar on desktop, floating glass dock on mobile. The sidebar is the right shape for a 1280px+ screen (you scan it, you click, you move on). The dock is the right shape for a 390px screen (no other place to put it). The magnification is gone. Active state is a 3px brand-colored left bar with a tinted background..Uunderstated, you know where you are without being shouted at.

**The palette softening is the part I should have started with.** This gets interesting, I built the dark mode with `#0f1419` (near black) and a saturated `#34a87a` brand. Looked great in screenshots. Used it for ten minutes and my eyes hurt. Here's the fix: warm off-white `#f6f3ec` for the light bg, dark warm gray `#1d2027` for the dark bg, a desaturated sage `#4a7a64` / `#6fa68a` for the brand. No pure black, no pure white, no neon green. The lesson: "Freak around, and find out." That's what one of the colorists told me. I rather settled with a color pallet that soothed my eyes.

**The inline-style layout debt catches up with you.** Every page used inline `style={{ marginBottom: 'var(--space-4)' }}` and friends. It worked, but when I wanted to change the rhythm — say, bump the gap between grid sections from 16px to 24px — I had to grep across six files. The next refactor is to extract a small set of layout components (`<Stack>`, `<Grid>`, `<Inline>`) and replace the inline styles. It's the kind of debt you only notice when the design is "almost done" and you want to change one number across the whole app.

The visual layer is still moving. I expect another two passes before it feels right: extract the layout primitives, add a true empty-state illustration, and probably one more theme pass once I see it on a real laptop for a week.

## What a real user broke (and what I learned)

After the v1 ship, I recommended the webapp to a friend with an evident PhonePe / UPI statement. However to my embarassment the import failed with `Missing required column: date, merchant, amount, type` - the exact opposite of what the error implied. The parser, test cases, and data models were correct. The problem was that **I'd never tested against a real export.** I certainly had  tested against the shape I assumed a bank/PhonePe export would have. PhonePe, naturally, prepends two metadata lines and a blank row before the column header, so the parser saw `["Transaction Statement for xxxxMobile Number"]` as the header, found no `date` column, and bailed.

Through LLM debugging, the fix was a `findHeaderRow()` helper that scans for the first row containing the `(date, amount, merchant-or-transaction-details)` signature instead of blindly trusting `rows[0]`. After that, the PhonePe format was automatically detected alongside the BuckDuck format, the existing `parsePhonePeCsv` branch triggered, and 153 transactions imported smoothly.

The lesson, in two parts:

1. **Test with the mess you receive, not the mess, you assume of.** My CSV tests all started with a clean header. Real exports have titles, version lines, blank rows, BOMs, and CRLF endings. The fix wasn't to harden the parser against every quirk. Tt was to test the *one* quirk that matters (the preamble) and let the rest fail loudly.
2. **The error message was right about the symptom but wrong about the cause.** Yeah, "Missing required column" is technically true if the header row is wrong, but a user reading it will assume *they* formatted the file wrong. The honest error would be: *"We couldn't find a header row. Make sure this is a BuckDuck CSV or a PhonePe statement."* I left the existing error in place for the genuine missing column case (it's the right message there) and let the new `findHeaderRow` only TRIGGER when the file is at least structured like a known format.

I also added a `NoteBanner` in the same session, because the "AI not configured" message was being styled as a red `ErrorBanner` with `role="alert"`..screen readers were announcing a configuration note as instead a system error. Two issues posts, singular session, both caught by a real user instead of by me. That's factually a strong argument for shipping earlier.
