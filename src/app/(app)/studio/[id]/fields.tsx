"use client";

import { useState } from "react";

// Small, calm form controls for the studio's side panels.

export const input =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[14px] leading-snug outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15";

export function Label({ children, count, max }: { children: React.ReactNode; count?: number; max?: number }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px] font-semibold text-ink/70">
      <span>{children}</span>
      {max !== undefined && count !== undefined && <span className={`tabular-nums font-medium ${count > max ? "text-bad" : "text-faint"}`}>{count}/{max}</span>}
    </span>
  );
}

export function Text({ label, value, onChange, max, rows, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; max?: number; rows?: number; placeholder?: string; hint?: string }) {
  return (
    <label className="block">
      <Label count={value.length} max={max}>{label}</Label>
      {rows ? (
        <textarea className={`${input} resize-y`} rows={rows} value={value} maxLength={max ? max + 40 : undefined} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={input} value={value} maxLength={max ? max + 20 : undefined} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

type Row = Record<string, string>;

/** A list of two-field items (service name + description, question + answer…). */
export function Pairs<T extends Row>({ title, items, onChange, fields, max, addLabel, empty }: { title: string; items: T[]; onChange: (rows: T[]) => void; fields: { key: keyof T & string; label: string; max: number; rows?: number }[]; max: number; addLabel: string; empty: T }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpen(j);
  };
  return (
    <div>
      <p className="mb-2 flex items-center justify-between text-[12px] font-semibold text-ink/70">
        <span>{title}</span>
        <span className="font-medium text-faint">{items.length}/{max}</span>
      </p>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className={`rounded-xl border bg-white transition ${open === i ? "border-accent/50 shadow-[0_8px_24px_-16px_rgba(242,100,30,.6)]" : "border-line"}`}>
            <div className="flex items-center gap-1 pr-1.5">
              <button onClick={() => setOpen(open === i ? null : i)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-[13.5px] font-semibold">
                {it[fields[0].key] || <span className="text-faint">Untitled</span>}
              </button>
              <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</IconBtn>
              <IconBtn label="Remove" onClick={() => (onChange(items.filter((_, k) => k !== i)), setOpen(null))} danger>✕</IconBtn>
            </div>
            {open === i && (
              <div className="space-y-2.5 border-t border-line px-3 pt-2.5 pb-3">
                {fields.map((f) => (
                  <Text key={f.key} label={f.label} value={it[f.key] ?? ""} max={f.max} rows={f.rows} onChange={(v) => onChange(items.map((x, k) => (k === i ? { ...x, [f.key]: v } : x)))} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {items.length < max && (
        <button onClick={() => (onChange([...items, { ...empty }]), setOpen(items.length))} className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/20 text-[13px] font-semibold text-muted transition hover:border-accent hover:text-accent">
          + {addLabel}
        </button>
      )}
    </div>
  );
}

export function Paragraphs({ items, onChange }: { items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-2.5">
      {items.map((p, i) => (
        <div key={i} className="relative">
          <Text label={`Paragraph ${i + 1}`} value={p} rows={4} max={600} onChange={(v) => onChange(items.map((x, k) => (k === i ? v : x)))} />
          {items.length > 1 && (
            <button onClick={() => onChange(items.filter((_, k) => k !== i))} className="absolute top-0 right-12 text-[12px] font-semibold text-muted hover:text-bad">Remove</button>
          )}
        </div>
      ))}
      {items.length < 4 && (
        <button onClick={() => onChange([...items, ""])} className="h-9 w-full rounded-xl border border-dashed border-ink/20 text-[13px] font-semibold text-muted hover:border-accent hover:text-accent">+ Add a paragraph</button>
      )}
    </div>
  );
}

export function Chips({ label, items, onChange, max, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; max: number; placeholder: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v) && items.length < max) onChange([...items, v]);
    setDraft("");
  };
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5">
        {items.map((a) => (
          <span key={a} className="inline-flex items-center gap-1 rounded-full bg-cream2 py-1 pr-1.5 pl-3 text-[13px] font-medium">
            {a}
            <button aria-label={`Remove ${a}`} onClick={() => onChange(items.filter((x) => x !== a))} className="grid size-5 place-items-center rounded-full text-muted hover:bg-white hover:text-bad">✕</button>
          </span>
        ))}
      </div>
      {items.length < max && (
        <div className="mt-2 flex gap-2">
          <input className={input} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} />
          <button onClick={add} className="shrink-0 rounded-xl bg-ink px-3 text-[13px] font-semibold text-white">Add</button>
        </div>
      )}
    </div>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-start gap-3 rounded-xl border border-line bg-white p-3 text-left" role="switch" aria-checked={on}>
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${on ? "bg-accent" : "bg-ink/15"}`}>
        <span className={`size-4 rounded-full bg-white shadow transition ${on ? "translate-x-4" : ""}`} />
      </span>
      <span>
        <span className="block text-[13.5px] font-semibold">{label}</span>
        {hint && <span className="mt-0.5 block text-[12px] text-muted">{hint}</span>}
      </span>
    </button>
  );
}

export function IconBtn({ children, label, onClick, disabled, danger, active }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-8 shrink-0 place-items-center rounded-lg text-[13px] transition disabled:opacity-30 ${active ? "bg-ink text-white" : danger ? "text-muted hover:bg-bad/10 hover:text-bad" : "text-muted hover:bg-ink/[.06] hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-cream2 px-3 py-2.5 text-[12.5px] leading-relaxed text-muted">{children}</p>;
}
