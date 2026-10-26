import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Renderiza "IL_rms", "D_i", "x^2", "1.2·10^-4" com sub/sobrescrito. */
export function Sym({ children }: { children: string }) {
  const parts: ReactNode[] = [];
  const re = /(\^\(([^)]*)\)|\^(-?[\w.]+)|_\{([^}]*)\}|_([A-Za-zÀ-ú0-9,]+))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(children))) {
    if (m.index > last) parts.push(children.slice(last, m.index));
    const sup = m[2] ?? m[3];
    const sub = m[4] ?? m[5];
    if (sup !== undefined) parts.push(<sup key={i++}>{sup}</sup>);
    else parts.push(<sub key={i++}>{sub}</sub>);
    last = m.index + m[0].length;
  }
  if (last < children.length) parts.push(children.slice(last));
  return <>{parts}</>;
}

export interface Step {
  label: string;
  value: string;
  formula?: string;
  hl?: boolean;
  tone?: "ok" | "bad";
}

export function StepTable({ rows }: { rows: Step[] }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-lg border bg-card">
      {rows.map((r, i) => (
        <div
          key={i}
          className={cn(
            "grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1.3fr)] sm:items-center",
            r.hl && "bg-highlight",
          )}
        >
          <span className="text-foreground">
            <Sym>{r.label}</Sym>
          </span>
          <span
            className={cn(
              "num text-right font-medium sm:text-left",
              r.tone === "ok" && "text-success",
              r.tone === "bad" && "text-destructive",
            )}
          >
            <Sym>{r.value}</Sym>
          </span>
          {r.formula && (
            <span className="num col-span-2 text-xs text-muted-foreground sm:col-span-1">
              <Sym>{r.formula}</Sym>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function Section({ title, hint, children, right }: { title: string; hint?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="space-y-3 break-inside-avoid">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-primary">{title}</h3>
          {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "ok" | "bad" | "accent" }) {
  return (
    <div className="rounded-lg border bg-card p-3.5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div
        className={cn(
          "num mt-1 text-xl font-semibold text-primary",
          tone === "ok" && "text-success",
          tone === "bad" && "text-destructive",
          tone === "accent" && "text-accent",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function Alerts({ items, okText }: { items: string[]; okText: string }) {
  if (!items.length)
    return (
      <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 text-sm text-success">{okText}</div>
    );
  return (
    <div className="space-y-1.5">
      {items.map((w, i) => (
        <div key={i} className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-warning-foreground">
          <Sym>{w}</Sym>
        </div>
      ))}
    </div>
  );
}
