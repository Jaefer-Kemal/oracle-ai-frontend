import type { Metadata } from "next";
import { BACKEND_REPO, FRONTEND_REPO, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

export const metadata: Metadata = {
  title: "How Oracle AI is built",
  description: "The models, the search and the limits behind the Oracle AI demo, for engineers who want to check.",
};

const STEPS = [
  ["Reading a file", "A PDF, Word, text or Markdown file is turned into plain text. PDF columns are read in layout mode so price tables keep their rows. Text is split into passages of up to 1,500 characters that overlap by 200, cut at paragraph breaks where possible."],
  ["Making it searchable", "Each passage becomes a 1,536-number vector with Cohere embed-v4.0, sent 48 at a time, and is stored in Postgres with pgvector."],
  ["Finding the passages", "A question is embedded the same way. The 12 nearest passages come back, then Cohere rerank-v3.5 puts them in order of how well they answer and the best 4 are kept."],
  ["Writing the answer", "Google Gemini (gemini-3.1-flash-lite) writes the answer from those passages only, in the language of the question. If the documents don't cover it, the reply says so and offers five general follow-up questions instead of guessing."],
  ["Showing the proof", "The answer comes back with the passages it used. The page highlights them, so a reader can check the answer against the source."],
];

const FACTS: [string, string][] = [
  ["Back end", "FastAPI, SQLAlchemy, Postgres with pgvector (Neon)"],
  ["Front end", "Next.js 16, React, Tailwind 4"],
  ["Search", "Cohere embed-v4.0 (1,536 dimensions) and rerank-v3.5"],
  ["Answers", "Google Gemini, gemini-3.1-flash-lite"],
  ["Sign-in", "JWT access tokens. Staff roles: admin, and a read-only viewer used by the demo button"],
  ["Limits", "Per visitor: 6 questions a minute and 40 a day. Whole demo: 1,500 a day. Sign-in attempts are limited too"],
  ["Privacy", "Website visitors' conversations are deleted after 14 days"],
  ["Hosting", "Render (back end, free tier, sleeps when idle) and Vercel (front end)"],
];

export default function HowItIsBuiltPage() {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <h1 className="text-[2rem] sm:text-[2.8rem] leading-[1.06] font-bold tracking-[-0.03em] text-balance">How Oracle AI is built</h1>
        <p className="mt-4 text-lg text-on-surface-variant leading-relaxed">
          For engineers who want to check. It is a retrieval-augmented assistant: it looks the answer up in your
          documents first and only then writes it. The code is public.
        </p>

        <h2 className="mt-12 text-xl font-bold tracking-tight">What happens to a question</h2>
        <ol className="mt-4 space-y-5">
          {STEPS.map(([t, body], i) => (
            <li key={t}>
              <h3 className="font-semibold"><span className="text-tertiary">{i + 1}. </span>{t}</h3>
              <p className="mt-1 text-on-surface-variant leading-relaxed">{body}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-xl font-bold tracking-tight">The parts</h2>
        <dl className="mt-3 border-t border-outline-variant">
          {FACTS.map(([k, v]) => (
            <div key={k} className="grid sm:grid-cols-[9rem_1fr] gap-x-6 gap-y-1 py-3 border-b border-outline-variant">
              <dt className="font-semibold">{k}</dt>
              <dd className="text-on-surface-variant leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 text-xl font-bold tracking-tight">What it does not do</h2>
        <ul className="mt-3 list-disc pl-5 space-y-2 text-on-surface-variant leading-relaxed">
          <li>It does not convert units or estimate. If a price is listed per length and you ask per tonne, it gives what is listed and says what is missing.</li>
          <li>It does not read text inside scanned images.</li>
          <li>The demo is a demo: the company is made up, and the free server sleeps when idle.</li>
        </ul>

        <p className="mt-12 text-on-surface-variant">
          Code:{" "}
          <a href={BACKEND_REPO} className="underline underline-offset-4 hover:text-on-surface">back end</a>
          {" · "}
          <a href={FRONTEND_REPO} className="underline underline-offset-4 hover:text-on-surface">front end</a>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
