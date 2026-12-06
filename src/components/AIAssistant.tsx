"use client";
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message { role: "user" | "assistant"; text: string; source?: string; error?: boolean }

const SAMPLE_QUESTIONS = [
  "Which campaign performed best over the full period?",
  "Which market has the highest return on ad spend?",
  "Why did ticket revenue decrease last week?",
  "What should we improve?",
  "How much revenue did we make in October 2026?",
];

export default function AIAssistant({ filters }: { filters: { market: string; start: string; end: string } }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(question: string) {
    if (!question.trim() || loading) return;
    const history = messages.filter((m) => !m.error).map(({ role, text }) => ({ role, text }));
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, filters, history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setMessages((m) => [...m, { role: "assistant", text: data.answer, source: data.source }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setMessages((m) => [...m, { role: "assistant", text: msg, error: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)",
      display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0,
    }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 14, color: "var(--accent)" }}>✦</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>AI Business Assistant</span>
          </div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
            Answers from the datasets · market: {filters.market}
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            disabled={loading}
            style={{ background: "none", border: "1px solid var(--border)", borderRadius: 6, padding: "4px 10px", fontSize: 11, color: "var(--text-2)", cursor: "pointer", fontFamily: "inherit" }}
          >
            New chat
          </button>
        )}
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12, minHeight: 220, maxHeight: 420 }}>
        {messages.length === 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 2 }}>Try a question</div>
            {SAMPLE_QUESTIONS.map((q) => (
              <button key={q} className="ai-suggestion" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
            {m.role === "user" ? (
              <div style={{
                maxWidth: "90%", padding: "8px 12px", borderRadius: "10px 10px 2px 10px",
                background: "var(--accent-bg)", border: "1px solid rgba(59,130,246,0.25)",
                fontSize: 12, color: "#bfdbfe", lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word",
              }}>
                {m.text}
              </div>
            ) : (
              <div className={m.error ? undefined : "ai-answer"} style={{
                maxWidth: "100%", padding: "10px 14px", borderRadius: "2px 10px 10px 10px",
                background: m.error ? "var(--negative-bg)" : "var(--surface-2)",
                border: `1px solid ${m.error ? "rgba(244,63,94,0.3)" : "var(--border)"}`,
                fontSize: 12, color: m.error ? "#fda4af" : "var(--text-1)", lineHeight: 1.6, wordBreak: "break-word",
              }}>
                {m.error ? m.text : <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>}
              </div>
            )}
            {m.source && <div style={{ fontSize: 10, color: "var(--text-3)", paddingLeft: 2 }}>{m.source}</div>}
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }} aria-live="polite">
            <div style={{ display: "flex", gap: 3 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: 5, height: 5, borderRadius: "50%", background: "var(--text-3)",
                  animation: `ai-pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
            <span style={{ fontSize: 11, color: "var(--text-3)" }}>Querying the data…</span>
          </div>
        )}
      </div>

      <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          style={{ display: "flex", gap: 8, alignItems: "flex-end" }}
        >
          <textarea
            aria-label="Ask the AI assistant a question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Ask a question… (Enter to send)"
            rows={1}
            className="ai-input"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            style={{
              padding: "8px 14px", borderRadius: 8, border: "none", fontSize: 12, fontWeight: 600,
              fontFamily: "inherit", flexShrink: 0, transition: "background 0.15s, color 0.15s",
              background: input.trim() && !loading ? "var(--accent)" : "var(--surface-3)",
              color: input.trim() && !loading ? "#fff" : "var(--text-3)",
              cursor: input.trim() && !loading ? "pointer" : "default",
            }}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
