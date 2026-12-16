"use client";

// Shared building blocks for the admin screens, so every screen uses the same
// buttons, panels, filters and table chrome.

import React from "react";
import { isReadOnly } from "@/lib/auth";

type ButtonVariant = "primary" | "secondary" | "danger" | "quiet";

const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:opacity-90",
  secondary: "bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container",
  danger: "bg-surface-container-lowest text-error border border-error/40 hover:bg-error/5",
  quiet: "text-on-surface-variant hover:text-on-surface hover:bg-surface-container",
};

const WRITE_ICONS = ["delete", "delete_forever", "restore_from_trash"];

/** A button that changes data is switched off in the read-only demo. Pass `write` to mark one that isn't obvious. */
export function Button({
  variant = "secondary",
  icon,
  className = "",
  children,
  write,
  disabled,
  title,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; icon?: string; write?: boolean }) {
  const [demo, setDemo] = React.useState(false);
  React.useEffect(() => setDemo(isReadOnly()), []);
  const changesData = write ?? (variant === "danger" || (icon ? WRITE_ICONS.includes(icon) : false));
  const locked = demo && changesData;
  return (
    <button
      {...rest}
      disabled={disabled || locked}
      title={locked ? "Read-only demo: changes are turned off" : title}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${buttonStyles[variant]} ${className}`}
    >
      {icon && <Icon name={icon} className="text-[18px]" />}
      {children}
    </button>
  );
}

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`material-symbols-outlined leading-none ${className}`}>
      {name}
    </span>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-outline-variant bg-surface-container-lowest ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4">
          <div>
            {title && <h3 className="text-base font-semibold text-on-surface">{title}</h3>}
            {description && <p className="mt-0.5 text-sm text-on-surface-variant">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-outline-variant bg-surface-container-lowest p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary ${
            value === o.value ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block min-w-[220px] flex-1">
      <span className="sr-only">{placeholder}</span>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/80 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

/** PDF, TXT, MD, DOCX for files; "Typed" for answers entered in the dashboard. */
export function fileKind(doc: { filename?: string; source_type?: string }): string {
  if (doc.source_type === "manual") return "Typed";
  const ext = (doc.filename || "").split(".").pop()?.toUpperCase();
  return ext && ext.length <= 4 ? ext : "File";
}

export function KindTag({ doc }: { doc: { filename?: string; source_type?: string } }) {
  const kind = fileKind(doc);
  return (
    <span className="inline-flex min-w-[3rem] justify-center rounded-md border border-outline-variant bg-surface-container px-1.5 py-0.5 text-xs font-semibold text-on-surface-variant">
      {kind}
    </span>
  );
}

export function formatDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon name={icon} className="text-[32px] text-on-surface-variant/70" />
      <p className="mt-3 font-semibold text-on-surface">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-on-surface-variant">{children}</div>}
    </div>
  );
}

export function Pagination({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-outline-variant px-5 py-3 text-sm">
      <span className="text-on-surface-variant">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" icon="chevron_left" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          Previous
        </Button>
        <Button variant="secondary" onClick={() => onPage(page + 1)} disabled={page >= pages}>
          Next
          <Icon name="chevron_right" className="text-[18px]" />
        </Button>
      </div>
    </div>
  );
}

export const tableHead = "bg-surface-container-low text-left text-xs font-semibold text-on-surface-variant";
export const cell = "px-5 py-3 align-middle";
export const inputClass =
  "w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
