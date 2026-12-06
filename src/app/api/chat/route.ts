import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
import { getCampaigns, getSales, DATA_START, DATA_END, LAST_WEEK, PRIOR_WEEK } from "@/lib/data";
import { runTool, TOOL_DEFINITIONS } from "@/lib/ai-tools";

// Groq's free tier limits tokens per minute per model, so a second model absorbs bursts.
const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
const MAX_ROUNDS = 4;
const MAX_HISTORY = 6;

interface HistoryItem { role: "user" | "assistant"; text: string }

function systemPrompt(market: string) {
  const campaigns = getCampaigns()
    .map((c) => `- ${c.campaign_id}: ${c.campaign_name} (${c.platform}, ${c.market})`)
    .join("\n");
  const channels = [...new Set(getSales().map((s) => s.channel))].join(", ");

  return `You are the business intelligence analyst for Columbia Pictures Aquaverse, a water park.

Data available through your tools: daily advertising, ticket sales and website analytics for Thailand and India from ${DATA_START} to ${DATA_END}. Currency is THB.
- "Full period" = ${DATA_START} to ${DATA_END}
- "Last week" = ${LAST_WEEK.start} to ${LAST_WEEK.end}; "prior week" / "the week before" = ${PRIOR_WEEK.start} to ${PRIOR_WEEK.end}
- Sales channels: ${channels}. paid_web sales are the ones ads drive.
- The dashboard is currently filtered to market: ${market}. Use that market when the question does not name one.

Campaigns:
${campaigns}

Rules:
1. Take every number from tool results. Never estimate, extrapolate or invent figures. Ask for everything you need in one turn by calling several tools in parallel (for example both weeks at once), not one at a time.
2. If a tool returns an error or a note about coverage (for example dates outside the dataset), say so plainly and do not fill the gap.
3. Ad-attributed revenue is part of ticket revenue, never add the two together.
4. For "why" questions, compare the periods by market, channel, campaign and website funnel, and name the drivers that moved most. Present them as what the data shows, not proven causes.
5. For recommendations, use the campaign and funnel figures and tie each recommendation to a specific number. Never ask the user to pull more data, fetch it. Do not invent targets, industry benchmarks or forecasts of future revenue.
6. Copy dates exactly as they appear in tool results (the year is 2026).
7. Answer in concise Markdown, under about 200 words plus at most one small table: lead with a one-sentence answer, then short bullets. Finish with a line "Source:" naming the datasets, date range and market used.`;
}

function isRateLimited(err: unknown) {
  return err instanceof Groq.APIError && (err.status === 429 || err.status === 413);
}

function fallbackAnswer(question: string) {
  if (/\b(january|february|march|april|may|june|july|august|september|october|december)\b/i.test(question)) {
    return `No data available for that period. The dataset covers ${DATA_START} to ${DATA_END} only.`;
  }
  return "The AI assistant is not configured on this server (GROQ_API_KEY is missing). The dashboard figures above are still accurate.";
}

export async function POST(req: NextRequest) {
  let body: { question?: unknown; filters?: { market?: unknown }; history?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim().slice(0, 1000) : "";
  if (!question) return NextResponse.json({ error: "No question provided" }, { status: 400 });

  const market = ["All", "Thailand", "India"].includes(body.filters?.market as string)
    ? (body.filters!.market as string)
    : "All";

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ answer: fallbackAnswer(question), source: "Rule-based fallback (no GROQ_API_KEY)" });
  }

  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((h): h is HistoryItem =>
      (h?.role === "user" || h?.role === "assistant") && typeof h?.text === "string")
    .slice(-MAX_HISTORY)
    .map((h) => ({ role: h.role, content: h.text.slice(0, 2000) }));

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt(market) },
    ...history,
    { role: "user", content: question },
  ];

  // No SDK retries: on a rate limit the SDK would sleep up to a minute; switching model answers now.
  const client = new Groq({ apiKey, maxRetries: 0, timeout: 45_000 });
  const toolsUsed: string[] = [];
  let modelIndex = 0;
  let tokens = 0;

  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const lastRound = round === MAX_ROUNDS - 1;
      let completion;
      for (;;) {
        try {
          completion = await client.chat.completions.create({
            model: MODELS[modelIndex],
            messages,
            tools: TOOL_DEFINITIONS,
            // On the last round the model must answer with what it already fetched.
            tool_choice: lastRound ? "none" : "auto",
            reasoning_effort: "medium",
            max_completion_tokens: 2000,
          });
          break;
        } catch (err) {
          if (isRateLimited(err) && modelIndex < MODELS.length - 1) {
            console.warn(`[chat] ${MODELS[modelIndex]} rate-limited, falling back to ${MODELS[modelIndex + 1]}`);
            modelIndex++;
            continue;
          }
          throw err;
        }
      }

      tokens += completion.usage?.total_tokens ?? 0;
      const msg = completion.choices[0]?.message;
      if (!msg?.tool_calls?.length) {
        const tools = toolsUsed.length ? ` · tools: ${[...new Set(toolsUsed)].join(", ")}` : "";
        return NextResponse.json({
          answer: msg?.content?.trim() || "I couldn't produce an answer. Please rephrase the question.",
          source: `Groq · ${MODELS[modelIndex]}${tools}`,
          tokens,
        });
      }

      messages.push({ role: "assistant", content: msg.content ?? "", tool_calls: msg.tool_calls });
      for (const call of msg.tool_calls) {
        toolsUsed.push(call.function.name);
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(runTool(call.function.name, call.function.arguments)),
        });
      }
    }
    return NextResponse.json({ error: "The question needed too many lookups. Try asking something narrower." }, { status: 422 });
  } catch (err) {
    if (isRateLimited(err)) {
      return NextResponse.json(
        { error: "The AI service is at its free-tier rate limit. Please wait about a minute and ask again." },
        { status: 429 }
      );
    }
    console.error("[chat]", err);
    return NextResponse.json({ error: "The AI service failed to answer. Please try again." }, { status: 502 });
  }
}
