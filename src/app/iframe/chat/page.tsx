"use client";

import React, { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import SuggestedQuestions from "@/components/chat/SuggestedQuestions";
import Markdown from "@/components/chat/Markdown";

const LS_SESSION_KEY = "oracle_guest_session";
const LS_HISTORY_KEY = "oracle_guest_history";
const LS_SUGGESTIONS_KEY = "oracle_dynamic_suggestions";

interface Source { filename: string; content: string; }
interface Msg { role: "user" | "assistant"; content: string; sources?: Source[]; error?: boolean; retry?: string; }

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Black or white text, whichever reads better on the given colour. */
function inkFor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#15231e" : "#ffffff";
}

function niceName(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
}

function excerpt(text: string, max = 220): string {
  // Quotes are shown as plain text, so drop Markdown markers such as **bold**.
  const clean = text.replace(/^#+\s.*$/gm, "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s\S*$/, "") + "…";
}

export default function IframeChat() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [dynamicSuggestions, setDynamicSuggestions] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string>("");
  const [title, setTitle] = useState("Ask us");
  // Inside a website (embed.js), show a close button: on phones the chat fills the screen.
  const [embedded, setEmbedded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // The site that embeds the chat can pass its own colour and name (see public/embed.js).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const color = params.get("color");
    if (color && HEX.test(color)) {
      const root = document.documentElement;
      root.style.setProperty("--primary", color);
      root.style.setProperty("--on-primary", inkFor(color));
      root.style.setProperty("--primary-container", color + "22");
      root.style.setProperty("--on-primary-container", "var(--on-surface)");
    }
    setEmbedded(params.get("embedded") === "1");
    const t = params.get("title");
    if (t) setTitle(t.slice(0, 40));
  }, []);

  useEffect(() => {
    // Session management - Persist ID only to allow resuming chat
    let currentSid = localStorage.getItem(LS_SESSION_KEY);
    if (!currentSid) {
      currentSid = crypto.randomUUID();
      localStorage.setItem(LS_SESSION_KEY, currentSid);
    }
    setSessionId(currentSid);

    // Initial load: Attempt Local Cache first, then sync with DB
    const init = async () => {
      let activeSid = currentSid;
      
      // Load from cache for instant feedback
      let hasLocal = false;
      const localHistory = localStorage.getItem(LS_HISTORY_KEY);
      if (localHistory) {
        try {
          const parsed = JSON.parse(localHistory);
          if (parsed.length > 0) {
            setMessages(parsed);
            hasLocal = true;
          }
        } catch (e) {
          console.warn("History cache corrupted");
        }
      }

      // Load dynamic suggestions from cache
      const localSuggestions = localStorage.getItem(LS_SUGGESTIONS_KEY);
      if (localSuggestions) {
        try {
          const parsed = JSON.parse(localSuggestions);
          if (Array.isArray(parsed)) setDynamicSuggestions(parsed);
        } catch (e) {
          console.warn("Suggestions cache corrupted");
        }
      }

      try {
        // Optimization: If we have local history, we strictly sync only if session active
        const [greetData, historyData] = await Promise.all([
          api.getGreeting(),
          api.getSessionHistory(activeSid!, true)
        ]);
        
        const dbMsgs: Msg[] = Array.isArray(historyData) ? historyData.flatMap((h: any) => [
          { role: "user", content: h.query },
          { role: "assistant", content: h.answer }
        ]) : [];
        
        // ONLY update state if the DB actually has conversation data. 
        // If DB is empty but we have local cache, DO NOT overwrite local with just a greeting.
        if (dbMsgs.length > 0) {
          const finalMsgs = [{ role: "assistant" as const, content: greetData.greeting }, ...dbMsgs];
          setMessages(finalMsgs);
          localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(finalMsgs));
        } else if (!hasLocal) {
          // Fresh session with no local or DB history: Show greeting
          const finalMsgs = [{ role: "assistant" as const, content: greetData.greeting }];
          setMessages(finalMsgs);
          localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(finalMsgs));
        }
      } catch (err) {
        console.error("Critical History Sync Failure:", err);
      }
    };

    init();
    api.getSuggestions().then((d) => setSuggestions(d.suggestions || [])).catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Local state update + Cache persistence
  const setLocalMessages = (msgs: Msg[]) => {
    setMessages(msgs);
    localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(msgs));
  };

  const handleSend = (text?: string) => handleSendFrom(messages, text || input);

  const handleSendFrom = async (base: Msg[], msg: string) => {
    if (!msg.trim() || loading) return;
    setInput("");

    const history = base.slice(1).reduce<{q: string, a: string}[]>((acc, m, i, arr) => {
      if (m.role === "user" && arr[i+1]?.role === "assistant") {
        acc.push({ q: m.content, a: arr[i+1].content });
      }
      return acc;
    }, []);

    const newMsgs: Msg[] = [...base, { role: "user", content: msg }];
    setLocalMessages(newMsgs);
    setLoading(true);

    try {
      const res = await api.query(msg, sessionId, false, history);
      setLocalMessages([
        ...newMsgs,
        { role: "assistant", content: res.answer || "I couldn't generate an answer.", sources: (res.sources || []).slice(0, 2) },
      ]);
      
      // Update session ID if it changed or was newly generated
      if (res.session_id && res.session_id !== sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(LS_SESSION_KEY, res.session_id);
      }

      if (res.follow_ups && res.follow_ups.length > 0) {
        setDynamicSuggestions(res.follow_ups);
        localStorage.setItem(LS_SUGGESTIONS_KEY, JSON.stringify(res.follow_ups));
      } else {
        setDynamicSuggestions([]);
        localStorage.removeItem(LS_SUGGESTIONS_KEY);
      }
    } catch {
      setLocalMessages([
        ...newMsgs,
        { role: "assistant", error: true, retry: msg, content: "The assistant didn't answer. It may be waking up after a quiet period; wait a few seconds and try again." },
      ]);
      setDynamicSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = (question: string) => {
    // Drop the failed exchange, then ask again.
    const kept = messages.slice(0, -2);
    setLocalMessages(kept);
    handleSendFrom(kept, question);
  };

  const handleNew = () => {
    const newSid = crypto.randomUUID();
    localStorage.setItem(LS_SESSION_KEY, newSid);
    localStorage.removeItem(LS_HISTORY_KEY);
    localStorage.removeItem(LS_SUGGESTIONS_KEY);
    setSessionId(newSid);
    setDynamicSuggestions([]);
    api.getGreeting().then((d) => setLocalMessages([{ role: "assistant", content: d.greeting }])).catch(() => setLocalMessages([]));
  };

  return (
    <div className="h-dvh w-full bg-background flex flex-col overflow-hidden">
      {/* Header: the primary colour is the one the embedding site chose */}
      <div className="bg-primary text-[var(--on-primary)] px-4 min-h-14 flex items-center justify-between shrink-0">
        <h1 className="font-semibold text-base truncate">{title}</h1>
        <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={handleNew}
          className="min-h-11 px-2 text-[0.95rem] underline underline-offset-4 hover:opacity-80"
        >
          New chat
        </button>
        {embedded && (
          <button
            type="button"
            aria-label="Close chat"
            onClick={() => window.parent.postMessage({ type: "oracle-widget-close" }, "*")}
            className="ml-1 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto oracle-scroll p-3 space-y-3" role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] px-3.5 py-2.5 rounded-xl text-[1rem] leading-relaxed ${
              msg.role === "user"
                ? "bg-primary text-[var(--on-primary)] rounded-tr-sm"
                : "bg-surface-container text-on-surface rounded-tl-sm overflow-hidden"
            } ${msg.error ? "text-error" : ""}`}>
              <Markdown content={msg.content} />
              {msg.error && msg.retry && i === messages.length - 1 && (
                <button
                  type="button"
                  onClick={() => handleRetry(msg.retry!)}
                  className="mt-2 min-h-11 px-4 rounded-full border border-error font-semibold hover:bg-error hover:text-[var(--background)]"
                >
                  Try again
                </button>
              )}
              {msg.sources && msg.sources.length > 0 && (
                <details className="mt-2 text-[0.95rem] text-on-surface-variant">
                  <summary className="cursor-pointer min-h-11 inline-flex items-center underline underline-offset-4">
                    Where this came from
                  </summary>
                  <div className="space-y-2 pb-1">
                    {msg.sources.map((src, si) => (
                      <figure key={si} className="rounded-lg bg-surface-container-lowest px-3 py-2">
                        <figcaption className="font-medium text-on-surface">{niceName(src.filename)}</figcaption>
                        <blockquote className="mt-1 font-serif text-on-surface">
                          <mark className="bg-primary-container text-on-primary-container px-0.5 rounded-sm">{excerpt(src.content)}</mark>
                        </blockquote>
                      </figure>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        ))}

        {/* Starters at the beginning, follow-ups during the conversation */}
        {!loading && (
          <div className="pt-2">
            <SuggestedQuestions
              suggestions={messages.length <= 1 ? suggestions : dynamicSuggestions}
              onSelect={handleSend}
              limit={messages.length <= 1 ? 5 : 3}
              className="px-1"
            />
          </div>
        )}

        {loading && (
          <div className="flex justify-start">
            <p className="text-on-surface-variant px-1" role="status">Reading the documents…</p>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <form
        className="shrink-0 p-3 border-t border-outline-variant bg-surface-container-low flex gap-2"
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
      >
        <label htmlFor="widget-question" className="sr-only">Your question</label>
        <input
          id="widget-question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question"
          autoComplete="off"
          disabled={loading}
          className="flex-1 min-w-0 min-h-11 bg-surface-container-lowest border border-outline-variant rounded-full px-4 text-base text-on-surface placeholder:text-on-surface-variant focus-visible:border-primary"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="btn-primary min-h-11 px-5 rounded-full disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
