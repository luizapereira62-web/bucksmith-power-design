import { useMemo } from "react";
import { computeInductor, PLANILHA_HARMONICS, PLANILHA_INPUTS, PLANILHA_REFERENCE } from "@/lib/buck/inductor";
import { n } from "@/lib/buck/format";
import { Button } from "@/components/ui/button";
import { Sym } from "./ui";
import { cn } from "@/lib/utils";

export function CompareTab({ onLoad }: { onLoad: () => void }) {
  const r = useMemo(() => computeInductor(PLANILHA_INPUTS), []);
  const rows = [
    ...PLANILHA_REFERENCE.map((ref) => ({ label: ref.label, unit: ref.unit, ref: ref.value, site: r[ref.key] as number })),
    ...PLANILHA_HARMONICS.slice(1).map((h, i) => ({ label: `I_mn[${i + 1}]`, unit: "A", ref: h, site: r.Imn[i + 1]! })),
  ];
  const err = (a: number, b: number) => (Math.abs(b) < 1e-15 ? Math.abs(a - b) : Math.abs(a - b) / Math.abs(b));
  const tol = (row: { ref: number; site: number }) => (Math.abs(row.ref) < 1e-15 ? Math.abs(row.site - row.ref) < 1e-15 : err(row.site, row.ref) < 1e-6);
  const okCount = rows.filter(tol).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <div>
          <div className="text-sm text-muted-foreground">Entradas da planilha: L = 250 µH · IL = 1 A · ΔI = 10% · f = 100 kHz · D = 0,5 · AWG 32 · EE2005_Mag</div>
          <div className={cn("mt-1 text-lg font-semibold", okCount === rows.length ? "text-success" : "text-destructive")}>
            {okCount} de {rows.length} valores idênticos aos do Mathcad
          </div>
        </div>
        <Button variant="outline" onClick={onLoad} className="no-print">
          Usar estas entradas no projeto
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Grandeza</th>
              <th className="px-3 py-2 font-medium">Planilha (Mathcad)</th>
              <th className="px-3 py-2 font-medium">Site</th>
              <th className="px-3 py-2 font-medium">Diferença</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-1.5">
                  <Sym>{row.label}</Sym> <span className="text-xs text-muted-foreground">{row.unit}</span>
                </td>
                <td className="num px-3 py-1.5">
                  <Sym>{n(row.ref, 8)}</Sym>
                </td>
                <td className="num px-3 py-1.5">
                  <Sym>{n(row.site, 8)}</Sym>
                </td>
                <td className={cn("num px-3 py-1.5", tol(row) ? "text-success" : "text-destructive")}>
                  {Math.abs(row.ref) < 1e-15 ? "≈ 0" : `${(err(row.site, row.ref) * 100).toExponential(1)} %`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Os valores da coluna "Planilha" foram lidos diretamente dos resultados gravados no arquivo .xmcd do professor. Diferenças da
        ordem de 10⁻¹⁴ % são apenas arredondamento de ponto flutuante.
      </p>
    </div>
  );
}
