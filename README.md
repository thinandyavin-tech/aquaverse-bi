# Aquaverse BI Dashboard

AI-powered business intelligence dashboard for Columbia Pictures Aquaverse, combining advertising,
ticket sales and website analytics for Thailand and India (2–29 November 2026).

**Live demo:** https://aquaverse-bi.vercel.app
**GitHub:** https://github.com/thinandyavin-tech/aquaverse-bi

---

## Setup & Run

Requires Node.js 20+.

```bash
npm install
```

Create `.env.local` in the project root with a Groq API key (free at console.groq.com):

```
GROQ_API_KEY=gsk_...
```

```bash
npm run dev     # http://localhost:3000
npm test        # 16 tests
npm run build   # production build
```

Without a key the dashboard still works; the assistant answers with a short notice instead of AI analysis.

---

## What I Built

| Feature | Detail |
|---|---|
| Market filter | All / Thailand / India. Every figure is re-aggregated server-side |
| KPI strip | Net revenue, orders, ad spend, paid ROAS, sessions, website CVR, with week-over-week badges |
| Daily trend | Revenue line and ad spend bars, 2–29 Nov (Recharts) |
| Week-over-week | 23–29 Nov vs 16–22 Nov across six metrics, colour-coded change |
| Campaign table | Sortable on every column: spend, attributed revenue and orders, CTR, CPC, CPA, ROAS |
| AI assistant | Natural-language questions answered by an LLM that queries the data through tools |
| Tests | 16 Vitest tests: KPI maths, filters, edge cases, and the AI's data tools against the real CSVs |

---

## Architecture

```
src/
  lib/
    data.ts        CSV parsing (papaparse), typed rows, in-memory cache
    kpis.ts        KPI maths: ratios of sums, null on zero denominators
    ai-tools.ts    Tools the AI can call; date validation and clamping to the dataset
  app/
    page.tsx       Dashboard shell: market filter, data fetch, layout
    api/data/      GET  → KPIs, campaign table, daily trend, week comparison
    api/chat/      POST → Groq tool-calling loop
  components/      KPICards, TrendChart, WeekComparison, CampaignTable, AIAssistant
data/              The four source CSVs
tests/             kpis.test.ts, ai-tools.test.ts
```

**Stack:** Next.js 16 (App Router, TypeScript), Recharts, PapaParse, Groq SDK, react-markdown, Vitest.

---

## KPI Definitions

| Metric | Formula | Zero denominator |
|---|---|---|
| Net revenue | `SUM(net_revenue_thb)` across all channels | — |
| Ad spend | `SUM(spend_thb)` | — |
| Paid ROAS | `SUM(attributed_net_revenue_thb) / SUM(spend_thb)` | N/A |
| CTR | `SUM(clicks) / SUM(impressions)` | N/A |
| CPC | `SUM(spend_thb) / SUM(clicks)` | N/A |
| CPA | `SUM(spend_thb) / SUM(attributed_orders)` | N/A |
| Website CVR | `SUM(website_orders) / SUM(sessions)` | N/A |
| WoW change | `(last − prior) / prior` | N/A |

Every ratio is a ratio of sums, never an average of daily ratios, so multi-day and multi-campaign
figures stay correct. Each source is filtered and aggregated separately before any comparison,
so rows are never multiplied by a join. Ad-attributed revenue is a subset of ticket revenue
(`paid_web`) and is never added to it.

---

## AI Assistant

The assistant does not receive a fixed summary or canned answers. It gets a short system prompt
(dataset coverage, week definitions, campaign list, rules) and two tools:

| Tool | Returns |
|---|---|
| `get_period_report(start, end, market)` | Totals and website funnel, sales by channel with shares, every campaign's CTR / CPC / CPA / ROAS |
| `get_daily_trend(start, end, market)` | Day-by-day revenue, ad spend and sessions |

The model decides which periods and markets to request (in parallel), the server computes the
figures with the same tested functions the dashboard uses, and the model writes the analysis. For
"Why did ticket revenue decrease last week?" it requests both weeks and finds that Thailand Family
Tickets (TH-M01) fell from 5.39x to 1.15x ROAS while its spend rose. That figure isn't stored anywhere;
it's calculated on request.

**Guardrails**
- Dates outside 2–29 Nov return an explicit "no data" error from the tool; partly covered ranges are
  clamped and flagged, so the model can't fill gaps with guesses.
- The prompt requires every number to come from a tool result, forbids adding attributed revenue to
  ticket revenue, and asks for a `Source:` line (datasets, dates, market) on every answer.
- The current dashboard market filter is passed to the model as the default scope, and the last
  few messages are sent along so follow-ups ("and in India?") work.
- The UI shows which model and tools produced each answer.

**Model and rate limits.** Groq `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b` when
the first hits Groq's free-tier limit (8,000 tokens per minute per model). A typical question uses
about 1,000–6,000 tokens. If both models are limited the user is asked to wait a minute.

---

## Trade-offs

| Decision | Alternative | Reason |
|---|---|---|
| CSVs cached in memory | Database | Four small files; production would load them into Postgres or a warehouse |
| Tool calling | Whole dataset in the prompt | The raw data is about 14k tokens, over the free tier's 8k-per-minute limit, and tools give exact maths instead of LLM arithmetic |
| One broad report tool | Many narrow tools | Fewer round trips and tokens, and the model can't skip channel or campaign data when explaining a change |
| Fixed week windows | Date picker | The brief defines the two weeks; the API and tools already accept any range |
| No streaming | Streamed answers | Groq answers in a few seconds, and tool rounds have to finish before the answer starts anyway |

---

## Tests

```
✓ computeKPIs > aggregates total revenue correctly for all markets
✓ computeKPIs > computes paid ROAS as attributed_revenue / spend
✓ computeKPIs > computes website CVR as website_orders / sessions
✓ computeKPIs > filters by market correctly
✓ computeCampaignTable > aggregates spend across dates for a campaign
✓ computeCampaignTable > computes CTR as clicks / impressions
✓ computeCampaignTable > filters campaigns by market
✓ edge cases > returns null for ROAS when spend is zero
✓ edge cases > returns null for CVR when sessions is zero
✓ edge cases > returns empty results for dates outside the dataset
✓ edge cases > returns null ROAS for a campaign with zero spend
✓ AI data tools > refuses periods outside the dataset instead of returning zeros
✓ AI data tools > clamps a partly covered period and says so
✓ AI data tools > channel revenue reconciles to total ticket revenue (no double counting)
✓ AI data tools > scopes campaigns to the requested market
✓ AI data tools > rejects unknown markets, unknown tools and malformed arguments

Tests  16 passed (16)
```
