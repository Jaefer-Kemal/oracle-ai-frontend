import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

export const metadata: Metadata = {
  title: "Help for staff · Oracle AI",
  description: "How to add documents, check conversations and keep the assistant's answers right.",
};

const GROUPS: { heading: string; items: { q: string; a: string }[] }[] = [
  {
    heading: "Adding what the assistant knows",
    items: [
      {
        q: "How do I add a document?",
        a: "Open Add knowledge in the dashboard and choose Upload a file. PDF, Word (.docx), plain text and Markdown files work. The assistant can use the file a few seconds after it uploads.",
      },
      {
        q: "A fact isn't in any document yet. What do I do?",
        a: "Use Type an answer on the same page. Write the question and its answer, for example a new phone number. It is treated like a short document.",
      },
      {
        q: "A PDF was added but the answers miss its tables.",
        a: "Text inside scanned images can't be read. Use a PDF that was exported from Word or Excel, or type the key figures with Type an answer.",
      },
      {
        q: "How do I remove an old document?",
        a: "Open Documents, tick the file and move it to the trash. The assistant stops using it at once. You can restore it from Trash until you delete it for good.",
      },
    ],
  },
  {
    heading: "Checking what customers ask",
    items: [
      {
        q: "Where can I see the conversations?",
        a: "Open Conversations. Choose Website visitors to see real questions, or Test chats to see your own. Each conversation shows the passages the assistant used.",
      },
      {
        q: "The assistant said it couldn't find an answer. Why?",
        a: "None of your documents covered the question. Read the conversation, then add the missing fact with Type an answer or upload the right document. This is the most useful list for improving the assistant.",
      },
      {
        q: "How long are visitors' conversations kept?",
        a: "Fourteen days. After that they are deleted automatically. You can delete one sooner from Conversations.",
      },
    ],
  },
  {
    heading: "Settings",
    items: [
      {
        q: "Can I change the greeting and the starter questions?",
        a: "Yes. Open Settings. Starter questions appear on your website's chat before a visitor types anything.",
      },
      {
        q: "Can I change my password?",
        a: "Yes, under Your account in Settings.",
      },
    ],
  },
  {
    heading: "This demo",
    items: [
      {
        q: "Why can't I change anything?",
        a: "The public demo is read-only so that visitors can look around safely. The sign-in you get from the demo button lasts one hour.",
      },
      {
        q: "Why is the first answer slow?",
        a: "The demo runs on free hosting that sleeps when nobody uses it. The first answer after a quiet period can take up to a minute. After that it answers in a few seconds.",
      },
      {
        q: "Are there limits on questions?",
        a: "Each visitor can ask 6 questions a minute and 40 a day on the demo. A real installation sets its own limits.",
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <h1 className="text-[2rem] sm:text-[2.8rem] leading-[1.06] font-bold tracking-[-0.03em] text-balance">Help for staff</h1>
        <p className="mt-4 text-lg text-on-surface-variant leading-relaxed">
          How to keep the assistant&apos;s answers right. You can try every screen mentioned here in the{" "}
          <Link href="/" className="underline underline-offset-4 hover:text-on-surface">read-only demo</Link>.
        </p>

        {GROUPS.map((g) => (
          <section key={g.heading} className="mt-12">
            <h2 className="text-xl font-bold tracking-tight">{g.heading}</h2>
            <div className="mt-3 border-t border-outline-variant">
              {g.items.map((it) => (
                <details key={it.q} className="group border-b border-outline-variant">
                  <summary className="cursor-pointer min-h-12 py-3 flex items-center justify-between gap-4 font-semibold list-none [&::-webkit-details-marker]:hidden">
                    <span>{it.q}</span>
                    <span aria-hidden="true" className="text-on-surface-variant text-xl leading-none group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="pb-4 pr-8 text-on-surface-variant leading-relaxed">{it.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
