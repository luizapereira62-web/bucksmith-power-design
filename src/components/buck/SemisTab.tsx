import { heatsinkRth, type SemisResult } from "@/lib/buck/semis";
import type { DiodeEval, MosfetEval } from "@/lib/buck/semis";
import { si, n } from "@/lib/buck/format";
import { Alerts, Kpi, Section, StepTable, Sym } from "./ui";
import { cn } from "@/lib/utils";

function MosTable({ rows, side }: { rows: MosfetEval[]; side: "alta" | "baixa" }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted text-left text-xs text-muted-foreground">
          <tr>
            {["MOSFET", "V_DSS", "I_D", "R_ds(on)", "P_cond", side === "alta" ? "P_com" : "P_morto", "P_total", "T_j s/ dissip.", "Situação"].map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
                <Sym>{h}</Sym>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((e, i) => (
            <tr key={e.part.name} className={cn(i === 0 && e.ok && "bg-highlight", !e.ok && "text-muted-foreground")}>
              <td className="px-3 py-2 font-medium">
                {e.part.name}
                {e.part.note && <div className="text-xs font-normal text-muted-foreground">{e.part.note}</div>}
              </td>
              <td className="num px-3 py-2">{e.part.vds} V</td>
              <td className="num px-3 py-2">{e.part.id} A</td>
              <td className="num px-3 py-2">{si(e.part.rds, "Ω", 3)}</td>
              <td className="num px-3 py-2">{si(e.Pcond, "W", 3)}</td>
              <td className="num px-3 py-2">{si(side === "alta" ? e.Psw + e.Pcoss : e.Pdt, "W", 3)}</td>
              <td className="num px-3 py-2 font-medium">{si(e.Ptot, "W", 3)}</td>
              <td className={cn("num px-3 py-2", e.Tj > 125 && "text-destructive")}>{e.Tj.toFixed(0)} °C</td>
              <td className="px-3 py-2 text-xs">{e.ok ? <span className="text-success">atende</span> : e.reasons.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DiodeTable({ rows }: { rows: DiodeEval[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[620px] text-sm">
        <thead className="bg-muted text-left text-xs text-muted-foreground">
          <tr>
            {["Diodo", "Tipo", "V_RRM", "I_F(AV)", "V_F", "P_cond", "P_rec", "P_total", "T_j", "Situação"].map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
                <Sym>{h}</Sym>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((e, i) => (
            <tr key={e.part.name} className={cn(i === 0 && e.ok && "bg-highlight", !e.ok && "text-muted-foreground")}>
              <td className="px-3 py-2 font-medium">{e.part.name}</td>
              <td className="px-3 py-2">{e.part.kind}</td>
              <td className="num px-3 py-2">{e.part.vr} V</td>
              <td className="num px-3 py-2">{e.part.ifAvg} A</td>
              <td className="num px-3 py-2">{e.part.vf} V</td>
              <td className="num px-3 py-2">{si(e.Pcond, "W", 3)}</td>
              <td className="num px-3 py-2">{si(e.Prr, "W", 3)}</td>
              <td className="num px-3 py-2 font-medium">{si(e.Ptot, "W", 3)}</td>
              <td className={cn("num px-3 py-2", e.Tj > 125 && "text-destructive")}>{e.Tj.toFixed(0)} °C</td>
              <td className="px-3 py-2 text-xs">{e.ok ? <span className="text-success">atende</span> : e.reasons.join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SemisTab({ s, vin, vMargin, iMargin, tAmb, sync }: { s: SemisResult; vin: number; vMargin: number; iMargin: number; tAmb: number; sync: boolean }) {
  const { st, cap, bestHigh, bestLow, bestDiode } = s;
  const hs = (P: number) => {
    const r = heatsinkRth(P, tAmb);
    return r === Infinity ? "não precisa" : r > 30 ? "não precisa" : r > 0 ? `≤ ${r.toFixed(1)} °C/W` : "inviável";
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Chave alta (Q1)" value={bestHigh.part.name} sub={`${si(bestHigh.Ptot, "W", 3)} · T_j ≈ ${bestHigh.Tj.toFixed(0)} °C`} tone={bestHigh.ok ? "accent" : "bad"} />
        {sync && bestLow ? (
          <Kpi label="Chave baixa (Q2)" value={bestLow.part.name} sub={`${si(bestLow.Ptot, "W", 3)} · T_j ≈ ${bestLow.Tj.toFixed(0)} °C`} tone={bestLow.ok ? "accent" : "bad"} />
        ) : bestDiode ? (
          <Kpi label="Diodo de roda livre" value={bestDiode.part.name} sub={`${bestDiode.part.kind} · ${si(bestDiode.Ptot, "W", 3)}`} tone={bestDiode.ok ? "accent" : "bad"} />
        ) : null}
        <Kpi label="Capacitor de saída" value={`${cap.C_std_uF} µF`} sub={`${cap.voltage} V · ESR ≤ ${si(cap.esrMax, "Ω", 3)}`} />
        <Kpi label="Modo de condução" value={st.mode} sub={`L_crit = ${si(st.Lcrit, "H", 3)}`} tone={st.mode === "CCM" ? "ok" : "bad"} />
      </div>

      <Alerts items={s.warnings} okText="Componentes atendem às margens escolhidas e operam em CCM." />

      <Section title="Esforços nos componentes" hint="Formas de onda trapezoidais em CCM; as chaves bloqueiam V_in.">
        <StepTable
          rows={[
            { label: "Corrente de saída I_o", value: si(st.Io, "A"), formula: "P_o / V_out" },
            { label: "Carga equivalente R", value: si(st.R, "Ω"), formula: "V_out / I_o" },
            { label: "Razão cíclica D", value: n(st.D), formula: "V_out / V_in" },
            { label: "Ondulação ΔI_L", value: si(st.dIL, "A"), formula: "V_out·(1−D)/(L·f)" },
            { label: "Corrente de pico I_pk", value: si(st.Ipk, "A"), formula: "I_o + ΔI_L/2", hl: true },
            { label: "Indutância crítica L_crit", value: si(st.Lcrit, "H"), formula: "(1−D)·R/(2·f)  —  L ≥ L_crit ⇒ CCM" },
            { label: "Tensão bloqueada pelas chaves", value: `${n(vin)} V`, formula: "V_DS,máx = V_RRM,máx = V_in" },
            { label: "Tensão mínima do componente", value: `${n(vMargin * vin)} V`, formula: `${vMargin} × V_in`, hl: true },
            { label: "Q1: corrente eficaz I_Q,rms", value: si(st.Qrms, "A"), formula: "√(D·(I_v² + I_v·I_pk + I_pk²)/3)" },
            { label: "Q1: corrente média I_Q,avg", value: si(st.Qavg, "A"), formula: "D·I_o" },
            { label: `${sync ? "Q2" : "Diodo"}: corrente eficaz`, value: si(st.Drms, "A"), formula: "√((1−D)·(I_v² + I_v·I_pk + I_pk²)/3)" },
            { label: `${sync ? "Q2" : "Diodo"}: corrente média`, value: si(st.Davg, "A"), formula: "(1−D)·I_o" },
            { label: "Corrente mínima do componente", value: si(iMargin * st.Ipk, "A"), formula: `${iMargin} × I_pk (MOSFET)  ·  ${iMargin} × I_D,avg (diodo)`, hl: true },
          ]}
        />
      </Section>

      <Section title="Chave alta Q1 — MOSFETs avaliados" hint="Ordenados por perda total. R_ds(on) corrigido para ~100 °C (×1,6). P_com = ½·V_in·I_o·(t_r+t_f)·f + ½·C_oss·V_in²·f.">
        <MosTable rows={s.highSide} side="alta" />
        <StepTable
          rows={[
            { label: `${bestHigh.part.name}: perda de condução`, value: si(bestHigh.Pcond, "W"), formula: "I_Q,rms²·R_ds(on),quente" },
            { label: "Perda de comutação", value: si(bestHigh.Psw, "W"), formula: "½·V_in·I_o·(t_r + t_f)·f" },
            { label: "Perda na capacitância C_oss", value: si(bestHigh.Pcoss, "W"), formula: "½·C_oss·V_in²·f" },
            { label: "Potência de gate (no driver)", value: si(bestHigh.Pgate, "W"), formula: "Q_g·V_GS·f" },
            { label: "Dissipador necessário", value: hs(bestHigh.Ptot), formula: "R_th,sa = (T_j,máx − T_a)/P − R_jc − R_cs  (T_j,máx = 110 °C)", hl: true },
          ]}
        />
      </Section>

      {sync ? (
        <Section title="Chave baixa Q2 (síncrono)" hint="Comuta com tensão quase nula (ZVS): perdas = condução + diodo de corpo no tempo morto.">
          <MosTable rows={s.lowSide} side="baixa" />
        </Section>
      ) : (
        <Section title="Diodo de roda livre" hint="Schottky é preferível até ~100 V (sem recuperação reversa). Diodos de uso geral (1N4007) são reprovados.">
          <DiodeTable rows={s.diodes} />
        </Section>
      )}

      <Section title="Capacitor de saída">
        <StepTable
          rows={[
            { label: "Capacitância calculada", value: si(cap.C, "F"), formula: "C = (1−D)/(8·L·(ΔV_o/V_out)·f²)" },
            { label: "Valor comercial", value: `${cap.C_std_uF} µF`, hl: true },
            { label: "Tensão nominal", value: `${cap.voltage} V`, formula: "≥ 1,5·V_out" },
            { label: "Ondulação de tensão ΔV_o", value: si(cap.dVo, "V") },
            { label: "ESR máxima", value: si(cap.esrMax, "Ω"), formula: "ΔV_o / ΔI_L" },
            { label: "Corrente eficaz no capacitor", value: si(cap.Irms, "A"), formula: "ΔI_L / √12" },
          ]}
        />
      </Section>
      <p className="text-xs text-muted-foreground">
        Os parâmetros dos componentes são valores típicos de datasheet; confira sempre o datasheet do fabricante antes de comprar.
      </p>
    </div>
  );
}
