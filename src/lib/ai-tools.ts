import { getCampaigns, getAds, getSales, getWeb, DATA_START, DATA_END } from "./data";
import { computeKPIs, computeCampaignTable, computeDailyTrend } from "./kpis";

const MARKETS = ["All", "Thailand", "India"] as const;
type Market = (typeof MARKETS)[number];

interface Period { start: string; end: string; market: Market; note?: string }

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const round = (n: number | null, digits = 2) =>
  n === null ? null : Math.round(n * 10 ** digits) / 10 ** digits;
const pct = (num: number, den: number) => (den > 0 ? round((num / den) * 100) : null);

// Clamps to the dataset and reports what was clamped, so the model states coverage instead of guessing.
export function resolvePeriod(args: Record<string, unknown>): Period | { error: string } {
  const start = typeof args.start === "string" ? args.start : DATA_START;
  const end = typeof args.end === "string" ? args.end : DATA_END;
  const market = typeof args.market === "string" ? args.market : "All";

  if (!(MARKETS as readonly string[]).includes(market)) {
    return { error: `Unknown market "${market}". Use All, Thailand or India.` };
  }
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) return { error: "Dates must be YYYY-MM-DD." };
  if (start > end) return { error: "start must be on or before end." };
  if (end < DATA_START || start > DATA_END) {
    return { error: `No data available for ${start} to ${end}. The dataset only covers ${DATA_START} to ${DATA_END}.` };
  }

  const s = start < DATA_START ? DATA_START : start;
  const e = end > DATA_END ? DATA_END : end;
  const note = s !== start || e !== end
    ? `Requested ${start} to ${end}, but data only exists for ${s} to ${e}. Figures cover that part only.`
    : undefined;
  return { start: s, end: e, market: market as Market, note };
}

function webFor(p: Period) {
  return getWeb().filter(
    (r) => r.date >= p.start && r.date <= p.end && (p.market === "All" || r.market === p.market)
  );
}

function getKpis(p: Period) {
  const k = computeKPIs(getAds(), getSales(), getWeb(), p.start, p.end, p.market);
  const web = webFor(p);
  const checkoutStarts = web.reduce((s, r) => s + r.checkout_starts, 0);
  const websiteOrders = web.reduce((s, r) => s + r.website_orders, 0);
  return {
    ticket_revenue_thb: round(k.total_revenue, 0),
    orders: k.total_orders,
    tickets_sold: k.total_tickets,
    ad_spend_thb: round(k.ad_spend, 0),
    ad_attributed_revenue_thb: round(k.attributed_revenue, 0),
    ad_attributed_orders: k.attributed_orders,
    paid_roas: round(k.paid_roas),
    sessions: k.sessions,
    checkout_starts: checkoutStarts,
    website_orders: websiteOrders,
    website_cvr_pct: pct(websiteOrders, k.sessions),
    checkout_start_rate_pct: pct(checkoutStarts, k.sessions),
    checkout_completion_pct: pct(websiteOrders, checkoutStarts),
  };
}

function getCampaignPerformance(p: Period) {
  return computeCampaignTable(getAds(), getCampaigns(), p.start, p.end, p.market)
    .sort((a, b) => (b.roas ?? -1) - (a.roas ?? -1))
    .map((c) => ({
      campaign_id: c.campaign_id,
      campaign_name: c.campaign_name,
      platform: c.platform,
      market: c.market,
      spend_thb: round(c.spend, 0),
      impressions: c.impressions,
      clicks: c.clicks,
      attributed_orders: c.attributed_orders,
      attributed_revenue_thb: round(c.attributed_revenue, 0),
      ctr_pct: c.ctr === null ? null : round(c.ctr * 100),
      cpc_thb: round(c.cpc),
      cpa_thb: round(c.cpa),
      roas: round(c.roas),
    }));
}

// Grouped by channel within the requested market scope, so shares always sum to 100%.
function getSalesByChannel(p: Period) {
  const groups: Record<string, { channel: string; orders: number; tickets_sold: number; revenue_thb: number }> = {};
  let total = 0;
  for (const r of getSales()) {
    if (r.date < p.start || r.date > p.end || (p.market !== "All" && r.market !== p.market)) continue;
    groups[r.channel] ??= { channel: r.channel, orders: 0, tickets_sold: 0, revenue_thb: 0 };
    groups[r.channel].orders += r.orders;
    groups[r.channel].tickets_sold += r.tickets_sold;
    groups[r.channel].revenue_thb += r.net_revenue_thb;
    total += r.net_revenue_thb;
  }
  return Object.values(groups).map((g) => ({
    ...g,
    revenue_thb: round(g.revenue_thb, 0),
    share_of_revenue_pct: pct(g.revenue_thb, total),
  }));
}

function getDaily(p: Period) {
  const sessionsByDate: Record<string, number> = {};
  for (const r of webFor(p)) sessionsByDate[r.date] = (sessionsByDate[r.date] ?? 0) + r.sessions;
  return computeDailyTrend(getAds(), getSales(), p.start, p.end, p.market).map((d) => ({
    date: d.date,
    ticket_revenue_thb: round(d.revenue, 0),
    ad_spend_thb: round(d.ad_spend, 0),
    sessions: sessionsByDate[d.date] ?? 0,
  }));
}

// One report per period means the model can't skip a dimension when explaining "why".
const HANDLERS: Record<string, (p: Period) => unknown> = {
  get_period_report: (p) => ({
    totals: getKpis(p),
    sales_by_channel: getSalesByChannel(p),
    campaigns: getCampaignPerformance(p),
  }),
  get_daily_trend: getDaily,
};

export function runTool(name: string, rawArgs: string) {
  const handler = HANDLERS[name];
  if (!handler) return { error: `Unknown tool ${name}` };

  let args: Record<string, unknown>;
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return { error: "Arguments were not valid JSON." };
  }

  const period = resolvePeriod(args);
  if ("error" in period) return period;
  const { note, ...scope } = period;
  return { scope, ...(note ? { note } : {}), data: handler(period) };
}

const periodParams = {
  type: "object",
  properties: {
    start: { type: "string", description: "First day, YYYY-MM-DD, inclusive" },
    end: { type: "string", description: "Last day, YYYY-MM-DD, inclusive" },
    market: { type: "string", enum: [...MARKETS] },
  },
  required: ["start", "end", "market"],
};

export const TOOL_DEFINITIONS = [
  {
    name: "get_period_report",
    description:
      "Everything for one period and market: totals (ticket revenue, orders, tickets, ad spend, ad-attributed revenue and orders, paid ROAS, sessions, website funnel), sales by channel (paid_web, direct_web, gate) with revenue shares, and every campaign's spend, CTR, CPC, CPA and ROAS sorted by ROAS. Call it once per period or market you need, in parallel.",
  },
  {
    name: "get_daily_trend",
    description: "Day-by-day ticket revenue, ad spend and website sessions for a period and market. Use for questions about specific days or trends within a period.",
  },
].map((t) => ({ type: "function" as const, function: { ...t, parameters: periodParams } }));
