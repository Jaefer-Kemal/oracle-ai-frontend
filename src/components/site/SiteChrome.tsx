import Link from "next/link";

export const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://jaeferkemal.pro.et";
export const BACKEND_REPO = "https://github.com/Jaefer-Kemal/oracle-ai-backend";
export const FRONTEND_REPO = "https://github.com/Jaefer-Kemal/oracle-ai-frontend";

const LINK = "items-center min-h-11 whitespace-nowrap hover:underline underline-offset-4";

const NAV = [
  { href: "/website-demo", label: "On your website" },
  { href: "/how-it-is-built", label: "How it's built" },
  { href: "/help", label: "Help" },
];

/** Header for the public pages. "forest" sits on the green field, "paper" on the page colour. */
export function SiteHeader({ tone = "paper" }: { tone?: "forest" | "paper" }) {
  const forest = tone === "forest";
  const muted = forest ? "text-[var(--on-forest-muted)] [&_a:hover]:text-[var(--on-forest)]" : "text-on-surface-variant [&_a:hover]:text-on-surface";
  return (
    <header className={forest ? "border-b border-[var(--forest-line)]" : "border-b border-outline-variant"}>
      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 min-h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className={`inline-flex items-center min-h-11 whitespace-nowrap text-lg font-bold tracking-tight ${forest ? "text-[var(--on-forest)]" : "text-on-surface"}`}
        >
          Oracle AI
        </Link>

        {/* Wide screens: every link in a row */}
        <nav aria-label="Main" className={`hidden md:flex items-center gap-x-6 text-[0.95rem] ${muted}`}>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`${LINK} inline-flex`}>
              {n.label}
            </Link>
          ))}
          <Link href="/login" className={`${LINK} inline-flex`}>
            Sign in
          </Link>
        </nav>

        {/* Phones: sign in stays visible, the rest folds into a menu */}
        <div className={`flex md:hidden items-center gap-x-4 text-[0.95rem] ${muted}`}>
          <Link href="/login" className={`${LINK} inline-flex`}>
            Sign in
          </Link>
          <details className="group">
            <summary
              className={`list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 min-h-11 px-3 rounded-full border ${forest ? "border-[var(--forest-line)] text-[var(--on-forest)]" : "border-outline-variant text-on-surface"}`}
            >
              Menu
              <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
            </summary>
            <nav
              aria-label="Main"
              className="absolute right-5 top-full z-20 mt-1 w-56 rounded-xl border border-outline-variant bg-surface-container-lowest p-1.5 text-on-surface shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)]"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex items-center min-h-11 rounded-lg px-3 hover:bg-surface-container">
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-outline-variant">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem] text-on-surface-variant">
        <span className="py-2">Oracle AI, a demo by Jaefer Kemal</span>
        <a href={PORTFOLIO_URL} className="inline-flex items-center min-h-11 underline underline-offset-2 hover:text-on-surface">
          Portfolio
        </a>
        <a href={BACKEND_REPO} className="inline-flex items-center min-h-11 underline underline-offset-2 hover:text-on-surface">
          Back-end code
        </a>
        <a href={FRONTEND_REPO} className="inline-flex items-center min-h-11 underline underline-offset-2 hover:text-on-surface">
          Front-end code
        </a>
      </div>
    </footer>
  );
}
