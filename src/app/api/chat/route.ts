import { NextRequest, NextResponse } from "next/server";
import { getCampaigns, getAds, getSales, getWeb } from "@/lib/data";
import { computeKPIs, computeCampaignTable } from "@/lib/kpis";

function buildDataContext(): string {
  const campaigns = getCampaigns();
  const ads = getAds();
  const sales = getSales();
  const web = getWeb();

  const full   = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-29", "All");
  const th     = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-29", "Thailand");
  const ind    = computeKPIs(ads, sales, web, "2026-11-02", "2026-11-29", "India");
  const lastW  = computeKPIs(ads, sales, web, "2026-11-23", "2026-11-29", "All");
  const priorW = computeKPIs(ads, sales, web, "2026-11-16", "2026-11-22", "All");
  const lastWTH  = computeKPIs(ads, sales, web, "2026-11-23", "2026-11-29", "Thailand");
  const priorWTH = computeKPIs(ads, sales, web, "2026-11-16", "2026-11-22", "Thailand");
  const lastWIN  = computeKPIs(ads, sales, web, "2026-11-23", "2026-11-29", "India");
  const priorWIN = computeKPIs(ads, sales, web, "2026-11-16", "2026-11-22", "India");
  const campaignsFull = computeCampaignTable(ads, campaigns, "2026-11-02", "2026-11-29", "All");

  const r = (n: number) => Math.round(n);
  const p = (n: number) => (n * 100).toFixed(2);
  const x = (n: number | null) => (n === null ? "N/A" : n.toFixed(2));

  const campaignLines = campaignsFull
    .sort((a, b) => (b.roas ?? 0) - (a.roas ?? 0))
    .map(c =>
      `  ${c.campaign_id} | ${c.campaign_name} | ${c.platform} | ${c.market} | spend=฿${r(c.spend)} | attr_rev=฿${r(c.attributed_revenue)} | attr_orders=${c.attributed_orders} | CTR=${p(c.ctr ?? 0)}% | CPC=฿${x(c.cpc)} | CPA=฿${x(c.cpa)} | ROAS=${x(c.roas)}x`
    ).join("\n");

  const getSalesBy = (start: string, end: string, market: string) => {
    const rows = sales.filter(r => r.date >= start && r.date <= end && (market === "All" || r.market === market));
    const ch: Record<string, { orders: number; revenue: number }> = {};
    for (const r of rows) {
      if (!ch[r.channel]) ch[r.channel] = { orders: 0, revenue: 0 };
      ch[r.channel].orders += r.orders;
      ch[r.channel].revenue += r.net_revenue_thb;
    }
    return ch;
  };
  const lastWCh  = getSalesBy("2026-11-23", "2026-11-29", "All");
  const priorWCh = getSalesBy("2026-11-16", "2026-11-22", "All");


  return `# Aquaverse BI — Full Dataset
Dataset: 2026-11-02 to 2026-11-29 (28 days). Markets: Thailand, India. Currency: THB.
Last week = 23–29 Nov. Prior week = 16–22 Nov.

## AGGREGATES

Full Period All: revenue=฿${r(full.total_revenue)}, orders=${r(full.total_orders)}, tickets=${r(full.total_tickets)}, spend=฿${r(full.ad_spend)}, attr_rev=฿${r(full.attributed_revenue)}, attr_orders=${r(full.attributed_orders)}, ROAS=${x(full.paid_roas)}x, sessions=${r(full.sessions)}, CVR=${p(full.website_cvr ?? 0)}%
Thailand: revenue=฿${r(th.total_revenue)}, orders=${r(th.total_orders)}, spend=฿${r(th.ad_spend)}, ROAS=${x(th.paid_roas)}x, CVR=${p(th.website_cvr ?? 0)}%
India: revenue=฿${r(ind.total_revenue)}, orders=${r(ind.total_orders)}, spend=฿${r(ind.ad_spend)}, ROAS=${x(ind.paid_roas)}x, CVR=${p(ind.website_cvr ?? 0)}%

Last week (23-29 Nov): revenue=฿${r(lastW.total_revenue)}, orders=${r(lastW.total_orders)}, spend=฿${r(lastW.ad_spend)}, attr_rev=฿${r(lastW.attributed_revenue)}, ROAS=${x(lastW.paid_roas)}x, sessions=${r(lastW.sessions)}
Prior week (16-22 Nov): revenue=฿${r(priorW.total_revenue)}, orders=${r(priorW.total_orders)}, spend=฿${r(priorW.ad_spend)}, attr_rev=฿${r(priorW.attributed_revenue)}, ROAS=${x(priorW.paid_roas)}x, sessions=${r(priorW.sessions)}
WoW revenue change: ${(((lastW.total_revenue-priorW.total_revenue)/priorW.total_revenue)*100).toFixed(1)}%
WoW ROAS change: ${(((lastW.paid_roas??0)-(priorW.paid_roas??0))/(priorW.paid_roas??1)*100).toFixed(1)}%

TH last week: rev=฿${r(lastWTH.total_revenue)}, orders=${r(lastWTH.total_orders)}, spend=฿${r(lastWTH.ad_spend)}, ROAS=${x(lastWTH.paid_roas)}x
TH prior week: rev=฿${r(priorWTH.total_revenue)}, orders=${r(priorWTH.total_orders)}, spend=฿${r(priorWTH.ad_spend)}, ROAS=${x(priorWTH.paid_roas)}x
IN last week: rev=฿${r(lastWIN.total_revenue)}, orders=${r(lastWIN.total_orders)}, spend=฿${r(lastWIN.ad_spend)}, ROAS=${x(lastWIN.paid_roas)}x
IN prior week: rev=฿${r(priorWIN.total_revenue)}, orders=${r(priorWIN.total_orders)}, spend=฿${r(priorWIN.ad_spend)}, ROAS=${x(priorWIN.paid_roas)}x

Channel last vs prior: paid_web rev ฿${r(lastWCh.paid_web?.revenue??0)}/฿${r(priorWCh.paid_web?.revenue??0)} orders ${lastWCh.paid_web?.orders??0}/${priorWCh.paid_web?.orders??0} | direct_web ฿${r(lastWCh.direct_web?.revenue??0)}/฿${r(priorWCh.direct_web?.revenue??0)} orders ${lastWCh.direct_web?.orders??0}/${priorWCh.direct_web?.orders??0} | gate ฿${r(lastWCh.gate?.revenue??0)}/฿${r(priorWCh.gate?.revenue??0)} orders ${lastWCh.gate?.orders??0}/${priorWCh.gate?.orders??0}

## CAMPAIGNS (ranked by ROAS)
${campaignLines}

## RULES
- Dataset = 2026-11-02 to 2026-11-29 ONLY. Any other date: "no data available."
- All money = THB. Never invent numbers.
- Attributed revenue is a subset of total revenue, NOT added to it.
- Ratios = sum(num)/sum(denom). Zero denom = N/A.
- Always cite source file, date range, market.`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = body?.question;

    if (!question?.trim()) {
      return NextResponse.json({ error: "No question provided" }, { status: 400 });
    }

    const dataContext = buildDataContext();
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        answer: ruleBasedFallback(question),
        source: "rule-based fallback (restart dev server to load GROQ_API_KEY)",
      });
    }

    // Dynamic import to avoid module-load errors if SDK is missing
    const { default: Groq } = await import("groq-sdk");
    const client = new Groq({ apiKey });

    const completion = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      max_tokens: 1024,
      messages: [
        {
          role: "system",
          content: `You are a business intelligence assistant for Columbia Pictures Aquaverse (a water park).
Answer questions using ONLY the data provided. Never invent data or causal explanations.
Always state: source file(s), date range, and market scope for every answer.
Format numbers with commas. Use ฿ for THB. Be concise and actionable.

${dataContext}`,
        },
        { role: "user", content: question },
      ],
    });

    const answer = completion.choices[0]?.message?.content ?? "";
    return NextResponse.json({ answer, source: "Groq · openai/gpt-oss-120b" });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[chat route error]", msg);
    return NextResponse.json({ error: `Server error: ${msg}` }, { status: 500 });
  }
}

function ruleBasedFallback(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("october") || q.includes("sept") || q.includes("december") || q.includes("january")) {
    return "The dataset covers 2 November to 29 November 2026 only. No data is available for the requested period.";
  }
  return `The AI assistant is offline (dev server needs restart to load the API key). Your question was: "${question}"\n\nPlease restart the dev server and try again.`;
}



