"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

const SWATCHES = [
  { name: "Forest", hex: "#1E473B" },
  { name: "Brick", hex: "#B44A17" },
  { name: "Blue", hex: "#1D4E89" },
  { name: "Charcoal", hex: "#2B2F36" },
];

declare global {
  interface Window {
    __oracleWidgetLoaded?: boolean;
  }
}

function removeWidget() {
  document.querySelectorAll("[data-oracle-widget]").forEach((el) => el.remove());
  document.querySelectorAll('script[data-oracle-demo]').forEach((el) => el.remove());
  window.__oracleWidgetLoaded = false;
}

export default function WebsiteDemoPage() {
  const [color, setColor] = useState(SWATCHES[0].hex);
  const [side, setSide] = useState<"bottom-right" | "bottom-left">("bottom-right");
  const [copied, setCopied] = useState(false);
  const origin = typeof window === "undefined" ? "https://oracle-ai-demo.vercel.app" : window.location.origin;

  // Load the real widget exactly as a customer's site would, and reload it when an option changes.
  useEffect(() => {
    removeWidget();
    const el = document.createElement("script");
    el.src = `${window.location.origin}/embed.js`;
    el.async = true;
    el.setAttribute("data-primary-color", color);
    el.setAttribute("data-position", side);
    el.setAttribute("data-title", "Example Trading PLC");
    el.setAttribute("data-oracle-demo", "");
    document.body.appendChild(el);
    return removeWidget;
  }, [color, side]);

  const snippet = `<script
  src="${origin}/embed.js"
  data-primary-color="${color}"
  data-position="${side}"
  async></script>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the snippet is selectable text */
    }
  }

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <SiteHeader />
      <main>
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-8">
          <h1 className="text-[2rem] sm:text-[2.8rem] leading-[1.06] font-bold tracking-[-0.03em] text-balance max-w-3xl">
            The same assistant, as a chat button on a company website
          </h1>
          <p className="mt-4 text-lg text-on-surface-variant max-w-2xl leading-relaxed">
            The page below is a made-up website for Example Trading PLC. The chat button in the corner is the real
            widget, answering from the same documents. Try it, then change its colour.
          </p>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <div>
              <h2 className="font-semibold">Colour</h2>
              <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label="Button colour">
                {SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    onClick={() => setColor(s.hex)}
                    aria-pressed={color === s.hex}
                    className={`min-h-11 inline-flex items-center gap-2 rounded-full border px-4 ${color === s.hex ? "border-primary bg-surface-container-lowest font-semibold" : "border-outline-variant hover:border-primary"}`}
                  >
                    <span aria-hidden="true" className="inline-block w-5 h-5 rounded-full" style={{ background: s.hex }} />
                    {s.name}
                  </button>
                ))}
              </div>
              <h2 className="mt-6 font-semibold">Side of the page</h2>
              <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label="Side of the page">
                {(["bottom-right", "bottom-left"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSide(v)}
                    aria-pressed={side === v}
                    className={`min-h-11 rounded-full border px-4 ${side === v ? "border-primary bg-surface-container-lowest font-semibold" : "border-outline-variant hover:border-primary"}`}
                  >
                    {v === "bottom-right" ? "Right" : "Left"}
                  </button>
                ))}
              </div>
              <ul className="mt-6 space-y-2 text-on-surface-variant leading-relaxed list-disc pl-5">
                <li>Paste the line on the right before the closing body tag of every page.</li>
                <li>It works on WordPress, Wix, Shopify and plain HTML.</li>
                <li>The chat loads only when a visitor opens it, so it does not slow your page.</li>
                <li>Options: <code className="font-mono text-[0.9rem]">data-size</code> (slim, standard or wide) and <code className="font-mono text-[0.9rem]">data-title</code>.</li>
              </ul>
            </div>
            <div>
              <h2 className="font-semibold">Your install line</h2>
              <pre className="mt-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 whitespace-pre-wrap break-all text-[0.9rem] leading-relaxed font-mono">{snippet}</pre>
              <div className="mt-3 flex items-center gap-4">
                <button type="button" onClick={copy} className="btn-primary min-h-11 rounded-full px-6">
                  Copy the line
                </button>
                <span role="status" className="text-[0.95rem] text-on-surface-variant">{copied ? "Copied" : ""}</span>
              </div>
            </div>
          </div>
        </section>

        {/* A made-up customer website */}
        <section aria-label="Sample website: Example Trading PLC" className="border-y border-outline-variant bg-white text-[#1b1b1b]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="flex items-center justify-between gap-4 py-5 border-b border-[#e5e5e5]">
              <span className="font-bold text-xl tracking-tight">Example Trading PLC</span>
              <span className="text-[0.95rem] text-[#555] hidden sm:block">Products · Delivery · Contact</span>
            </div>
            <div className="py-12 sm:py-16 grid gap-10 md:grid-cols-[1.3fr_1fr] items-center">
              <div>
                <p className="text-[2rem] sm:text-[2.6rem] leading-[1.08] font-bold tracking-[-0.02em] text-balance">
                  Cement, steel, roofing and paint, delivered across Addis Ababa.
                </p>
                <p className="mt-4 text-lg text-[#444] max-w-xl leading-relaxed">
                  Visit our showroom or ask the assistant in the corner about prices, delivery or payment terms.
                </p>
                <p className="mt-6 inline-block rounded-md border border-[#1b1b1b] px-5 py-3 font-semibold">Request a quote</p>
              </div>
              <ul className="grid gap-3 text-[#333]">
                {["Cement and concrete", "Reinforcement bars", "Roofing sheets and tiles", "Paint and coatings"].map((x) => (
                  <li key={x} className="border border-[#e5e5e5] rounded-lg px-4 py-3 font-medium">{x}</li>
                ))}
              </ul>
            </div>
            <p className="pb-8 text-[0.9rem] text-[#666]">Sample page. Example Trading PLC is a made-up company.</p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
          <p className="text-on-surface-variant max-w-2xl leading-relaxed">
            Want this on your site, answering from your own price lists and policies?{" "}
            <Link href="/" className="underline underline-offset-4 hover:text-on-surface">Back to the demo</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
