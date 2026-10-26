import type { InductorResult } from "@/lib/buck/inductor";
import { si } from "@/lib/buck/format";

const W = 600;
const H = 220;
const P = { l: 52, r: 16, t: 16, b: 32 };

function axes(yTicks: number[], yMap: (v: number) => number, fmt: (v: number) => string) {
  return (
    <g fontSize={11} fontFamily="IBM Plex Mono, monospace" fill="var(--muted-foreground)">
      {yTicks.map((v, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={yMap(v)} y2={yMap(v)} stroke="var(--border)" />
          <text x={P.l - 6} y={yMap(v) + 4} textAnchor="end">
            {fmt(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Corrente no indutor (2 períodos) — forma triangular em CCM. */
export function WaveformChart({ r }: { r: InductorResult }) {
  const T = 1 / r.f;
  const Imin = r.ILcc - r.dIL / 2;
  const Imax = r.ILpeak;
  const lo = Math.min(0, Imin - r.dIL * 0.3);
  const hi = Imax + r.dIL * 0.3 + 1e-12;
  const x = (t: number) => P.l + (t / (2 * T)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const pts: [number, number][] = [];
  for (let k = 0; k < 2; k++) {
    pts.push([k * T, Imin], [(k + r.Dmax) * T, Imax]);
  }
  pts.push([2 * T, Imin]);
  const ticks = [lo, Imin, r.ILcc, Imax].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
      {axes(ticks, y, (v) => si(v, "A", 3))}
      <line x1={P.l} x2={W - P.r} y1={y(r.ILcc)} y2={y(r.ILcc)} stroke="var(--accent)" strokeDasharray="5 4" />
      <polyline points={pts.map(([t, v]) => `${x(t)},${y(v)}`).join(" ")} fill="none" stroke="var(--primary)" strokeWidth={2.2} />
      <g fontSize={11} fontFamily="IBM Plex Mono, monospace" fill="var(--muted-foreground)">
        {[0, 0.5, 1, 1.5, 2].map((k) => (
          <text key={k} x={x(k * T)} y={H - 10} textAnchor="middle">
            {si(k * T, "s", 3)}
          </text>
        ))}
      </g>
      <text x={W - P.r} y={y(r.ILcc) - 6} textAnchor="end" fontSize={11} fill="var(--accent)" fontFamily="IBM Plex Mono, monospace">
        IL médio
      </text>
    </svg>
  );
}

/** Espectro I_mn (harmônicos da ondulação). */
export function SpectrumChart({ r }: { r: InductorResult }) {
  const vals = r.Imn.slice(1);
  const max = Math.max(...vals, 1e-12);
  const bw = (W - P.l - P.r) / vals.length;
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
      {axes([0, max / 2, max], y, (v) => si(v, "A", 3))}
      {vals.map((v, i) => (
        <g key={i}>
          <rect x={P.l + i * bw + bw * 0.2} y={y(v)} width={bw * 0.6} height={Math.max(0, y(0) - y(v))} fill={i % 2 ? "var(--accent)" : "var(--primary)"} rx={2} />
          <text x={P.l + i * bw + bw / 2} y={H - 10} textAnchor="middle" fontSize={11} fill="var(--muted-foreground)" fontFamily="IBM Plex Mono, monospace">
            {i + 1}ª
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Barras horizontais de perdas. */
export function LossBars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(...items.map((i) => i.value), 1e-12);
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={it.label} className="grid grid-cols-[8.5rem_1fr_5.5rem] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{it.label}</span>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className={i % 2 ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-primary"}
              style={{ width: `${Math.max(1, (it.value / max) * 100)}%` }}
            />
          </div>
          <span className="num text-right">{si(it.value, "W", 3)}</span>
        </div>
      ))}
    </div>
  );
}
