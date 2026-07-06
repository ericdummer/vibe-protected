"use client";
import { useState, useRef, useEffect, useCallback } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: { title: string; sourceUri: string }[];
}

interface ChatPanelProps {
  onClose: () => void;
}

const CHAT_URL =
  process.env.NEXT_PUBLIC_CHAT_URL ?? "https://chat.dummer.us";

export default function ChatPanel({ onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bedrockSessionIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const handleSubmitRef = useRef<((text: string, isRetry?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSubmit = useCallback(
    async (messageText: string, isRetry = false) => {
      if (!messageText.trim() || loading) return;
      setLoading(true);
      setError(null);

      const tokenRes = await fetch("/api/chat/token", { method: "POST" });
      if (!tokenRes.ok) {
        console.error("Chat token request failed:", tokenRes.status);
        setError("Could not authenticate chat session.");
        setLoading(false);
        return;
      }
      const { token } = await tokenRes.json();

      if (!isRetry) {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "user", content: messageText },
        ]);
      }

      const params = new URLSearchParams({
        token,
        message: messageText,
        ...(bedrockSessionIdRef.current
          ? { sessionId: bedrockSessionIdRef.current }
          : {}),
      });

      const assistantId = crypto.randomUUID();
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "" },
      ]);

      const es = new EventSource(`${CHAT_URL}/stream?${params}`);

      es.addEventListener("session", (e) => {
        try {
          const { sessionId } = JSON.parse(e.data);
          bedrockSessionIdRef.current = sessionId;
        } catch (err) {
          console.error("Failed to parse session event:", err);
        }
      });

      es.addEventListener("message", (e) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content + e.data } : m
          )
        );
        setLoading(false);
      });

      es.addEventListener("citations", (e) => {
        try {
          const citations = JSON.parse(e.data);
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, citations } : m))
          );
        } catch (err) {
          console.error("Failed to parse citations event:", err);
        }
      });

      es.addEventListener("error", async () => {
        es.close();
        if (!isRetry) {
          handleSubmitRef.current?.(messageText, true);
        } else {
          console.error("SSE stream failed after retry for message:", messageText.substring(0, 50));
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
          setError("Connection failed. Please try again.");
          setLoading(false);
        }
      });

      es.addEventListener("done", () => {
        es.close();
        setLoading(false);
      });
    },
    [loading]
  );
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  function onFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    handleSubmit(text);
  }

  return (
    <div
      role="dialog"
      aria-label="AI Chat"
      style={{
        position: "fixed",
        right: "24px",
        bottom: "96px",
        width: "400px",
        maxHeight: "70vh",
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderBottom: "1px solid var(--color-border)",
          backgroundColor: "var(--color-surface)",
        }}
      >
        <span
          style={{
            fontWeight: 600,
            fontSize: "14px",
            color: "var(--color-text-base)",
          }}
        >
          Company Assistant
        </span>
        <button
          onClick={onClose}
          aria-label="Close chat"
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--color-text-muted)",
            fontSize: "18px",
            padding: "0 4px",
          }}
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div
        aria-live="polite"
        aria-atomic="false"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {messages.length === 0 && (
          <p
            style={{
              color: "var(--color-text-muted)",
              fontSize: "13px",
              textAlign: "center",
              marginTop: "24px",
            }}
          >
            Ask me anything about company documentation.
          </p>
        )}
        {messages.map((msg) => (
          <div key={msg.id}>
            <div
              style={{
                alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "85%",
                padding: "8px 12px",
                borderRadius:
                  msg.role === "user"
                    ? "var(--radius-lg) var(--radius-lg) var(--radius-sm) var(--radius-lg)"
                    : "var(--radius-lg) var(--radius-lg) var(--radius-lg) var(--radius-sm)",
                backgroundColor:
                  msg.role === "user"
                    ? "var(--color-primary)"
                    : "var(--color-background)",
                color:
                  msg.role === "user"
                    ? "var(--color-primary-fg)"
                    : "var(--color-text-base)",
                fontSize: "13px",
                lineHeight: "1.5",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {msg.content || (loading && msg.role === "assistant" ? "…" : "")}
            </div>
            {msg.citations && msg.citations.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px",
                  marginTop: "6px",
                  paddingLeft: "4px",
                }}
              >
                {msg.citations.map((c, i) => (
                  <a
                    key={i}
                    href={c.sourceUri || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={c.sourceUri}
                    style={{
                      fontSize: "11px",
                      padding: "2px 8px",
                      borderRadius: "var(--radius-full)",
                      border: "1px solid var(--color-primary)",
                      color: "var(--color-primary)",
                      textDecoration: "none",
                      maxWidth: "160px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {c.title || `Source ${i + 1}`}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            padding: "8px 16px",
            fontSize: "12px",
            color: "var(--color-danger)",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          {error}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={onFormSubmit}
        style={{
          display: "flex",
          gap: "8px",
          padding: "12px 16px",
          borderTop: "1px solid var(--color-border)",
          backgroundColor: "var(--color-surface)",
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder="Ask a question…"
          aria-label="Chat input"
          style={{
            flex: 1,
            padding: "8px 12px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            backgroundColor: "var(--color-background)",
            color: "var(--color-text-base)",
            fontSize: "13px",
            outline: "none",
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            padding: "8px 14px",
            borderRadius: "var(--radius-md)",
            backgroundColor: "var(--color-primary)",
            color: "var(--color-primary-fg)",
            border: "none",
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            opacity: loading || !input.trim() ? 0.5 : 1,
            fontSize: "13px",
            fontWeight: 500,
          }}
        >
          {loading ? "…" : "Send"}
        </button>
      </form>
    </div>
  );
}
