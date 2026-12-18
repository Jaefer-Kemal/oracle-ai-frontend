"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Markdown from "@/components/chat/Markdown";
import { api } from "@/lib/api";
import { API_BASE, setToken } from "@/lib/auth";
import { PORTFOLIO_URL, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// The sample documents loaded by the back end's seed script (seed_demo.py).
const DEMO_DOCUMENTS = [
  { file: "company-overview.md", title: "Company overview" },
  { file: "delivery.md", title: "Delivery and pickup" },
  { file: "delivery-zones-and-fees.md", title: "Delivery zones and fees" },
  { file: "price-list-2026.pdf", title: "Price list and payment terms" },
  { file: "products-cement.md", title: "Cement" },
  { file: "products-reinforcement-bar.md", title: "Reinforcement bars" },
  { file: "products-roofing-and-tiles.md", title: "Roofing sheets and tiles" },
  { file: "products-paint-clearcoat.md", title: "ClearCoat paints" },
  { file: "quotes-and-bulk-orders.md", title: "Quotes and bulk orders" },
  { file: "business-accounts-and-credit.md", title: "Business accounts and credit" },
  { file: "returns-warranty.md", title: "Returns and warranty" },
  { file: "warranty-claims.md", title: "Warranty claims, step by step" },
  { file: "contractor-faq.md", title: "Contractor FAQ" },
  { file: "complaints-and-contact.md", title: "Complaints and contact" },
  { file: "holidays-and-schedule.md", title: "Holidays and special schedule" },
  { file: "showroom-hours.txt", title: "Showroom and opening hours" },
  { file: "amharic-delivery-and-payment.md", title: "Delivery and payment (Amharic)" },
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

function excerpt(text: string, max = 300): string {
  // Quotes are shown as plain text, so drop Markdown markers such as **bold**.
  const clean = text.replace(/^#+\s.*$/gm, "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (sentenceEnd > max * 0.5) return cut.slice(0, sentenceEnd + 1);
  return cut.replace(/\s\S*$/, "") + "…";
}

function titleFor(filename: string): string {
  return DEMO_DOCUMENTS.find((d) => d.file === filename)?.title || filename;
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
  // The file list starts open on wide screens and folded on phones, where space is short.
  const [docsOpen, setDocsOpen] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) setDocsOpen(true);
  }, []);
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

  function newQuestion() {
    setMessages([]);
    setSessionId(undefined);
    setInput("");
    inputRef.current?.focus({ preventScroll: true });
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
      <div className="forest-field">
        <SiteHeader tone="forest" />
      </div>

      <main>
        <section className="forest-field">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-16 pb-10 sm:pb-14">
          <div className="max-w-3xl">
            <h1 className="text-[2.15rem] sm:text-[3.6rem] leading-[1.04] font-bold tracking-[-0.03em] text-[var(--on-forest)] text-balance">
              Answers from your own documents.
            </h1>
            <p className="mt-4 sm:mt-5 text-base sm:text-xl leading-relaxed text-[var(--on-forest-muted)] max-w-2xl">
              Oracle reads your company&apos;s policies, price lists and manuals, then answers customers from them, in
              the language they write in. Every answer shows the passage it came from.
            </p>
          </div>

          <p className="mt-6 sm:mt-8 text-[var(--on-forest-muted)]">
            Try it below. The demo answers for <strong className="text-[var(--on-forest)] font-semibold">Example Trading PLC</strong>, a
            fictional building-materials company in Addis Ababa.
          </p>

          {/* One demo: a made-up company website with the assistant open in its corner, the way a
              client's customer would meet it. The chat is live and answers from the sample documents. */}
          <div className="mt-5 min-w-0 rounded-2xl bg-surface-container-lowest text-on-surface overflow-clip shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant px-4 sm:px-5 py-3">
              <span className="font-bold tracking-tight truncate">Example Trading PLC</span>
              <span className="hidden sm:block text-[0.9rem] text-on-surface-variant whitespace-nowrap">Products · Delivery · Contact</span>
              <span className="sm:hidden text-[0.85rem] text-on-surface-variant whitespace-nowrap">Sample website</span>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_420px]">
              {/* The company's own page, on wide screens only */}
              <div className="hidden lg:flex min-w-0 flex-col gap-8 bg-surface-container-low p-8">
                <div>
                  <p className="text-[1.9rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance">
                    Cement, steel, roofing and paint, delivered across Addis Ababa.
                  </p>
                  <p className="mt-3 max-w-md text-on-surface-variant leading-relaxed">
                    Questions about prices, delivery or payment? The assistant answers from the company&apos;s own documents,
                    and shows where each answer came from.
                  </p>
                </div>
                <ul className="grid grid-cols-2 gap-2 text-[0.95rem]" aria-label="Products">
                  {["Cement and concrete", "Reinforcement bars", "Roofing sheets and tiles", "Paint and coatings"].map((x) => (
                    <li key={x} className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-medium">
                      {x}
                    </li>
                  ))}
                </ul>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-outline-variant pt-6 text-[0.95rem]">
                  <div>
                    <dt className="text-on-surface-variant">Showroom</dt>
                    <dd className="font-medium">Bole Road, Addis Ababa</dd>
                  </div>
                  <div>
                    <dt className="text-on-surface-variant">Open</dt>
                    <dd className="font-medium">Mon–Fri 8:30–18:00, Sat to 13:00</dd>
                  </div>
                  <div>
                    <dt className="text-on-surface-variant">Delivery</dt>
                    <dd className="font-medium">Addis Ababa and the regions</dd>
                  </div>
                  <div>
                    <dt className="text-on-surface-variant">Payment</dt>
                    <dd className="font-medium">Bank transfer, Telebirr, cash</dd>
                  </div>
                </dl>
              </div>

              {/* The assistant, as it opens on the website */}
              <div className="flex min-w-0 flex-col h-[70svh] min-h-[440px] max-h-[620px] lg:h-[620px] lg:border-l border-outline-variant">
                <div className="flex shrink-0 items-center justify-between gap-3 bg-primary px-4 sm:px-5 min-h-14 text-[var(--on-primary)]">
                  <p className="font-semibold truncate">Ask Example Trading</p>
                  <p className="flex shrink-0 items-center gap-3 text-[0.9rem] opacity-90" aria-live="polite">
                    {messages.length > 0 && (
                      <button type="button" onClick={newQuestion} className="min-h-11 whitespace-nowrap underline underline-offset-4">
                        New chat
                      </button>
                    )}
                    {server === "ready" && "Online"}
                    {server === "checking" && "Connecting…"}
                    {server === "waking" && "Waking up"}
                    {server === "down" && "Offline"}
                  </p>
                </div>

              <div ref={logRef} className="flex-1 min-h-0 overflow-y-auto oracle-scroll px-4 sm:px-5 py-5 space-y-5" aria-live="polite">
                {messages.length === 0 && (
                  <div>
                    <p className="text-on-surface-variant">Ask about delivery, payment, returns or opening hours. Or start with one of these:</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {starters.map((q, i) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => ask(q)}
                          className={`${i >= 3 ? "hidden sm:inline-flex" : "inline-flex"} items-center rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 min-h-11 text-[1rem] text-on-surface hover:border-on-surface transition-colors text-left`}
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
                        <div className="mt-3 space-y-2">
                          {m.sources.slice(0, 2).map((src, si) => (
                            <figure key={si} className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3">
                              <figcaption className="text-[0.95rem] text-on-surface-variant">
                                From <span className="font-medium text-on-surface">{titleFor(src.filename)}</span>
                              </figcaption>
                              <blockquote className="mt-1.5 font-serif text-[1rem] leading-relaxed text-on-surface">
                                <mark className="mark-sweep px-0.5 rounded-sm">
                                  {excerpt(src.content)}
                                </mark>
                              </blockquote>
                            </figure>
                          ))}
                          {m.sources.length > 2 && (
                            <details className="text-[0.95rem] text-on-surface-variant">
                              <summary className="cursor-pointer min-h-11 inline-flex items-center underline underline-offset-4">
                                Show {m.sources.length - 2} more {m.sources.length - 2 === 1 ? "passage" : "passages"}
                              </summary>
                              <div className="mt-2 space-y-2">
                                {m.sources.slice(2).map((src, si) => (
                                  <figure key={si} className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3">
                                    <figcaption>
                                      From <span className="font-medium text-on-surface">{titleFor(src.filename)}</span>
                                    </figcaption>
                                    <blockquote className="mt-1.5 font-serif text-[1rem] leading-relaxed text-on-surface">
                                      {excerpt(src.content)}
                                    </blockquote>
                                  </figure>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      )}
                      {m.followUps && m.followUps.length > 0 && i === messages.length - 1 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {m.followUps.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => ask(q)}
                              className="rounded-full border border-outline-variant px-4 py-2.5 min-h-11 text-[1rem] text-on-surface hover:border-on-surface transition-colors text-left"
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

              <form onSubmit={onSubmit} className="shrink-0 border-t border-outline-variant bg-surface-container-lowest p-3 flex gap-2">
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
                  placeholder="Ask in English or Amharic"
                  className="flex-1 min-w-0 min-h-11 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-base text-on-surface placeholder:text-on-surface-variant focus-visible:border-primary"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="btn-primary rounded-full px-6 min-h-11 disabled:opacity-50"
                >
                  Ask
                </button>
              </form>
              </div>
            </div>
          </div>

          {/* What the assistant knows, and the dashboard behind it */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <details
              open={docsOpen}
              onToggle={(e) => setDocsOpen((e.currentTarget as HTMLDetailsElement).open)}
              className="group min-w-0 rounded-2xl bg-surface-container-lowest text-on-surface"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 min-h-14 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="font-semibold">What it knows</span>
                  <span className="text-on-surface-variant">
                    {" "}· 17 files{citedFiles.size > 0 ? `, ${citedFiles.size} used in the last answer` : ""}
                  </span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
              </summary>
              <div className="border-t border-outline-variant px-3 pb-3 pt-2">
                <p className="px-2 py-2 text-[0.95rem] text-on-surface-variant">Markdown, PDF and plain text. Nothing else.</p>
                <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {DEMO_DOCUMENTS.map((d) => {
                    const cited = citedFiles.has(d.file);
                    return (
                      <li
                        key={d.file}
                        className={`flex min-w-0 items-start gap-3 rounded-lg px-3 py-2 transition-colors duration-300 ${
                          cited ? "bg-primary-container text-on-primary-container" : "text-on-surface"
                        }`}
                      >
                        <span className={cited ? "text-on-primary-container" : "text-on-surface-variant"}>
                          <DocIcon />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium leading-snug">{d.title}</span>
                          <span className={`block truncate text-[0.9rem] ${cited ? "text-on-primary-container" : "text-on-surface-variant"}`}>
                            {cited ? "Used in the last answer" : d.file}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </details>

            <div className="min-w-0 rounded-2xl border border-[var(--forest-line)] p-5 text-[var(--on-forest)]">
              <p className="text-[0.95rem] text-[var(--on-forest-muted)]">
                Staff add and remove documents in the dashboard. See it with sample data:
              </p>
              <button
                type="button"
                onClick={openDemo}
                disabled={demoLoading}
                className="mt-3 w-full min-h-11 rounded-full border-[1.5px] border-[var(--on-forest)] px-4 py-2.5 font-semibold hover:bg-[var(--on-forest)] hover:text-[#1e473b] transition-colors disabled:opacity-60"
              >
                {demoLoading ? "Opening…" : "Look inside the dashboard"}
              </button>
              <p className="mt-2 text-[0.9rem] text-[var(--on-forest-muted)]">Read-only. Changes are turned off.</p>
              {demoError && (
                <p role="alert" className="mt-2 text-sm text-[#ffb4ab]">
                  {demoError}
                </p>
              )}
            </div>
          </div>
        </div>
        </section>

        <section id="website" className="border-t border-outline-variant">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
            <div className="max-w-xl min-w-0">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">Plug it into any website</h2>
              <p className="mt-4 text-lg text-on-surface-variant leading-relaxed">
                One line of code puts a chat button on your site. It works on WordPress, Wix, Shopify or a hand-written
                page, and it takes your brand colour.
              </p>
              <Link href="/website-demo" className="btn-action mt-6 rounded-full px-6 min-h-11">
                See it on a sample website
              </Link>
            </div>
            <div className="min-w-0">
              <p className="text-[0.95rem] text-on-surface-variant">Paste this before the closing body tag:</p>
              <pre className="mt-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 whitespace-pre-wrap break-all text-[0.9rem] leading-relaxed font-mono text-on-surface">{`<script
  src="https://oracle-ai-demo.vercel.app/embed.js"
  data-primary-color="#1E473B"
  data-position="bottom-right"
  async></script>`}</pre>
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
                <li key={title}>
                  <h3 className="font-semibold text-lg">
                    <span className="text-tertiary">{i + 1}. </span>
                    {title}
                  </h3>
                  <p className="mt-1.5 text-on-surface-variant leading-relaxed">{body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-10 text-[0.95rem] text-on-surface-variant max-w-2xl">
              When it can&apos;t find the answer in your documents, it says so instead of guessing.{" "}
              <Link href="/how-it-is-built" className="underline underline-offset-4 hover:text-on-surface">
                How it&apos;s built
              </Link>
              .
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
            <a href={`${PORTFOLIO_URL}/contact`} className="btn-action rounded-full px-6 min-h-11 self-start md:self-auto">
              Talk to Jaefer
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
