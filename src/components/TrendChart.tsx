"use client";
import {
  ResponsiveContainer, ComposedChart, Line, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from "recharts";

interface Point { date: string; revenue: number; ad_spend: number; }

function shortDate(d: string) {
  const [, , day] = d.split("-");
  return `Nov ${parseInt(day)}`;
}

function fmtK(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(v);
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--surface-2)",
      border: "1px solid var(--border-mid)",
      borderRadius: 8,
      padding: "10px 14px",
      fontSize: 12,
      boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
    }}>
      <div style={{ color: "var(--text-2)", marginBottom: 8, fontWeight: 500 }}>{shortDate(String(label))}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ display: "flex", justifyContent: "space-between", gap: 24, marginBottom: 4 }}>
          <span style={{ color: "var(--text-2)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, display: "inline-block" }} />
            {p.name}
          </span>
          <span style={{ color: "var(--text-1)", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
            ฿{p.value.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function TrendChart({ trend }: { trend: Point[] }) {
  return (
    <div style={{ background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)", padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)", letterSpacing: "0.01em" }}>Revenue vs Ad Spend</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>Daily · Nov 2–29, 2026 · THB</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 11, color: "var(--text-2)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 10, height: 3, background: "#10b981", borderRadius: 2, display: "inline-block" }} /> Net Revenue
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 10, height: 10, background: "rgba(59,130,246,0.5)", borderRadius: 2, display: "inline-block" }} /> Ad Spend
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={trend} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tick={{ fill: "var(--text-3)", fontSize: 10, fontFamily: "inherit" }}
            tickLine={false}
            axisLine={false}
            interval={3}
          />
          <YAxis
            tickFormatter={fmtK}
            tick={{ fill: "var(--text-3)", fontSize: 10, fontFamily: "inherit" }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="ad_spend" fill="rgba(59,130,246,0.35)" name="Ad Spend" radius={[2, 2, 0, 0]} maxBarSize={16} />
          <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={false} name="Net Revenue" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
