"use client";
import { useEffect, useState } from "react";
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
  const [result, setResult] = useState<{ market: Market; data: DashboardData | null; error?: string } | null>(null);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/data?market=${market}&start=2026-11-02&end=2026-11-29`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: DashboardData) => { if (!ignore) setResult({ market, data }); })
      .catch(() => {
        if (!ignore) setResult((prev) => ({ market, data: prev?.data ?? null, error: "Couldn't load dashboard data. Refresh to try again." }));
      });
    return () => { ignore = true; };
  }, [market]);

  // Keep the previous market's data on screen while switching, so the AI chat isn't unmounted.
  const loading = result?.market !== market;
  const data = result?.data ?? null;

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
        {result?.error && (
          <div role="alert" style={{ padding: "10px 14px", borderRadius: 8, background: "var(--negative-bg)", color: "#fda4af", fontSize: 12 }}>
            {result.error}
          </div>
        )}
        {!data ? (
          !result?.error && (
            <div style={{ textAlign: "center", paddingTop: 80, color: "var(--text-3)", fontSize: 13 }}>
              Loading…
            </div>
          )
        ) : (
          <>
            <div aria-busy={loading} style={{ display: "flex", flexDirection: "column", gap: 24, opacity: loading ? 0.55 : 1, transition: "opacity 150ms" }}>
              <KPICards kpis={data.kpis} lastWeek={data.lastWeekKPIs} priorWeek={data.priorWeekKPIs} />
              <TrendChart trend={data.trend} />
            </div>
            <div className="mid-grid">
              <div style={{ opacity: loading ? 0.55 : 1, transition: "opacity 150ms", minWidth: 0 }}>
                <WeekComparison lastWeek={data.lastWeekKPIs} priorWeek={data.priorWeekKPIs} market={result?.market ?? market} />
              </div>
              <AIAssistant filters={{ market, start: "2026-11-02", end: "2026-11-29" }} />
            </div>
            <div style={{ opacity: loading ? 0.55 : 1, transition: "opacity 150ms" }}>
              <CampaignTable rows={data.campaignTable} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
