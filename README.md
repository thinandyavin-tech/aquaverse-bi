# Aquaverse BI Dashboard

AI-powered business intelligence dashboard for Columbia Pictures Aquaverse, combining advertising,
ticket sales, and website analytics across Thailand and India markets (Nov 2–29, 2026).

**Live demo:** _(Vercel URL after deploy)_  
**GitHub:** https://github.com/thinandyavin-tech/aquaverse-bi

---

## Setup & Run

```bash
npm install
cp .env.local.example .env.local   # add your GROQ_API_KEY
npm run dev                         # http://localhost:3000
npm test                            # 11 tests, all passing
```

`.env.local`:
```
GROQ_API_KEY=gsk_...
```

Without a key, the AI assistant falls back to a rule-based mode that correctly handles
out-of-range date queries.

---

## What I Built

### Features

| Feature | Detail |
|---|---|
| Market filter | All / Thailand / India — reruns all aggregations server-side |
| KPI strip | 6 headline metrics with WoW delta badges (last wk vs prior wk) |
| Daily trend chart | Revenue line + Ad Spend bars, Nov 2–29 (Recharts ComposedChart) |
| Week-over-Week table | 23–29 Nov vs 16–22 Nov, 6 metrics with colour-coded change |
| Campaign table | Sortable by any column; CTR, CPC, CPA, ROAS per campaign with colour-coded ROAS |
| AI assistant | Natural-language Q&A backed by Groq (openai/gpt-oss-120b) with full data context |
| Tests | 11 Vitest unit tests covering KPI math, market filters, edge cases |

---

## Architecture

```
src/
  lib/
    data.ts        Server-side CSV parsing (papaparse) + typed interfaces + in-memory cache
    kpis.ts        All KPI calculations — ratios-of-sums only, no double-counting
  app/
    page.tsx       Client shell: market state + data fetch + layout
    api/
      data/        GET /api/data?market=&start=&end= → KPIs, campaign table, trend, WoW
      chat/        POST /api/chat { question, filters } → Groq or rule-based fallback
  components/
    KPICards       Horizontal KPI strip with WoW badges
    TrendChart     Daily revenue vs ad spend (Recharts)
    CampaignTable  Client-side sortable table, platform + market badges
    WeekComparison WoW comparison grid
    AIAssistant    Chat widget with suggested questions, animated loading state
data/
  *.csv            All 4 source CSVs committed to repo
tests/
  kpis.test.ts     11 Vitest tests
```

### Tech Stack

- **Next.js 15** (App Router) — TypeScript, server + client components
- **Recharts** — ComposedChart (Bar + Line), custom tooltip
- **PapaParser** — server-side CSV parsing with in-memory cache
- **Groq SDK** — `openai/gpt-oss-120b` model, ~4k token context window used
- **Vitest** — unit test suite
- **Tailwind CSS v4** — utility classes; inline CSS custom properties for theming

---

## KPI Definitions

| Metric | Formula | Note |
|---|---|---|
| Net Revenue | `SUM(net_revenue_thb)` | All channels; not additive with attributed revenue |
| Ad Spend | `SUM(spend_thb)` | From ad_performance_daily |
| Paid ROAS | `SUM(attributed_rev) / SUM(spend)` | Null if spend = 0 |
| CTR | `SUM(clicks) / SUM(impressions)` | Null if impressions = 0 |
| CPC | `SUM(spend) / SUM(clicks)` | Null if clicks = 0 |
| CPA | `SUM(spend) / SUM(attributed_orders)` | Null if attributed orders = 0 |
| Website CVR | `SUM(website_orders) / SUM(sessions)` | Null if sessions = 0 |
| WoW Change | `(last − prior) / prior × 100` | Null if prior = 0 |

**All ratios use ratio-of-sums** (not average-of-ratios) to avoid Simpson's paradox on multi-day
or multi-campaign aggregations.

---

## AI Assistant Design

The assistant gets a structured data context injected into every request:

- **Full-period KPIs** for All / Thailand / India
- **Week-over-week KPIs** for both windows and both markets
- **Channel breakdown** (paid_web / direct_web / gate) for last and prior week
- **Per-campaign aggregates** ranked by ROAS (all 6 campaigns, all metrics)

Rules enforced in the system prompt:
- Never invent data or causal explanations
- Return "no data available" for any date outside 2 Nov–29 Nov 2026
- Attributed revenue is a subset of total revenue, never additive
- Always cite source file, date range, and market scope

The raw CSV rows are excluded from context to fit within the free-tier token-per-minute limit
(8k TPM); the pre-aggregated summaries are sufficient to answer all spec questions.

---

## How I Approached This

### 1. Data model first

Before writing any UI, I read the DATA_DICTIONARY carefully. The key insight was
the join rule: data must be aggregated at the date+market level before joining across
sources — a naive row-level join multiplies records and inflates every metric. I also
noted that `paid_web` ticket sales are already counted in `net_revenue_thb`, so
attributed revenue from ads is a **subset**, not an addition.

### 2. KPI correctness over UI polish

I implemented and tested the KPI math (`kpis.ts`) before building any components.
The 11 tests cover:
- Multi-day aggregation correctness
- Market filter accuracy (campaign_id prefix, not a join)
- Zero-denominator edge cases returning null
- Out-of-range date queries returning zero/empty

This meant the numbers were trustworthy before the first screenshot was taken.

### 3. AI context strategy

The brief required a "real AI model" answering natural-language questions. The challenge:
the Groq free tier limits tokens-per-minute. My solution was to pre-compute every
meaningful aggregate (full period, both markets, both week windows, channel breakdown,
all 6 campaigns) into a compact structured string (~3k tokens), rather than dumping
raw CSV rows. The AI can answer every question in the brief from this context without
needing the raw data.

### 4. Design decisions

- **Dark navy theme** (`#07091f` base) — matches water park / nighttime entertainment feel,
  easier to read dense data tables than light themes
- **CSS custom properties** — single source of truth for all colours, works without a
  build step, easy to retheme
- **Inline WoW badges** — the brief asked for WoW comparison; I surfaced it directly on
  the KPI strip (green/red pill) so the most important signal is visible at a glance
  without requiring a scroll
- **ROAS colour coding** in the table — green (≥5×), blue (≥3.5×), amber (≥2.5×),
  red (<2.5×) — lets a reader scan the table in seconds

### 5. Trade-offs documented

| Decision | Alternative | Why I chose this |
|---|---|---|
| In-memory CSV cache | Database | Fastest for a 28-day, 4-file dataset; production would use Postgres |
| Fixed week windows | Dynamic relative ranges | The brief specifies the two windows explicitly |
| Groq free tier | Paid tier / other provider | Assessment context — key was provided, model chosen for best fit |
| No date range picker | Full date UI | Market filter covers the spec requirements; date params exist in the API |

---

## Tests

```bash
npm test
```

```
✓ computes total revenue correctly
✓ computes ROAS as attributed revenue / ad spend
✓ computes website CVR correctly
✓ filters by Thailand market
✓ filters by India market
✓ aggregates campaign spend correctly
✓ computes campaign CTR correctly
✓ filters campaigns by market
✓ returns null ROAS when spend is zero
✓ returns null CVR when sessions are zero
✓ returns zero metrics for out-of-range dates
```
