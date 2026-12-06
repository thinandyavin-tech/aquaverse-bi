"use client";

interface KPIs {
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

function pct(a: number, b: number): { label: string; up: boolean } | null {
  if (!b) return null;
  const v = ((a - b) / b) * 100;
  return { label: (v >= 0 ? "+" : "") + v.toFixed(1) + "%", up: v >= 0 };
}

function fmt(n: number) { return n.toLocaleString("en-US"); }

interface RowData { label: string; last: number; prior: number; prefix?: string; decimals?: number; }

function Row({ label, last, prior, prefix = "", decimals = 0 }: RowData) {
  const change = pct(last, prior);
  const f = (n: number) => prefix + n.toLocaleString("en-US", { maximumFractionDigits: decimals });
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 0, alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
      <span style={{ fontSize: 12, color: "var(--text-2)" }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-1)", fontVariantNumeric: "tabular-nums", textAlign: "right", minWidth: 90 }}>{f(last)}</span>
      <span style={{ fontSize: 12, color: "var(--text-3)", fontVariantNumeric: "tabular-nums", textAlign: "right", minWidth: 90 }}>{f(prior)}</span>
      <div style={{ minWidth: 72, textAlign: "right" }}>
        {change ? (
          <span style={{
            fontSize: 11, fontWeight: 600,
            color: change.up ? "var(--positive)" : "var(--negative)",
            background: change.up ? "var(--positive-bg)" : "var(--negative-bg)",
            padding: "2px 7px", borderRadius: 4,
            fontVariantNumeric: "tabular-nums",
          }}>
            {change.label}
          </span>
        ) : <span style={{ fontSize: 11, color: "var(--text-3)" }}>—</span>}
      </div>
    </div>
  );
}

export default function WeekComparison({ lastWeek, priorWeek, market }: { lastWeek: KPIs; priorWeek: KPIs; market: string }) {
  return (
    <div style={{ background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)", padding: "20px 24px", display: "flex", flexDirection: "column" }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>
          Week-over-Week {market !== "All" ? `· ${market}` : ""}
        </div>
        <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3 }}>
          <span style={{ color: "var(--text-2)", fontWeight: 500 }}>Last:</span> Nov 23–29 &nbsp;·&nbsp; <span style={{ color: "var(--text-2)", fontWeight: 500 }}>Prior:</span> Nov 16–22
        </div>
      </div>

      {/* Column headers */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 0, paddingBottom: 8, borderBottom: "1px solid var(--border-mid)" }}>
        <span style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Metric</span>
        <span style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em", textAlign: "right", minWidth: 90 }}>Last wk</span>
        <span style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em", textAlign: "right", minWidth: 90 }}>Prior wk</span>
        <span style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em", textAlign: "right", minWidth: 72 }}>Change</span>
      </div>

      <Row label="Net Revenue" last={lastWeek.total_revenue} prior={priorWeek.total_revenue} prefix="฿" />
      <Row label="Total Orders" last={lastWeek.total_orders} prior={priorWeek.total_orders} />
      <Row label="Ad Spend" last={lastWeek.ad_spend} prior={priorWeek.ad_spend} prefix="฿" />
      <Row label="Attributed Revenue" last={lastWeek.attributed_revenue} prior={priorWeek.attributed_revenue} prefix="฿" />
      <Row label="Sessions" last={lastWeek.sessions} prior={priorWeek.sessions} />

      {/* ROAS inline */}
      {lastWeek.paid_roas !== null && priorWeek.paid_roas !== null && (() => {
        const change = pct(lastWeek.paid_roas, priorWeek.paid_roas);
        return (
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", alignItems: "center", paddingTop: 10 }}>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>Paid ROAS</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-1)", fontVariantNumeric: "tabular-nums", textAlign: "right", minWidth: 90 }}>{lastWeek.paid_roas.toFixed(2)}x</span>
            <span style={{ fontSize: 12, color: "var(--text-3)", fontVariantNumeric: "tabular-nums", textAlign: "right", minWidth: 90 }}>{priorWeek.paid_roas.toFixed(2)}x</span>
            <div style={{ minWidth: 72, textAlign: "right" }}>
              {change && <span style={{ fontSize: 11, fontWeight: 600, color: change.up ? "var(--positive)" : "var(--negative)", background: change.up ? "var(--positive-bg)" : "var(--negative-bg)", padding: "2px 7px", borderRadius: 4 }}>{change.label}</span>}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
