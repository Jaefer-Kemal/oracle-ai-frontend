import Link from "next/link";

export const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://jaeferkemal.pro.et";
export const BACKEND_REPO = "https://github.com/Jaefer-Kemal/oracle-ai-backend";
export const FRONTEND_REPO = "https://github.com/Jaefer-Kemal/oracle-ai-frontend";

const LINK = "inline-flex items-center min-h-11 hover:underline underline-offset-4";

/** Header for the public pages. "forest" sits on the green field, "paper" on the page colour. */
export function SiteHeader({ tone = "paper" }: { tone?: "forest" | "paper" }) {
  const forest = tone === "forest";
  return (
    <header className={forest ? "border-b border-[var(--forest-line)]" : "border-b border-outline-variant"}>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 min-h-16 flex items-center justify-between gap-4">
        <Link href="/" className={`inline-flex items-center min-h-11 text-lg font-bold tracking-tight ${forest ? "text-[var(--on-forest)]" : "text-on-surface"}`}>
          Oracle AI
        </Link>
        <nav
          aria-label="Main"
          className={`flex items-center gap-x-5 text-[0.95rem] ${forest ? "text-[var(--on-forest-muted)] [&_a:hover]:text-[var(--on-forest)]" : "text-on-surface-variant [&_a:hover]:text-on-surface"}`}
        >
          <Link href="/website-demo" className={LINK}>
            On your website
          </Link>
          <Link href="/how-it-is-built" className={`${LINK} hidden md:inline-flex`}>
            How it&apos;s built
          </Link>
          <Link href="/help" className={`${LINK} hidden sm:inline-flex`}>
            Help
          </Link>
          <Link href="/login" className={LINK}>
            Sign in
          </Link>
        </nav>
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
