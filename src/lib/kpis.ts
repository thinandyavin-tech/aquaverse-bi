import { AdRow, SalesRow, WebRow, Campaign } from "./data";

export interface KPISummary {
  total_revenue: number;
  total_orders: number;
  total_tickets: number;
  ad_spend: number;
  paid_roas: number | null;
  sessions: number;
  website_cvr: number | null;
  attributed_revenue: number;
  attributed_orders: number;
}

export interface CampaignRow {
  campaign_id: string;
  campaign_name: string;
  platform: string;
  market: string;
  spend: number;
  attributed_revenue: number;
  attributed_orders: number;
  impressions: number;
  clicks: number;
  ctr: number | null;
  cpc: number | null;
  cpa: number | null;
  roas: number | null;
}

export interface DailyPoint {
  date: string;
  revenue: number;
  ad_spend: number;
}

function inRange(date: string, start: string, end: string) {
  return date >= start && date <= end;
}

export function computeKPIs(
  ads: AdRow[],
  sales: SalesRow[],
  web: WebRow[],
  start: string,
  end: string,
  market: string // "All" | "Thailand" | "India"
): KPISummary {
  const filteredAds = ads.filter(
    (r) =>
      inRange(r.date, start, end) &&
      (market === "All" || r.campaign_id.startsWith(market === "Thailand" ? "TH" : "IN"))
  );
  const filteredSales = sales.filter(
    (r) =>
      inRange(r.date, start, end) &&
      (market === "All" || r.market === market)
  );
  const filteredWeb = web.filter(
    (r) =>
      inRange(r.date, start, end) &&
      (market === "All" || r.market === market)
  );

  const total_revenue = filteredSales.reduce((s, r) => s + r.net_revenue_thb, 0);
  const total_orders = filteredSales.reduce((s, r) => s + r.orders, 0);
  const total_tickets = filteredSales.reduce((s, r) => s + r.tickets_sold, 0);
  const ad_spend = filteredAds.reduce((s, r) => s + r.spend_thb, 0);
  const attributed_revenue = filteredAds.reduce((s, r) => s + r.attributed_net_revenue_thb, 0);
  const attributed_orders = filteredAds.reduce((s, r) => s + r.attributed_orders, 0);
  const sessions = filteredWeb.reduce((s, r) => s + r.sessions, 0);
  const website_orders = filteredWeb.reduce((s, r) => s + r.website_orders, 0);

  return {
    total_revenue,
    total_orders,
    total_tickets,
    ad_spend,
    paid_roas: ad_spend > 0 ? attributed_revenue / ad_spend : null,
    sessions,
    website_cvr: sessions > 0 ? website_orders / sessions : null,
    attributed_revenue,
    attributed_orders,
  };
}

export function computeCampaignTable(
  ads: AdRow[],
  campaigns: Campaign[],
  start: string,
  end: string,
  market: string
): CampaignRow[] {
  const campaignMap = Object.fromEntries(campaigns.map((c) => [c.campaign_id, c]));

  const filtered = ads.filter(
    (r) =>
      inRange(r.date, start, end) &&
      (market === "All" || campaignMap[r.campaign_id]?.market === market)
  );

  const byId: Record<string, Omit<CampaignRow, "ctr" | "cpc" | "cpa" | "roas">> = {};
  for (const r of filtered) {
    const c = campaignMap[r.campaign_id];
    if (!c) continue;
    if (!byId[r.campaign_id]) {
      byId[r.campaign_id] = {
        campaign_id: r.campaign_id,
        campaign_name: c.campaign_name,
        platform: c.platform,
        market: c.market,
        spend: 0,
        attributed_revenue: 0,
        attributed_orders: 0,
        impressions: 0,
        clicks: 0,
      };
    }
    byId[r.campaign_id].spend += r.spend_thb;
    byId[r.campaign_id].attributed_revenue += r.attributed_net_revenue_thb;
    byId[r.campaign_id].attributed_orders += r.attributed_orders;
    byId[r.campaign_id].impressions += r.impressions;
    byId[r.campaign_id].clicks += r.clicks;
  }

  return Object.values(byId).map((row) => ({
    ...row,
    ctr: row.impressions > 0 ? row.clicks / row.impressions : null,
    cpc: row.clicks > 0 ? row.spend / row.clicks : null,
    cpa: row.attributed_orders > 0 ? row.spend / row.attributed_orders : null,
    roas: row.spend > 0 ? row.attributed_revenue / row.spend : null,
  }));
}

export function computeDailyTrend(
  ads: AdRow[],
  sales: SalesRow[],
  start: string,
  end: string,
  market: string
): DailyPoint[] {
  const revenueByDate: Record<string, number> = {};
  const spendByDate: Record<string, number> = {};

  for (const r of sales) {
    if (!inRange(r.date, start, end)) continue;
    if (market !== "All" && r.market !== market) continue;
    revenueByDate[r.date] = (revenueByDate[r.date] || 0) + r.net_revenue_thb;
  }

  for (const r of ads) {
    if (!inRange(r.date, start, end)) continue;
    const camp_market = r.campaign_id.startsWith("TH") ? "Thailand" : "India";
    if (market !== "All" && camp_market !== market) continue;
    spendByDate[r.date] = (spendByDate[r.date] || 0) + r.spend_thb;
  }

  const dates = Array.from(new Set([...Object.keys(revenueByDate), ...Object.keys(spendByDate)])).sort();
  return dates.map((d) => ({
    date: d,
    revenue: revenueByDate[d] || 0,
    ad_spend: spendByDate[d] || 0,
  }));
}

export function fmt(n: number, decimals = 0) {
  return n.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

export function fmtPct(n: number | null) {
  if (n === null) return "N/A";
  return (n * 100).toFixed(2) + "%";
}

export function fmtRoas(n: number | null) {
  if (n === null) return "N/A";
  return n.toFixed(2) + "x";
}
