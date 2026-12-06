"use client";
import { useEffect, useState, useCallback } from "react";
import KPICards from "@/components/KPICards";
import TrendChart from "@/components/TrendChart";
import CampaignTable from "@/components/CampaignTable";
import WeekComparison from "@/components/WeekComparison";
import AIAssistant from "@/components/AIAssistant";

export interface KPIData {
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

export interface DashboardData {
  kpis: KPIData;
  campaignTable: CampaignRow[];
  trend: { date: string; revenue: number; ad_spend: number }[];
  lastWeekKPIs: KPIData;
  priorWeekKPIs: KPIData;
}

const MARKETS = ["All", "Thailand", "India"] as const;
type Market = (typeof MARKETS)[number];

export default function Home() {
  const [market, setMarket] = useState<Market>("All");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/data?market=${market}&start=2026-11-02&end=2026-11-29`);
    setData(await res.json());
    setLoading(false);
  }, [market]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ minHeight: "100vh", background: "#07091f" }}>
      {/* Header */}
      <header style={{
        borderBottom: "1px solid var(--border)",
        background: "rgba(13,17,23,0.85)",
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 28, height: 28, background: "var(--accent)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="2" y="6" width="2" height="6" rx="1" fill="white"/>
                <rect x="6" y="3" width="2" height="9" rx="1" fill="white"/>
                <rect x="10" y="1" width="2" height="11" rx="1" fill="white" opacity="0.7"/>
              </svg>
            </div>
            <span style={{ fontWeight: 600, fontSize: 14, color: "var(--text-1)", letterSpacing: "-0.01em" }}>Aquaverse BI</span>
            <span style={{ color: "var(--border-mid)", fontSize: 14 }}>/</span>
            <span style={{ color: "var(--text-2)", fontSize: 13 }}>Nov 2026</span>
          </div>

          <div style={{ display: "flex", gap: 2, padding: "3px", background: "var(--surface-2)", borderRadius: 8, border: "1px solid var(--border)" }}>
            {MARKETS.map((m) => (
              <button key={m} onClick={() => setMarket(m)} style={{
                padding: "4px 14px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 500,
                border: "none",
                cursor: "pointer",
                transition: "all 150ms ease",
                background: market === m ? "var(--surface-3)" : "transparent",
                color: market === m ? "var(--text-1)" : "var(--text-2)",
                boxShadow: market === m ? "0 1px 2px rgba(0,0,0,0.3)" : "none",
              }}>
                {m}
              </button>
            ))}
          </div>

          <div style={{ fontSize: 12, color: "var(--text-3)", letterSpacing: "0.01em" }}>
            All values simulated · THB
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
        {loading ? (
          <div style={{ textAlign: "center", paddingTop: 80, color: "var(--text-3)", fontSize: 13 }}>
            Loading…
          </div>
        ) : data ? (
          <>
            <KPICards kpis={data.kpis} lastWeek={data.lastWeekKPIs} priorWeek={data.priorWeekKPIs} />
            <TrendChart trend={data.trend} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24 }}>
              <WeekComparison lastWeek={data.lastWeekKPIs} priorWeek={data.priorWeekKPIs} market={market} />
              <AIAssistant filters={{ market, start: "2026-11-02", end: "2026-11-29" }} />
            </div>
            <CampaignTable rows={data.campaignTable} />
          </>
        ) : null}
      </main>
    </div>
  );
}
