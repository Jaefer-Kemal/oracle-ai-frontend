"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { API_BASE, clearToken, getInitials, getUsername, isReadOnly } from "@/lib/auth";

const ADMIN_NAV = [
  { id: "overview", label: "Overview", icon: "space_dashboard", href: "/admin?tab=overview" },
  { id: "docs", label: "Documents", icon: "description", href: "/admin?tab=docs" },
  { id: "ingest", label: "Add knowledge", icon: "note_add", href: "/admin?tab=ingest" },
  { id: "audit", label: "Conversations", icon: "forum", href: "/admin?tab=audit" },
  { id: "trash", label: "Trash", icon: "delete", href: "/admin?tab=trash" },
  { id: "config", label: "Settings", icon: "tune", href: "/admin?tab=config" },
];

function NavLink({ href, icon, label, active }: { href: string; icon: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary-container ${
        active
          ? "bg-primary-container font-semibold text-on-primary-container"
          : "text-rail-muted hover:bg-rail-hover hover:text-rail-text"
      }`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[20px] leading-none">
        {icon}
      </span>
      {label}
    </Link>
  );
}

function SidebarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "overview";

  const [sessions, setSessions] = useState<{ id: string; title: string }[]>([]);
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(false);

  const inChat = pathname === "/admin/chat";
  const onDashboard = pathname === "/admin";

  useEffect(() => {
    setMounted(true);
    setUsername(getUsername());
    setReadOnly(isReadOnly());
    if (inChat) {
      api
        .getSessions(false, "all", "newest", 1, 10)
        .then((d) => setSessions(d.items || []))
        .catch(() => {});
    }
    const toggle = () => setIsOpen((v) => !v);
    window.addEventListener("toggle-oracle-sidebar", toggle);
    return () => window.removeEventListener("toggle-oracle-sidebar", toggle);
  }, [pathname, inChat]);

  useEffect(() => setIsOpen(false), [pathname, searchParams]);

  const startTestChat = () => {
    localStorage.removeItem("oracle_used_suggestions");
    window.dispatchEvent(new Event("oracle-reset"));
    router.push(`/admin/chat?session=${crypto.randomUUID()}`);
  };

  const signOut = () => {
    fetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" }).catch(() => {});
    clearToken();
    router.replace(readOnly ? "/" : "/login");
  };

  if (!mounted) return null;

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[55] bg-black/40 oracle-mobile-only" onClick={() => setIsOpen(false)} aria-hidden="true" />
      )}

      <aside
        aria-label="Admin navigation"
        className={`fixed bottom-0 left-0 top-0 z-[60] flex w-[256px] flex-col bg-rail text-rail-text transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <Link href="/admin?tab=overview" className="flex items-center gap-2.5 px-5 pb-6 pt-5">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            {/* Lines of text with one highlighted: the product in one mark */}
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M3 5.5h14M3 14.5h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
              <rect x="2" y="8" width="16" height="4" rx="1" fill="#fff1b8" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="text-base font-semibold">Oracle AI</span>
        </Link>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 oracle-scroll">
          <div className="space-y-0.5">
            {ADMIN_NAV.map((item) => (
              <NavLink key={item.id} href={item.href} icon={item.icon} label={item.label} active={onDashboard && tab === item.id} />
            ))}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={startTestChat}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                inChat ? "bg-primary-container font-semibold text-on-primary-container" : "text-rail-muted hover:bg-rail-hover hover:text-rail-text"
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[20px] leading-none">chat</span>
              Test the assistant
            </button>

            {inChat && sessions.length > 0 && (
              <div className="space-y-0.5 border-l border-white/10 ml-5 pl-2">
                {sessions.slice(0, 8).map((s) => {
                  const active = searchParams.get("session") === s.id;
                  return (
                    <Link
                      key={s.id}
                      href={`/admin/chat?session=${s.id}`}
                      className={`block truncate rounded-md px-2 py-1.5 text-sm ${
                        active ? "bg-rail-hover text-rail-text" : "text-rail-muted hover:text-rail-text"
                      }`}
                    >
                      {s.title || "New chat"}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="space-y-0.5 border-t border-white/10 px-3 py-3">
          <NavLink href="/how-it-is-built" icon="menu_book" label="How it's built" active={false} />
          <NavLink href="/help" icon="help" label="Help" active={false} />
          <NavLink href="/" icon="public" label="View the website" active={false} />
        </div>

        <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
            {getInitials(username)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{readOnly ? "Demo visitor" : username || "Admin"}</p>
            <p className="text-xs text-rail-muted">{readOnly ? "Read-only" : "Administrator"}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            title={readOnly ? "Leave the demo" : "Sign out"}
            aria-label={readOnly ? "Leave the demo" : "Sign out"}
            className="rounded-lg p-2 text-rail-muted hover:bg-rail-hover hover:text-rail-text"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px] leading-none">logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default function Sidebar() {
  return (
    <Suspense fallback={<div className="fixed bottom-0 left-0 top-0 w-[256px] bg-rail" />}>
      <SidebarContent />
    </Suspense>
  );
}
