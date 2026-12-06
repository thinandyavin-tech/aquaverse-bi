"use client";
import { useState, useRef, useEffect } from "react";

interface Message { role: "user" | "assistant"; text: string; source?: string; }

const SUGGESTIONS = [
  "Which campaign had the best ROAS?",
  "Compare Thailand vs India revenue",
  "How did last week perform vs prior week?",
  "What's driving the highest CPA?",
];

export default function AIAssistant({ filters }: { filters: { market: string; start: string; end: string } }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(question: string) {
    if (!question.trim() || loading) return;
    setMessages(m => [...m, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, filters }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setMessages(m => [...m, { role: "assistant", text: data.answer, source: data.source }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setMessages(m => [...m, { role: "assistant", text: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)",
      display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14 }}>✦</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-1)" }}>AI Business Assistant</span>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
          Ask anything about the {filters.market !== "All" ? filters.market + " " : ""}data
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12, minHeight: 200, maxHeight: 340 }}>
        {messages.length === 0 && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>Suggested questions</div>
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)} style={{
                background: "var(--surface-2)", border: "1px solid var(--border)",
                borderRadius: 8, padding: "9px 12px", textAlign: "left", cursor: "pointer",
                color: "var(--text-2)", fontSize: 12, transition: "border-color 0.15s",
                fontFamily: "inherit",
              }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-mid)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth: "90%",
              padding: m.role === "user" ? "8px 12px" : "10px 14px",
              borderRadius: m.role === "user" ? "10px 10px 2px 10px" : "2px 10px 10px 10px",
              background: m.role === "user" ? "var(--accent-bg)" : "var(--surface-2)",
              border: `1px solid ${m.role === "user" ? "rgba(59,130,246,0.25)" : "var(--border)"}`,
              fontSize: 12,
              color: m.role === "user" ? "#93c5fd" : "var(--text-1)",
              lineHeight: 1.6,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}>
              {m.text}
            </div>
            {m.source && (
              <div style={{ fontSize: 10, color: "var(--text-3)", paddingLeft: 2 }}>{m.source}</div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ display: "flex", gap: 3 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 5, height: 5, borderRadius: "50%",
                  background: "var(--text-3)",
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
            <span style={{ fontSize: 11, color: "var(--text-3)" }}>Thinking…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Ask a question… (Enter to send)"
            rows={1}
            style={{
              flex: 1,
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: "8px 12px",
              color: "var(--text-1)",
              fontSize: 12,
              fontFamily: "inherit",
              resize: "none",
              outline: "none",
              lineHeight: 1.5,
              transition: "border-color 0.15s",
            }}
            onFocus={e => (e.target.style.borderColor = "var(--border-mid)")}
            onBlur={e => (e.target.style.borderColor = "var(--border)")}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              background: input.trim() && !loading ? "var(--accent)" : "var(--surface-3)",
              border: "none",
              color: input.trim() && !loading ? "#fff" : "var(--text-3)",
              fontSize: 12,
              fontWeight: 600,
              cursor: input.trim() && !loading ? "pointer" : "default",
              fontFamily: "inherit",
              transition: "background 0.15s, color 0.15s",
              flexShrink: 0,
            }}
          >
            Send
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.9); }
          40% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}
