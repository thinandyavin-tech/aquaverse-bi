"use client";
import { useState, type CSSProperties } from "react";

interface Row {
  campaign_id: string; campaign_name: string; platform: string; market: string;
  spend: number; attributed_revenue: number; attributed_orders: number;
  impressions: number; clicks: number;
  ctr: number | null; cpc: number | null; cpa: number | null; roas: number | null;
}

type SortKey = keyof Row;

function fmt(n: number) { return n.toLocaleString("en-US", { maximumFractionDigits: 0 }); }
function fmtN(n: number | null, dec = 2, suffix = "") {
  return n === null ? <span style={{ color: "var(--text-3)" }}>N/A</span> : <>{n.toFixed(dec)}{suffix}</>;
}

function roasColor(roas: number | null) {
  if (roas === null) return "var(--text-3)";
  if (roas >= 5) return "var(--positive)";
  if (roas >= 3.5) return "#60a5fa";
  if (roas >= 2.5) return "var(--amber)";
  return "var(--negative)";
}

export default function CampaignTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<SortKey>("roas");
  const [asc, setAsc] = useState(false);

  function toggleSort(key: SortKey) {
    if (sort === key) setAsc(p => !p);
    else { setSort(key); setAsc(typeof rows[0]?.[key] === "string"); }
  }

  const sorted = [...rows].sort((a, b) => {
    const av = a[sort];
    const bv = b[sort];
    if (av === null) return 1;
    if (bv === null) return -1;
    const diff = typeof av === "string" ? av.localeCompare(String(bv)) : av - (bv as number);
    return asc ? diff : -diff;
  });

  const cols: { label: string; key: SortKey; align?: "right" }[] = [
    { label: "Campaign", key: "campaign_name" },
    { label: "Platform", key: "platform" },
    { label: "Market", key: "market" },
    { label: "Spend ฿", key: "spend", align: "right" },
    { label: "Attr. Rev ฿", key: "attributed_revenue", align: "right" },
    { label: "Attr. Orders", key: "attributed_orders", align: "right" },
    { label: "CTR", key: "ctr", align: "right" },
    { label: "CPC ฿", key: "cpc", align: "right" },
    { label: "CPA ฿", key: "cpa", align: "right" },
    { label: "ROAS", key: "roas", align: "right" },
  ];

  const thStyle = (k: SortKey, align?: "right"): CSSProperties => ({
    padding: "10px 14px",
    textAlign: align ?? "left",
    fontSize: 10,
    fontWeight: 600,
    color: sort === k ? "var(--text-2)" : "var(--text-3)",
    textTransform: "uppercase",
    letterSpacing: "0.07em",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--border-mid)",
    background: "var(--surface-2)",
  });

  const tdStyle = (align?: "right"): CSSProperties => ({
    padding: "11px 14px",
    textAlign: align ?? "left",
    fontSize: 12,
    color: "var(--text-2)",
    borderBottom: "1px solid var(--border)",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  });

  return (
    <div style={{ background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)", overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>Campaign Performance</div>
        <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>Full period · Click column header to sort</div>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {cols.map(c => (
                <th
                  key={c.key}
                  style={thStyle(c.key, c.align)}
                  aria-sort={sort === c.key ? (asc ? "ascending" : "descending") : "none"}
                >
                  <button className="sort-btn" onClick={() => toggleSort(c.key)}>
                    {c.label}
                    <span aria-hidden style={{ width: 8 }}>{sort === c.key ? (asc ? "↑" : "↓") : ""}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => (
              <tr key={row.campaign_id} style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)" }}>
                <td style={{ ...tdStyle(), color: "var(--text-1)", fontWeight: 500 }}>{row.campaign_name}</td>
                <td style={tdStyle()}>
                  <span style={{
                    padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 500,
                    background: row.platform === "Google" ? "rgba(234,88,12,0.12)" : "rgba(99,102,241,0.12)",
                    color: row.platform === "Google" ? "#fb923c" : "#a5b4fc",
                  }}>
                    {row.platform}
                  </span>
                </td>
                <td style={tdStyle()}>
                  <span style={{
                    padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 500,
                    background: row.market === "Thailand" ? "rgba(59,130,246,0.12)" : "rgba(245,158,11,0.12)",
                    color: row.market === "Thailand" ? "#60a5fa" : "var(--amber)",
                  }}>
                    {row.market}
                  </span>
                </td>
                <td style={tdStyle("right")}>{fmt(row.spend)}</td>
                <td style={tdStyle("right")}>{fmt(row.attributed_revenue)}</td>
                <td style={tdStyle("right")}>{row.attributed_orders}</td>
                <td style={tdStyle("right")}>{row.ctr !== null ? (row.ctr * 100).toFixed(2) + "%" : <span style={{ color: "var(--text-3)" }}>N/A</span>}</td>
                <td style={tdStyle("right")}>{fmtN(row.cpc)}</td>
                <td style={tdStyle("right")}>{fmtN(row.cpa)}</td>
                <td style={{ ...tdStyle("right"), color: roasColor(row.roas), fontWeight: 700 }}>
                  {fmtN(row.roas, 2, "x")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
