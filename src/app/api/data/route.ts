import { NextRequest, NextResponse } from "next/server";
import { getCampaigns, getAds, getSales, getWeb, DATA_START, DATA_END } from "@/lib/data";
import { computeKPIs, computeCampaignTable, computeDailyTrend } from "@/lib/kpis";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const market = searchParams.get("market") || "All";
  const start = searchParams.get("start") || DATA_START;
  const end = searchParams.get("end") || DATA_END;

  const campaigns = getCampaigns();
  const ads = getAds();
  const sales = getSales();
  const web = getWeb();

  const kpis = computeKPIs(ads, sales, web, start, end, market);
  const campaignTable = computeCampaignTable(ads, campaigns, start, end, market);
  const trend = computeDailyTrend(ads, sales, start, end, market);

  // Week comparison
  const lastWeekKPIs = computeKPIs(ads, sales, web, "2026-11-23", "2026-11-29", market);
  const priorWeekKPIs = computeKPIs(ads, sales, web, "2026-11-16", "2026-11-22", market);

  return NextResponse.json({ kpis, campaignTable, trend, lastWeekKPIs, priorWeekKPIs });
}
