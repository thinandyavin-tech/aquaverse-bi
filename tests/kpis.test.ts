import { describe, it, expect } from "vitest";
import { computeKPIs, computeCampaignTable } from "../src/lib/kpis";
import { AdRow, SalesRow, WebRow, Campaign } from "../src/lib/data";

// Minimal fixture data
const campaigns: Campaign[] = [
  { campaign_id: "TH-M01", market: "Thailand", platform: "Meta", campaign_name: "TH Meta 1", objective: "Ticket sales" },
  { campaign_id: "IN-G01", market: "India", platform: "Google", campaign_name: "IN Google 1", objective: "Ticket sales" },
];

const ads: AdRow[] = [
  { date: "2026-11-02", campaign_id: "TH-M01", spend_thb: 1000, impressions: 10000, clicks: 200, attributed_orders: 5, attributed_net_revenue_thb: 5000, attributed_tickets: 10 },
  { date: "2026-11-03", campaign_id: "TH-M01", spend_thb: 2000, impressions: 20000, clicks: 400, attributed_orders: 10, attributed_net_revenue_thb: 10000, attributed_tickets: 20 },
  { date: "2026-11-02", campaign_id: "IN-G01", spend_thb: 500, impressions: 5000, clicks: 100, attributed_orders: 2, attributed_net_revenue_thb: 2000, attributed_tickets: 4 },
];

const sales: SalesRow[] = [
  { date: "2026-11-02", market: "Thailand", channel: "paid_web", orders: 5, tickets_sold: 10, net_revenue_thb: 5000 },
  { date: "2026-11-02", market: "Thailand", channel: "gate", orders: 3, tickets_sold: 6, net_revenue_thb: 3000 },
  { date: "2026-11-03", market: "Thailand", channel: "paid_web", orders: 10, tickets_sold: 20, net_revenue_thb: 10000 },
  { date: "2026-11-02", market: "India", channel: "paid_web", orders: 2, tickets_sold: 4, net_revenue_thb: 2000 },
];

const web: WebRow[] = [
  { date: "2026-11-02", market: "Thailand", sessions: 1000, paid_sessions: 800, checkout_starts: 60, website_orders: 8 },
  { date: "2026-11-03", market: "Thailand", sessions: 1200, paid_sessions: 900, checkout_starts: 70, website_orders: 10 },
  { date: "2026-11-02", market: "India", sessions: 500, paid_sessions: 400, checkout_starts: 30, website_orders: 2 },
];

// 1. KPI calculation test
describe("computeKPIs", () => {
  it("aggregates total revenue correctly for all markets", () => {
    const kpis = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-03", "All");
    // All sales rows sum: 5000 + 3000 + 10000 + 2000 = 20000
    expect(kpis.total_revenue).toBe(20000);
  });

  it("computes paid ROAS as attributed_revenue / spend", () => {
    const kpis = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-03", "All");
    // Attributed revenue: 5000 + 10000 + 2000 = 17000; spend: 1000 + 2000 + 500 = 3500
    const expected = 17000 / 3500;
    expect(kpis.paid_roas).toBeCloseTo(expected, 5);
  });

  it("computes website CVR as website_orders / sessions", () => {
    const kpis = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-03", "All");
    // website_orders: 8 + 10 + 2 = 20; sessions: 1000 + 1200 + 500 = 2700
    const expected = 20 / 2700;
    expect(kpis.website_cvr).toBeCloseTo(expected, 5);
  });

  it("filters by market correctly", () => {
    const kpis = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-03", "Thailand");
    // Only TH sales: 5000 + 3000 + 10000 = 18000
    expect(kpis.total_revenue).toBe(18000);
  });
});

// 2. Data aggregation / filter test
describe("computeCampaignTable", () => {
  it("aggregates spend across dates for a campaign", () => {
    const table = computeCampaignTable(ads, campaigns, "2026-11-02", "2026-11-03", "All");
    const th = table.find((r) => r.campaign_id === "TH-M01");
    expect(th?.spend).toBe(3000); // 1000 + 2000
    expect(th?.attributed_orders).toBe(15); // 5 + 10
  });

  it("computes CTR as clicks / impressions", () => {
    const table = computeCampaignTable(ads, campaigns, "2026-11-02", "2026-11-03", "All");
    const th = table.find((r) => r.campaign_id === "TH-M01");
    // clicks: 600, impressions: 30000
    expect(th?.ctr).toBeCloseTo(600 / 30000, 5);
  });

  it("filters campaigns by market", () => {
    const table = computeCampaignTable(ads, campaigns, "2026-11-02", "2026-11-03", "India");
    expect(table.length).toBe(1);
    expect(table[0].campaign_id).toBe("IN-G01");
  });
});

// 3. Zero-denominator / no-data tests
describe("edge cases", () => {
  it("returns null for ROAS when spend is zero", () => {
    const noSpendAds: AdRow[] = [
      { ...ads[0], spend_thb: 0, attributed_net_revenue_thb: 0 },
    ];
    const kpis = computeKPIs(noSpendAds, sales, web, "2026-11-02", "2026-11-02", "All");
    expect(kpis.paid_roas).toBeNull();
  });

  it("returns null for CVR when sessions is zero", () => {
    const noSessionsWeb: WebRow[] = [
      { ...web[0], sessions: 0, website_orders: 0 },
    ];
    const kpis = computeKPIs(ads, sales, noSessionsWeb, "2026-11-02", "2026-11-02", "All");
    expect(kpis.website_cvr).toBeNull();
  });

  it("returns empty results for dates outside the dataset", () => {
    const kpis = computeKPIs(ads, sales, web, "2025-01-01", "2025-01-31", "All");
    expect(kpis.total_revenue).toBe(0);
    expect(kpis.ad_spend).toBe(0);
    expect(kpis.paid_roas).toBeNull();
  });

  it("returns null ROAS for a campaign with zero spend", () => {
    const table = computeCampaignTable(
      [{ ...ads[0], spend_thb: 0, attributed_net_revenue_thb: 0 }],
      campaigns,
      "2026-11-02",
      "2026-11-02",
      "All"
    );
    expect(table[0].roas).toBeNull();
  });
});
