/**
 * Especificação de MOSFET(s), diodo e capacitor de saída do conversor Buck.
 * Formas de onda trapezoidais em CCM; detecção da fronteira CCM/DCM.
 */
import {
  CAPACITOR_VOLTAGES, DIODE_PARTS, MOSFET_PARTS, RTH_JA, STD_CAPACITORS_uF,
  type Diode, type Mosfet,
} from "./catalog";

export type Topology = "regular" | "sincrono";

export interface SemiInputs {
  vin: number; vout: number; po: number; f: number; L: number;
  rippleVpct: number;
  topology: Topology;
  vMargin: number; // fator de segurança de tensão (ex.: 1,5)
  iMargin: number; // fator de segurança de corrente (ex.: 1,5)
  tAmb: number; // °C
  vgs: number; // V de acionamento
  deadTime: number; // s
  rdsTempFactor: number; // R_ds(on) a quente / a 25 °C
}

export const DEFAULT_SEMI: Omit<SemiInputs, "vin" | "vout" | "po" | "f" | "L" | "rippleVpct"> = {
  topology: "regular", vMargin: 1.5, iMargin: 1.5, tAmb: 40, vgs: 12, deadTime: 200e-9, rdsTempFactor: 1.6,
};

export interface Stress {
  Io: number; R: number; D: number; dIL: number; Ipk: number; Ival: number;
  Lcrit: number; mode: "CCM" | "DCM";
  Qrms: number; Qavg: number; // chave alta
  Drms: number; Davg: number; // diodo / chave baixa
  vBlock: number; // tensão bloqueada pelas chaves = V_in
}

export function stresses(s: SemiInputs): Stress {
  const Io = s.po / s.vout;
  const R = s.vout / Io;
  const D = s.vout / s.vin;
  const dIL = (s.vout * (1 - D)) / (s.L * s.f);
  const Lcrit = ((1 - D) * R) / (2 * s.f);
  const ccm = s.L >= Lcrit;
  const Ipk = Io + dIL / 2;
  const Ival = Math.max(0, Io - dIL / 2);
  const tri = (k: number) => Math.sqrt((k * (Ival * Ival + Ival * Ipk + Ipk * Ipk)) / 3);
  return {
    Io, R, D, dIL, Ipk, Ival, Lcrit, mode: ccm ? "CCM" : "DCM",
    Qrms: tri(D), Qavg: D * Io, Drms: tri(1 - D), Davg: (1 - D) * Io, vBlock: s.vin,
  };
}

export interface MosfetEval {
  part: Mosfet; ok: boolean; reasons: string[];
  Pcond: number; Psw: number; Pgate: number; Pcoss: number; Pdt: number; Ptot: number; Tj: number;
}

export interface DiodeEval {
  part: Diode; ok: boolean; reasons: string[];
  Pcond: number; Prr: number; Ptot: number; Tj: number;
}

function evalMosfet(m: Mosfet, s: SemiInputs, st: Stress, side: "alta" | "baixa"): MosfetEval {
  const reasons: string[] = [];
  const vNeed = s.vMargin * st.vBlock;
  const iNeed = s.iMargin * st.Ipk;
  if (m.vds < vNeed) reasons.push(`V_DSS ${m.vds} V < ${vNeed.toFixed(1)} V`);
  if (m.id < iNeed) reasons.push(`I_D ${m.id} A < ${iNeed.toFixed(2)} A`);
  const rds = m.rds * s.rdsTempFactor;
  const Irms = side === "alta" ? st.Qrms : st.Drms;
  const Pcond = Irms * Irms * rds;
  // chave alta: comutação dura; chave baixa (síncrona): comuta com ZVS ≈ sem perda de comutação
  const Psw = side === "alta" ? 0.5 * s.vin * st.Io * (m.tr + m.tf) * 1e-9 * s.f : 0;
  const Pcoss = side === "alta" ? 0.5 * m.coss * 1e-12 * s.vin * s.vin * s.f : 0;
  const Pgate = m.qg * 1e-9 * s.vgs * s.f; // dissipada majoritariamente no driver
  const Pdt = side === "baixa" ? m.vsd * st.Io * 2 * s.deadTime * s.f : 0;
  const Ptot = Pcond + Psw + Pcoss + Pdt;
  const Tj = s.tAmb + Ptot * RTH_JA[m.pkg];
  return { part: m, ok: reasons.length === 0, reasons, Pcond, Psw, Pgate, Pcoss, Pdt, Ptot, Tj };
}

function evalDiode(d: Diode, s: SemiInputs, st: Stress): DiodeEval {
  const reasons: string[] = [];
  const vNeed = s.vMargin * st.vBlock;
  const iNeed = s.iMargin * st.Davg;
  if (d.vr < vNeed) reasons.push(`V_RRM ${d.vr} V < ${vNeed.toFixed(1)} V`);
  if (d.ifAvg < iNeed) reasons.push(`I_F(AV) ${d.ifAvg} A < ${iNeed.toFixed(2)} A`);
  if (d.trr > 500) reasons.push(`recuperação lenta (t_rr ≈ ${d.trr} ns) — impróprio para comutação`);
  const Pcond = d.vf * st.Davg;
  const Prr = d.qrr * 1e-9 * s.vin * s.f;
  const Ptot = Pcond + Prr;
  const Tj = s.tAmb + Ptot * RTH_JA[d.pkg];
  return { part: d, ok: reasons.length === 0, reasons, Pcond, Prr, Ptot, Tj };
}

const byLoss = <T extends { ok: boolean; Ptot: number }>(a: T, b: T) =>
  a.ok === b.ok ? a.Ptot - b.Ptot : a.ok ? -1 : 1;

export function nextStandardCap(uF: number) {
  return STD_CAPACITORS_uF.find((c) => c >= uF) ?? STD_CAPACITORS_uF[STD_CAPACITORS_uF.length - 1]!;
}
export function capacitorVoltage(vout: number) {
  return CAPACITOR_VOLTAGES.find((v) => v >= 1.5 * vout) ?? CAPACITOR_VOLTAGES[CAPACITOR_VOLTAGES.length - 1]!;
}

export function computeSemis(s: SemiInputs) {
  const st = stresses(s);
  const highSide = MOSFET_PARTS.map((m) => evalMosfet(m, s, st, "alta")).sort(byLoss);
  const lowSide = MOSFET_PARTS.map((m) => evalMosfet(m, s, st, "baixa")).sort(byLoss);
  const diodes = DIODE_PARTS.map((d) => evalDiode(d, s, st)).sort(byLoss);

  // Capacitor de saída: C = (1−D)/(8·L·(ΔV/V)·f²); ESR máx = ΔV/ΔI_L; I_C,rms = ΔI_L/√12
  const rv = s.rippleVpct / 100;
  const C = (1 - st.D) / (8 * s.L * rv * s.f * s.f);
  const dVo = rv * s.vout;
  const cap = {
    C, C_uF: C * 1e6, C_std_uF: nextStandardCap(C * 1e6), voltage: capacitorVoltage(s.vout),
    dVo, esrMax: dVo / st.dIL, Irms: st.dIL / Math.sqrt(12),
  };

  const bestHigh = highSide[0]!;
  const bestLow = s.topology === "sincrono" ? lowSide[0]! : null;
  const bestDiode = s.topology === "regular" ? diodes[0]! : null;
  const Psemis = bestHigh.Ptot + (bestLow?.Ptot ?? 0) + (bestDiode?.Ptot ?? 0);

  const warnings: string[] = [];
  if (st.mode === "DCM") warnings.push(`L = ${(s.L * 1e6).toFixed(1)} µH < L_crit = ${(st.Lcrit * 1e6).toFixed(1)} µH: o conversor opera em DCM e V_o ≠ D·V_in.`);
  if (!bestHigh.ok) warnings.push("Nenhum MOSFET do catálogo atende à chave alta com as margens escolhidas.");
  if (bestDiode && !bestDiode.ok) warnings.push("Nenhum diodo do catálogo atende com as margens escolhidas.");
  if (bestLow && !bestLow.ok) warnings.push("Nenhum MOSFET do catálogo atende à chave baixa.");
  [bestHigh, bestLow, bestDiode].forEach((e) => {
    if (e && e.Tj > 125) warnings.push(`${e.part.name}: T_j estimada ${e.Tj.toFixed(0)} °C sem dissipador — use dissipador.`);
  });
  if (s.topology === "regular" && s.vout < 3) warnings.push("V_out baixa: a queda do diodo pesa muito — considere o Buck síncrono.");

  return { st, highSide, lowSide, diodes, cap, bestHigh, bestLow, bestDiode, Psemis, warnings };
}

export type SemisResult = ReturnType<typeof computeSemis>;

/** Dissipador necessário para manter T_j ≤ T_jmax: R_th,sa = (T_jmax − T_a)/P − R_jc − R_cs */
export function heatsinkRth(P: number, tAmb: number, tjMax = 110, rjc = 2, rcs = 0.5) {
  if (P <= 0) return Infinity;
  return (tjMax - tAmb) / P - rjc - rcs;
}
