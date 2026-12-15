"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Markdown from "@/components/chat/Markdown";
import { api } from "@/lib/api";
import { API_BASE, setToken } from "@/lib/auth";

const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://jaeferkemal.pro.et";

// The sample documents loaded by the back end's seed script (seed_demo.py).
const DEMO_DOCUMENTS = [
  { file: "company-overview.md", title: "Company overview", category: "Company" },
  { file: "delivery.md", title: "Delivery and pickup", category: "Delivery" },
  { file: "price-list-2026.pdf", title: "Price list and payment terms", category: "Payment" },
  { file: "returns-warranty.md", title: "Returns and warranty", category: "Returns" },
  { file: "showroom-hours.txt", title: "Showroom and opening hours", category: "Locations" },
];

// Shown until the server answers with the starter questions saved in Settings.
const STARTER_QUESTIONS = [
  "How long does delivery take?",
  "Which payment methods do you accept?",
  "Can I return items I didn't use?",
  "Where is your showroom and when is it open?",
  "How do I open a business account?",
];

interface Source {
  filename: string;
  content: string;
  score: number;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  followUps?: string[];
  error?: boolean;
}

type ServerState = "checking" | "waking" | "ready" | "down";

function excerpt(text: string, max = 260): string {
  const clean = text.replace(/^#+\s.*$/gm, "").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max).replace(/\s\S*$/, "") + "…" : clean;
}

function DocIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M7 3h7l5 5v13H7z" />
      <path d="M14 3v5h5" />
      <path d="M10 13h6M10 17h6" />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [server, setServer] = useState<ServerState>("checking");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");
  const [starters, setStarters] = useState<string[]>(STARTER_QUESTIONS);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Free hosting sleeps when idle. Wake it as soon as the page opens.
  useEffect(() => {
    let cancelled = false;
    const slow = setTimeout(() => !cancelled && setServer((s) => (s === "checking" ? "waking" : s)), 2500);
    const controller = new AbortController();
    const giveUp = setTimeout(() => controller.abort(), 90000);
    fetch(`${API_BASE}/health`, { signal: controller.signal })
      .then((r) => {
        if (cancelled) return;
        setServer(r.ok ? "ready" : "down");
        if (r.ok) {
          api
            .getSuggestions()
            .then((d) => {
              const list = Array.isArray(d?.suggestions) ? d.suggestions.filter((q: unknown) => typeof q === "string") : [];
              if (!cancelled && list.length) setStarters(list.slice(0, 5));
            })
            .catch(() => {});
        }
      })
      .catch(() => !cancelled && setServer("down"))
      .finally(() => {
        clearTimeout(slow);
        clearTimeout(giveUp);
      });
    return () => {
      cancelled = true;
      clearTimeout(slow);
      clearTimeout(giveUp);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const lastSources = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i].sources || [];
    }
    return [];
  }, [messages]);
  const citedFiles = new Set(lastSources.map((s) => s.filename));

  async function ask(question: string) {
    const text = question.trim();
    if (!text || sending) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setSending(true);
    try {
      const res = await api.query(text, sessionId);
      if (res.session_id) setSessionId(res.session_id);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: res.answer || "No answer came back. Please try again.",
          sources: res.sources || [],
          followUps: (res.follow_ups || []).slice(0, 5),
          error: Boolean(res.error),
        },
      ]);
      setServer("ready");
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "The server didn't respond. It may still be waking up; try again in a moment.", error: true },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  async function openDemo() {
    setDemoLoading(true);
    setDemoError("");
    try {
      const data = await api.demoLogin();
      setToken(data.access_token, "Demo visitor", data.expires_in, "viewer");
      router.push("/admin");
    } catch {
      setDemoError("The dashboard demo isn't available right now. Please try again in a minute.");
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-surface overflow-y-auto oracle-scroll">
      <header className="border-b border-outline-variant">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold tracking-tight text-on-surface">
            Oracle AI
          </Link>
          <nav className="flex items-center gap-5 text-[0.95rem]">
            <a href="#how" className="hidden sm:inline text-on-surface-variant hover:text-on-surface">
              How it works
            </a>
            <Link href="/login" className="text-on-surface-variant hover:text-on-surface">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-14">
          <div className="max-w-3xl">
            <h1 className="text-[2.4rem] sm:text-[3.4rem] leading-[1.04] font-bold tracking-[-0.03em] text-on-surface">
              Answers from your own documents.
            </h1>
            <p className="mt-5 text-lg sm:text-xl leading-relaxed text-on-surface-variant max-w-2xl">
              Oracle reads your company&apos;s policies, price lists and manuals, then answers customers from them, in
              the language they write in. Every answer shows the passage it came from.
            </p>
          </div>

          <p className="mt-8 text-on-surface-variant">
            Try it below. This demo answers for <strong className="text-on-surface font-semibold">Example Trading PLC</strong>, a
            fictional building-materials distributor in Addis Ababa.
          </p>

          <div className="mt-5 grid lg:grid-cols-[300px_1fr] rounded-2xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
            {/* The documents the assistant knows */}
            <aside className="order-2 lg:order-1 border-t lg:border-t-0 lg:border-r border-outline-variant p-5 bg-surface-container-low">
              <h2 className="font-semibold text-on-surface">What it knows</h2>
              <p className="text-sm text-on-surface-variant mt-1">Five files: Markdown, PDF and plain text. Nothing else.</p>
              <ul className="mt-4 space-y-1.5">
                {DEMO_DOCUMENTS.map((d) => {
                  const cited = citedFiles.has(d.file);
                  return (
                    <li
                      key={d.file}
                      className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors duration-300 ${
                        cited ? "bg-primary-container text-on-primary-container" : "text-on-surface"
                      }`}
                    >
                      <span className={cited ? "text-on-primary-container" : "text-on-surface-variant"}>
                        <DocIcon />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium leading-snug">{d.title}</span>
                        <span className={`block text-sm ${cited ? "text-on-primary-container" : "text-on-surface-variant"}`}>
                          {cited ? "Used in the last answer" : d.file}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-6 pt-5 border-t border-outline-variant">
                <p className="text-sm text-on-surface-variant">
                  Staff add and remove documents in the dashboard. See it with sample data:
                </p>
                <button
                  type="button"
                  onClick={openDemo}
                  disabled={demoLoading}
                  className="mt-3 w-full rounded-full border-[1.5px] border-on-surface px-4 py-2.5 font-semibold text-on-surface hover:bg-on-surface hover:text-surface transition-colors disabled:opacity-60"
                >
                  {demoLoading ? "Opening…" : "Look inside the dashboard"}
                </button>
                <p className="mt-2 text-xs text-on-surface-variant">Read-only. Changes are turned off.</p>
                {demoError && (
                  <p role="alert" className="mt-2 text-sm text-error">
                    {demoError}
                  </p>
                )}
              </div>
            </aside>

            {/* Live chat */}
            <div className="order-1 lg:order-2 flex flex-col min-h-[460px]">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-outline-variant">
                <p className="font-semibold">Example Trading PLC assistant</p>
                <p className="text-sm text-on-surface-variant" aria-live="polite">
                  {server === "ready" && "Online"}
                  {server === "checking" && "Connecting…"}
                  {server === "waking" && "Waking the server, up to a minute"}
                  {server === "down" && "Server unreachable"}
                </p>
              </div>

              <div ref={logRef} className="flex-1 overflow-y-auto oracle-scroll px-5 py-5 space-y-5 max-h-[560px]" aria-live="polite">
                {messages.length === 0 && (
                  <div>
                    <p className="text-on-surface-variant">Ask about delivery, payment, returns or opening hours. Or start with one of these:</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {starters.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => ask(q)}
                          className="rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-[0.95rem] text-on-surface hover:border-on-surface transition-colors text-left"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    {server === "waking" && (
                      <p className="mt-6 text-sm text-on-surface-variant max-w-md">
                        This demo runs on free hosting that sleeps when nobody is using it. The first answer can take up to
                        a minute; after that it&apos;s quick.
                      </p>
                    )}
                    {server === "down" && (
                      <p className="mt-6 text-sm text-error max-w-md">
                        The server isn&apos;t responding right now. You can still look inside the dashboard, or try again
                        later.
                      </p>
                    )}
                  </div>
                )}

                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={i} className="flex justify-end">
                      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary text-[var(--on-primary)] px-4 py-2.5">{m.content}</p>
                    </div>
                  ) : (
                    <div key={i} className="max-w-[92%]">
                      <div className={m.error ? "text-error" : "text-on-surface"}>
                        <Markdown content={m.content} />
                      </div>
                      {m.sources && m.sources.length > 0 && (
                        <figure className="mt-3 rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3">
                          <figcaption className="text-sm text-on-surface-variant">
                            From <span className="font-medium text-on-surface">{DEMO_DOCUMENTS.find((d) => d.file === m.sources![0].filename)?.title || m.sources[0].filename}</span>
                          </figcaption>
                          <blockquote className="mt-1.5 font-serif text-[0.98rem] leading-relaxed text-on-surface">
                            <mark className="bg-primary-container text-on-primary-container px-0.5 rounded-sm">
                              {excerpt(m.sources[0].content)}
                            </mark>
                          </blockquote>
                        </figure>
                      )}
                      {m.followUps && m.followUps.length > 0 && i === messages.length - 1 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {m.followUps.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => ask(q)}
                              className="rounded-full border border-outline-variant px-3.5 py-1.5 text-sm text-on-surface hover:border-on-surface transition-colors text-left"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                )}
                {sending && (
                  <p className="text-on-surface-variant" role="status">
                    {server === "ready" ? "Reading the documents…" : "Waking the server, then reading the documents…"}
                  </p>
                )}
              </div>

              <form onSubmit={onSubmit} className="border-t border-outline-variant p-3 flex gap-2">
                <label htmlFor="question" className="sr-only">
                  Your question
                </label>
                <input
                  id="question"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={1000}
                  autoComplete="off"
                  placeholder="Type a question (English or Amharic)"
                  className="flex-1 min-w-0 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-on-surface placeholder:text-on-surface-variant/80 focus:outline-none focus:border-on-surface"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="btn-primary rounded-full px-5 py-2.5 disabled:opacity-50"
                >
                  Ask
                </button>
              </form>
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-outline-variant">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {[
                ["Add your documents", "Upload PDFs, Word files or text in the dashboard, or type a question and its answer directly."],
                ["Customers ask", "A chat box on your website answers from those documents only, in the customer’s language."],
                ["You see what they ask", "Every conversation is saved, with the passages each answer used, so you can spot gaps."],
              ].map(([title, body], i) => (
                <li key={title} className="grid grid-cols-[2.25rem_1fr] gap-x-4">
                  <span className="row-span-2 grid place-items-center w-9 h-9 rounded-full border-[1.5px] border-on-surface font-semibold">
                    {i + 1}
                  </span>
                  <h3 className="font-semibold text-lg">{title}</h3>
                  <p className="mt-1 text-on-surface-variant leading-relaxed">{body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-10 text-sm text-on-surface-variant max-w-2xl">
              Under the hood: Cohere finds the matching passages, Google&apos;s Gemma model writes the answer, and
              everything is stored in Postgres. When it can&apos;t find the answer in your documents, it says so instead of
              guessing.
            </p>
          </div>
        </section>

        <section className="border-t border-outline-variant bg-surface-container-low">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Want one for your company?</h2>
              <p className="mt-3 text-on-surface-variant leading-relaxed">
                Oracle was built by Jaefer Kemal, a software engineer in Addis Ababa. He sets it up with your documents,
                adds the chat box to your website and trains your staff.
              </p>
            </div>
            <a href={`${PORTFOLIO_URL}/contact`} className="btn-primary rounded-full px-6 py-3 self-start md:self-auto">
              Talk to Jaefer
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-on-surface-variant">
          <span>Oracle AI, a demo by Jaefer Kemal</span>
          <a href={PORTFOLIO_URL} className="underline underline-offset-2 hover:text-on-surface">
            Portfolio
          </a>
          <a href="https://github.com/Jaefer-Kemal/oracle-ai-backend" className="underline underline-offset-2 hover:text-on-surface">
            Code on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
