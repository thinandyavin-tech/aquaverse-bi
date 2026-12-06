import fs from "fs";
import path from "path";
import Papa from "papaparse";

export interface Campaign {
  campaign_id: string;
  market: string;
  platform: string;
  campaign_name: string;
  objective: string;
}

export interface AdRow {
  date: string;
  campaign_id: string;
  spend_thb: number;
  impressions: number;
  clicks: number;
  attributed_orders: number;
  attributed_net_revenue_thb: number;
  attributed_tickets: number;
}

export interface SalesRow {
  date: string;
  market: string;
  channel: string;
  orders: number;
  tickets_sold: number;
  net_revenue_thb: number;
}

export interface WebRow {
  date: string;
  market: string;
  sessions: number;
  paid_sessions: number;
  checkout_starts: number;
  website_orders: number;
}

function readCsv<T>(filename: string): T[] {
  const fp = path.join(process.cwd(), "data", filename);
  const text = fs.readFileSync(fp, "utf-8");
  const result = Papa.parse<T>(text, { header: true, dynamicTyping: true, skipEmptyLines: true });
  return result.data;
}

let _campaigns: Campaign[] | null = null;
let _ads: AdRow[] | null = null;
let _sales: SalesRow[] | null = null;
let _web: WebRow[] | null = null;

export function getCampaigns(): Campaign[] {
  if (!_campaigns) _campaigns = readCsv<Campaign>("campaigns.csv");
  return _campaigns;
}

export function getAds(): AdRow[] {
  if (!_ads) _ads = readCsv<AdRow>("ad_performance_daily.csv");
  return _ads;
}

export function getSales(): SalesRow[] {
  if (!_sales) _sales = readCsv<SalesRow>("ticket_sales_daily.csv");
  return _sales;
}

export function getWeb(): WebRow[] {
  if (!_web) _web = readCsv<WebRow>("website_analytics_daily.csv");
  return _web;
}

export const DATA_START = "2026-11-02";
export const DATA_END = "2026-11-29";
export const LAST_WEEK = { start: "2026-11-23", end: "2026-11-29" };
export const PRIOR_WEEK = { start: "2026-11-16", end: "2026-11-22" };
