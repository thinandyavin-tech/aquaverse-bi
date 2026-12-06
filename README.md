# Aquaverse BI Dashboard

AI-powered business intelligence dashboard for Columbia Pictures Aquaverse. Combines advertising, ticket sales, and website analytics data for Thailand and India markets.

## Setup

```bash
npm install
```

**To enable the AI assistant**, add your Anthropic API key to `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Without a key, the assistant falls back to a rule-based mode (still handles out-of-range dates correctly).

## Run

```bash
npm run dev       # dev server at http://localhost:3000
npm run build     # production build
npm start         # production server
npm test          # run test suite (11 tests)
```

## Architecture

```
src/
  lib/
    data.ts       Server-side CSV parsing (papaparse) + typed interfaces
    kpis.ts       All KPI calculations — no averaging of averages, ratios-of-sums only
  app/
    page.tsx      Client dashboard: market filter + data fetch
    api/
      data/       GET /api/data?market=All&start=...&end=...  → KPIs, campaign table, trend, week comparison
      chat/       POST /api/chat { question, filters }         → Claude claude-sonnet-4-6 or rule-based fallback
  components/
    KPICards      6 headline metrics
    TrendChart    Daily revenue + ad spend (Recharts ComposedChart)
    CampaignTable Sortable table with CTR, CPC, CPA, ROAS per campaign
    WeekComparison WoW table: 23–29 Nov vs 16–22 Nov with % change
    AIAssistant   Chat widget with 5 sample questions
tests/
  kpis.test.ts    11 Vitest tests: KPI accuracy, market filters, zero-denominator, out-of-range
data/
  campaigns.csv, ad_performance_daily.csv, ticket_sales_daily.csv, website_analytics_daily.csv
```

## KPI Definitions (per spec)

| Metric | Calculation |
|---|---|
| Total Revenue | `SUM(net_revenue_thb)` — all channels, no double-counting |
| Ad Spend | `SUM(spend_thb)` from ad_performance |
| Paid ROAS | `SUM(attributed_net_revenue_thb) / SUM(spend_thb)` |
| CTR | `SUM(clicks) / SUM(impressions)` |
| CPC | `SUM(spend_thb) / SUM(clicks)` |
| CPA | `SUM(spend_thb) / SUM(attributed_orders)` |
| Website CVR | `SUM(website_orders) / SUM(sessions)` |
| WoW Change | `(last − prior) / prior × 100%` |

All ratios return `null` (shown as N/A) when denominator is zero.

## AI Assistant

- Uses Claude claude-sonnet-4-6 via `@anthropic-ai/sdk`
- Pre-aggregates all data into a structured context string (full period, both markets, week comparison, channel breakdown, all 6 campaigns)
- System prompt enforces: cite sources, use exact figures, return "no data" for out-of-range dates, no invented metrics
- Supports all 5 required questions from the brief

## Trade-offs & Limitations

- **Data is in-process**: CSVs are parsed server-side at startup and cached in memory. For production, replace with a database.
- **No date range picker on the UI**: The filter is market-only; date range defaults to the full 28-day dataset. The API supports custom date ranges via query params.
- **Week comparison is fixed**: Always 23–29 Nov vs 16–22 Nov per spec; not dynamically computed from the current filter.
- **Attributed revenue is not additive with total revenue**: This is enforced in the data model — `paid_web` sales reconcile to ad-attributed figures, and they are not double-counted.
