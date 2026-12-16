import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-on-surface grid place-items-center px-6">
      <div className="max-w-md">
        <h1 className="text-[2.4rem] leading-tight font-bold tracking-[-0.03em]">This page doesn&apos;t exist.</h1>
        <p className="mt-3 text-lg text-on-surface-variant leading-relaxed">
          The link may be old, or the address mistyped. The demo is on the home page.
        </p>
        <Link href="/" className="btn-primary mt-6 rounded-full px-6 min-h-11">
          Back to Oracle AI
        </Link>
      </div>
    </main>
  );
}
