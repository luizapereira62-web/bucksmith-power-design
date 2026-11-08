const SI = [
  { e: 1e9, s: "G" }, { e: 1e6, s: "M" }, { e: 1e3, s: "k" }, { e: 1, s: "" },
  { e: 1e-3, s: "m" }, { e: 1e-6, s: "µ" }, { e: 1e-9, s: "n" }, { e: 1e-12, s: "p" },
];

/** Formata com prefixo SI: si(0.000250, "H") → "250 µH". */
export function si(x: number, unit = "", digits = 4): string {
  if (!isFinite(x)) return "—";
  if (x === 0) return `0 ${unit}`.trim();
  const a = Math.abs(x);
  const p = SI.find((p) => a >= p.e * 0.9995) ?? SI[SI.length - 1]!;
  return `${trim((x / p.e).toPrecision(digits))} ${p.s}${unit}`.trim();
}

/** Número com casas fixas ou notação científica para valores muito pequenos/grandes. */
export function n(x: number, digits = 4): string {
  if (!isFinite(x)) return "—";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a < 1e-3 || a >= 1e6) return x.toExponential(digits - 1).replace("e", "·10^").replace("+", "");
  return trim(x.toPrecision(digits));
}

function trim(s: string) {
  return s.includes(".") && !s.includes("e") ? s.replace(/\.?0+$/, "") : s;
}

export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
