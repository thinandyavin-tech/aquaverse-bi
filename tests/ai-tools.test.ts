import { describe, it, expect } from "vitest";
import { runTool } from "../src/lib/ai-tools";

interface Report {
  scope: { start: string; end: string; market: string };
  note?: string;
  data: {
    totals: { ticket_revenue_thb: number };
    sales_by_channel: { revenue_thb: number; share_of_revenue_pct: number }[];
    campaigns: { market: string }[];
  };
}

const report = (args: object) => runTool("get_period_report", JSON.stringify(args));

// These run against the real CSVs in /data, the same data the assistant answers from.
describe("AI data tools", () => {
  it("refuses periods outside the dataset instead of returning zeros", () => {
    const result = report({ start: "2026-10-01", end: "2026-10-31", market: "All" });
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toMatch(/No data available/);
  });

  it("clamps a partly covered period and says so", () => {
    const result = report({ start: "2026-10-20", end: "2026-11-05", market: "All" }) as Report;
    expect(result.scope).toMatchObject({ start: "2026-11-02", end: "2026-11-05" });
    expect(result.note).toMatch(/only exists/);
  });

  it("channel revenue reconciles to total ticket revenue (no double counting)", () => {
    const { data } = report({ start: "2026-11-02", end: "2026-11-29", market: "All" }) as Report;
    const channelTotal = data.sales_by_channel.reduce((s, c) => s + c.revenue_thb, 0);
    const shareTotal = data.sales_by_channel.reduce((s, c) => s + c.share_of_revenue_pct, 0);
    expect(Math.abs(channelTotal - data.totals.ticket_revenue_thb)).toBeLessThanOrEqual(data.sales_by_channel.length);
    expect(shareTotal).toBeCloseTo(100, 0);
  });

  it("scopes campaigns to the requested market", () => {
    const { data } = report({ start: "2026-11-02", end: "2026-11-29", market: "India" }) as Report;
    expect(data.campaigns.length).toBeGreaterThan(0);
    expect(data.campaigns.every((c) => c.market === "India")).toBe(true);
  });

  it("rejects unknown markets, unknown tools and malformed arguments", () => {
    expect(report({ start: "2026-11-02", end: "2026-11-29", market: "Japan" })).toHaveProperty("error");
    expect(runTool("drop_tables", "{}")).toHaveProperty("error");
    expect(runTool("get_period_report", "{not json")).toHaveProperty("error");
  });
});
