"use client";

interface KPIs {
  total_revenue: number;
  total_orders: number;
  ad_spend: number;
  paid_roas: number | null;
  sessions: number;
  website_cvr: number | null;
  attributed_revenue: number;
}

function fmt(n: number) { return n.toLocaleString("en-US", { maximumFractionDigits: 0 }); }
function wowPct(a: number, b: number): { val: string; up: boolean } | null {
  if (!b) return null;
  const pct = ((a - b) / b) * 100;
  return { val: (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%", up: pct >= 0 };
}

interface Metric {
  label: string;
  value: string;
  sub?: string;
  wowA?: number;
  wowB?: number;
}

function KPITile({ label, value, sub, wowA, wowB }: Metric) {
  const wow = wowA !== undefined && wowB !== undefined ? wowPct(wowA, wowB) : null;
  return (
    <div style={{
      flex: 1,
      padding: "20px 24px",
      borderRight: "1px solid var(--border)",
      minWidth: 0,
    }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
        {sub && <span style={{ fontSize: 11, color: "var(--text-3)" }}>{sub}</span>}
        {wow && (
          <span style={{
            fontSize: 11,
            fontWeight: 500,
            padding: "2px 6px",
            borderRadius: 4,
            background: wow.up ? "var(--positive-bg)" : "var(--negative-bg)",
            color: wow.up ? "var(--positive)" : "var(--negative)",
            fontVariantNumeric: "tabular-nums",
          }}>
            {wow.val} WoW
          </span>
        )}
      </div>
    </div>
  );
}

export default function KPICards({ kpis, lastWeek, priorWeek }: {
  kpis: KPIs;
  lastWeek: KPIs;
  priorWeek: KPIs;
}) {
  const metrics: Metric[] = [
    { label: "Net Revenue", value: `฿${fmt(kpis.total_revenue)}`, sub: "All channels", wowA: lastWeek.total_revenue, wowB: priorWeek.total_revenue },
    { label: "Total Orders", value: fmt(kpis.total_orders), sub: "All channels", wowA: lastWeek.total_orders, wowB: priorWeek.total_orders },
    { label: "Ad Spend", value: `฿${fmt(kpis.ad_spend)}`, wowA: lastWeek.ad_spend, wowB: priorWeek.ad_spend },
    { label: "Paid ROAS", value: kpis.paid_roas !== null ? kpis.paid_roas.toFixed(2) + "x" : "N/A", sub: "Attr. rev ÷ spend" },
    { label: "Sessions", value: fmt(kpis.sessions), wowA: lastWeek.sessions, wowB: priorWeek.sessions },
    { label: "Website CVR", value: kpis.website_cvr !== null ? (kpis.website_cvr * 100).toFixed(2) + "%" : "N/A", sub: "Orders ÷ sessions" },
  ];

  return (
    <div style={{
      display: "flex",
      background: "var(--surface)",
      borderRadius: 12,
      border: "1px solid var(--border)",
      overflow: "hidden",
    }}>
      {metrics.map((m, i) => (
        <KPITile key={m.label} {...m} />
      ))}
    </div>
  );
}
