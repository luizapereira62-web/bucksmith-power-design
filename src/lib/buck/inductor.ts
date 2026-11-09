/**
 * Motor de cálculo do indutor — reprodução fiel da planilha Mathcad
 * "Dimensionamento de Indutor" (Edilson Mineiro). Unidades da planilha:
 * cm, cm², cm³, cm⁴, T, W, Ω.
 */
import { CORE_CATALOG, findCore, type Core } from "./catalog";

export type InputMode = "planilha" | "conversor";

export interface DesignInputs {
  mode: InputMode;
  // modo planilha (entrada direta, igual ao Mathcad)
  L: number; // H
  ILcc: number; // A
  ILrms: number; // A
  Dmax: number;
  // comuns
  ripplePct: number; // ΔI_L em % de IL_cc
  f: number; // Hz
  // modo conversor (deriva L, IL, D)
  vin: number;
  vout: number;
  po: number;
  rippleVpct: number; // ΔV_o em % de V_out
  /** modo conversor: L informado (como na planilha) ou calculado pelo ΔI_L */
  Lmode?: "informado" | "ripple";
  // projeto
  Kw: number;
  J: number; // A/cm²
  Bmax: number; // T
  nHarm: number;
  // perdas
  Pv: number; // W/cm³
  fn: number; // Hz
  Bn: number; // T
  rhoc: number; // Ω·m
  rhow: number; // Ω·m
  dp: number;
  // fio / núcleo
  awgMode: "auto" | "manual";
  awg: number;
  coreMode: "auto" | "manual";
  coreName: string;
}

export const PI = Math.PI;
export const MU0 = 4 * PI * 1e-7;

export const sinc = (x: number) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x);

/** D(cm) = (2,54/π)·10^(−AWG/20) — mesma fórmula da planilha. */
export const diameterFromAWG = (awg: number) => (2.54 / PI) * Math.pow(10, -awg / 20);

/** AWG(D): r ← 50; enquanto D ≥ D(r): r ← r − 1 (laço idêntico à planilha). */
export function awgFromDiameter(d: number): number {
  let r = 50;
  let guard = 0;
  while (d >= diameterFromAWG(r) && guard++ < 200) r -= 1;
  return r;
}

/** I_mn[n] = |ΔI_L·sinc(n·π·D)/(n·π·(1−D))|, n = 0..N (índice 0 = 0). */
export function harmonics(dIL: number, D: number, count: number): number[] {
  const out = [0];
  for (let n = 1; n <= count; n++) out.push(Math.abs((dIL * sinc(n * PI * D)) / (n * PI * (1 - D))));
  return out;
}

export function recommendCores(AeAwReq: number): Core[] {
  return CORE_CATALOG.filter((c) => c.AeAw >= AeAwReq).sort((a, b) => a.Ve - b.Ve);
}

/** Converte as entradas do modo "conversor" em L, IL_cc, IL_rms, D. */
export function deriveOperatingPoint(inp: DesignInputs) {
  if (inp.mode === "planilha") {
    return { L: inp.L, ILcc: inp.ILcc, ILrms: inp.ILrms, Dmax: inp.Dmax };
  }
  const Io = inp.po / inp.vout;
  const D = inp.vout / inp.vin;
  if ((inp.Lmode ?? "informado") === "informado") {
    // igual à planilha: L é dado de entrada e IL_rms ≈ IL_cc
    return { L: inp.L, ILcc: Io, ILrms: Io, Dmax: D };
  }
  const dIL = (inp.ripplePct / 100) * Io;
  const L = (inp.vout * (1 - D)) / (dIL * inp.f);
  return { L, ILcc: Io, ILrms: Math.sqrt(Io * Io + (dIL * dIL) / 12), Dmax: D };
}

export interface CaRow { n: number; F_RS: number; F_RP: number; F_Rn: number; F_Rhca: number }

export interface InductorResult {
  L: number; ILcc: number; dIL: number; ILpeak: number; ILrms: number; f: number; Dmax: number;
  Imn: number[]; nHarm: number;
  delta: number; diametroMax: number; diametroOtimo: number; awgOtimo: number; awgUsado: number;
  Di: number; SfioPelicular: number; ACu: number; Nfios: number; ApCu: number; Jfinal: number;
  DiIso: number; SfioIso: number;
  AeAwReq: number; core: Core; NLraw: number; NL: number; lg: number;
  De: number; DeIso: number; Ncamadas: number; Nl: number;
  ACuIsol: number; ku: number; possibilidade: string;
  dB: number; Bm: number; alpha: number; kec: number; KE: number; PH: number; PE: number; Pn: number;
  lw: number; Rwcc: number; Pwcc: number; A: number; caRows: CaRow[]; FRhca: number;
  Pwca: number; Pw: number; Pt: number;
  recommended: Core[];
  warnings: string[];
}

export function computeInductor(inp: DesignInputs): InductorResult {
  const warnings: string[] = [];
  const { L, ILcc, ILrms, Dmax } = deriveOperatingPoint(inp);
  const f = inp.f;
  // Conversor com L informado: ΔI_L sai do próprio L (V_o(1−D)/(L·f)), igual ao estágio de semicondutores.
  const dIL = inp.mode === "conversor" && (inp.Lmode ?? "informado") === "informado"
    ? (inp.vout * (1 - Dmax)) / (L * f)
    : (ILcc * inp.ripplePct) / 100;
  const ILpeak = ILcc + dIL / 2;
  const { Kw, J, Bmax } = inp;

  if (!(Dmax > 0 && Dmax < 1)) warnings.push("D deve estar entre 0 e 1.");
  if (!(inp.ripplePct > 0)) warnings.push("A ondulação de corrente deve ser maior que zero.");

  // Harmônicos
  const nHarm = Math.min(30, Math.max(1, Math.round(inp.nHarm || 5)));
  const Imn = harmonics(dIL, Dmax, nHarm);

  // 2 — Fio
  const delta = 7.6328 / Math.sqrt(f);
  const diametroMax = 2 * delta;
  const diametroOtimo = 2 * delta * 0.35;
  const awgOtimo = awgFromDiameter(diametroOtimo);
  const awgUsado = inp.awgMode === "manual" ? inp.awg : awgOtimo;
  const Di = diameterFromAWG(awgUsado);
  const SfioPelicular = PI * Math.pow(Di / 2, 2);
  const ACu = ILrms / J;
  const Nfios = Math.ceil(ACu / SfioPelicular);
  const ApCu = ACu / Nfios;
  const Jfinal = ILrms / (SfioPelicular * Nfios);
  const DiIso = Di + 0.028 * Math.sqrt(Di);
  const SfioIso = PI * Math.pow(DiIso / 2, 2);
  if (Jfinal > J * 1.05) warnings.push(`Densidade de corrente final (${Jfinal.toFixed(1)} A/cm²) acima de J = ${J} A/cm².`);
  if (Di > diametroMax) warnings.push("Fio mais grosso que 2δ: efeito pelicular relevante. Use fio mais fino em paralelo.");

  // 3 — Núcleo
  const AeAwReq = (L * ILrms * ILpeak * 1e4) / (Kw * J * Bmax);
  const recommended = recommendCores(AeAwReq);
  const core = inp.coreMode === "auto" ? recommended[0] ?? findCore(inp.coreName) : findCore(inp.coreName);
  const { Ae, Aw, Ve, lt, D } = core;
  const NLraw = (L * ILpeak * 1e4) / (Ae * Bmax);
  const NL = Math.floor(NLraw);
  const lg = (MU0 * NL * NL * Ae * 1e-2) / L;
  const De = Math.sqrt((ACu * 4) / PI);
  const DeIso = De + Nfios * 0.028 * Math.sqrt(De);
  const Ncamadas = (2 * D) / DeIso;
  const Nl = NL / Ncamadas;
  if (core.AeAw < AeAwReq) warnings.push(`Núcleo ${core.name}: Ae·Aw = ${core.AeAw} cm⁴ < requerido ${AeAwReq.toFixed(4)} cm⁴.`);
  if (NL < 1) warnings.push("Número de espiras menor que 1 — revise L, B_max ou o núcleo.");

  // 4 — Execução
  const ACuIsol = SfioIso * NL * Nfios;
  const ku = ACuIsol / Aw;
  const possibilidade = ku < 0.4 ? "OK" : "Núcleo muito pequeno! Escolha outro!";
  if (ku >= 0.4) warnings.push(`k_u = ${ku.toFixed(3)} ≥ 0,4: núcleo muito pequeno.`);
  if (Nl > 2) warnings.push(`Número de camadas (${Nl.toFixed(2)}) elevado: aumenta a perda por proximidade.`);

  // 5.1 — Núcleo
  const dB = (Bmax * dIL) / ILpeak;
  const Bm = dB / 2;
  const alpha = inp.Pv / (inp.fn * inp.Bn * inp.Bn);
  const kec = 1 / (2 * PI * Dmax * (1 - Dmax));
  const KE = (kec * (Ae * 1e-4)) / inp.rhoc;
  const PH = Bm * Bm * alpha * f * Ve;
  const PE = Bm * Bm * KE * f * f * Ve * 1e-6;
  const Pn = PH + PE;

  // 5.2 — Cobre CC
  const lw = NL * lt;
  const Rwcc = (inp.rhow / Nfios) * ((4 * lw * 1e-2) / (PI * Math.pow(Di * 1e-2, 2)));
  const Pwcc = ILcc * ILcc * Rwcc;

  // 5.3 — Cobre CA (Kondrath & Kazimierczuk)
  const A = Math.pow(PI / 4, 3 / 4) * (Di / delta) * Math.sqrt(inp.dp);
  const caRows: CaRow[] = [];
  let FRhca = 0;
  for (let n = 1; n <= nHarm; n++) {
    const s = Math.sqrt(n);
    const F_RS = (Math.sinh(2 * A * s) + Math.sin(2 * A * s)) / (Math.cosh(2 * A * s) - Math.cos(2 * A * s));
    const F_RP = (Math.sinh(A * s) - Math.sin(A * s)) / (Math.cosh(A * s) + Math.cos(A * s));
    const F_Rn = A * s * (F_RS + (2 * (Nl * Nl - 1) * F_RP) / 3);
    const F_Rhca = 0.5 * F_Rn * Math.pow(Imn[n]! / ILrms, 2);
    FRhca += F_Rhca;
    caRows.push({ n, F_RS, F_RP, F_Rn, F_Rhca });
  }
  const Pwca = Pwcc * FRhca;
  const Pw = Pwcc + Pwca;
  const Pt = Pw + Pn;

  if (Bmax > 0.35) warnings.push(`B_max = ${Bmax} T é alto para ferrite; risco de saturação.`);

  return {
    L, ILcc, dIL, ILpeak, ILrms, f, Dmax, Imn, nHarm,
    delta, diametroMax, diametroOtimo, awgOtimo, awgUsado, Di, SfioPelicular, ACu, Nfios, ApCu, Jfinal, DiIso, SfioIso,
    AeAwReq, core, NLraw, NL, lg, De, DeIso, Ncamadas, Nl,
    ACuIsol, ku, possibilidade,
    dB, Bm, alpha, kec, KE, PH, PE, Pn,
    lw, Rwcc, Pwcc, A, caRows, FRhca, Pwca, Pw, Pt,
    recommended: recommended.slice(0, 6),
    warnings,
  };
}

/** Entradas exatamente iguais às da planilha do professor (para conferência). */
export const PLANILHA_INPUTS: DesignInputs = {
  mode: "planilha",
  L: 250e-6, ILcc: 1, ILrms: 1, Dmax: 0.5, ripplePct: 10, f: 100e3,
  vin: 12, vout: 6, po: 6, rippleVpct: 1,
  Kw: 0.4, J: 400, Bmax: 0.3, nHarm: 5,
  Pv: 132.43e-3, fn: 50e3, Bn: 0.15, rhoc: 8, rhow: 2.3e-8, dp: 0.8,
  awgMode: "manual", awg: 32, coreMode: "manual", coreName: "EE2005_Mag",
};

/** Ponto de partida do modo conversor (kit IEEE PELS: 12 V, 50 kHz, 5 Ω). */
export const DEFAULT_INPUTS: DesignInputs = {
  ...PLANILHA_INPUTS,
  mode: "conversor",
  vin: 12, vout: 6, po: 7.2, ripplePct: 20, rippleVpct: 1, f: 50e3, Lmode: "informado",
  awgMode: "auto", coreMode: "auto",
};

/**
 * Resultados gravados na própria planilha Mathcad (valores exibidos pelo Mathcad
 * com as entradas PLANILHA_INPUTS). Servem de gabarito para a comparação.
 */
export const PLANILHA_REFERENCE: { key: keyof InductorResult; label: string; unit: string; value: number }[] = [
  { key: "dIL", label: "ΔI_L", unit: "A", value: 0.1 },
  { key: "ILpeak", label: "IL_peak", unit: "A", value: 1.05 },
  { key: "delta", label: "δ (profundidade de penetração)", unit: "cm", value: 0.024137032924533203 },
  { key: "diametroMax", label: "Diâmetro máximo", unit: "cm", value: 0.048274065849066405 },
  { key: "diametroOtimo", label: "Diâmetro ótimo", unit: "cm", value: 0.016895923047173241 },
  { key: "awgOtimo", label: "AWG(Diâmetro ótimo)", unit: "AWG", value: 33 },
  { key: "awgUsado", label: "AWG utilizado (redefinido)", unit: "AWG", value: 32 },
  { key: "Di", label: "D_i", unit: "cm", value: 0.020308780414006952 },
  { key: "SfioPelicular", label: "S_fio pelicular", unit: "cm²", value: 0.00032393477226156742 },
  { key: "ACu", label: "A_Cu", unit: "cm²", value: 0.0025 },
  { key: "Nfios", label: "N_fios", unit: "", value: 8 },
  { key: "ApCu", label: "Ap_Cu", unit: "cm²", value: 0.0003125 },
  { key: "Jfinal", label: "J_final", unit: "A/cm²", value: 385.88015459811868 },
  { key: "DiIso", label: "D_i iso", unit: "cm", value: 0.024299029008340575 },
  { key: "SfioIso", label: "S_fio iso", unit: "cm²", value: 0.00046373269921339612 },
  { key: "AeAwReq", label: "AeAw requerido", unit: "cm⁴", value: 0.054687500000000007 },
  { key: "NLraw", label: "NL (calculado)", unit: "espiras", value: 28.225806451612907 },
  { key: "NL", label: "NL (adotado)", unit: "espiras", value: 28 },
  { key: "lg", label: "Entreferro l_g", unit: "cm", value: 0.012216522856455412 },
  { key: "De", label: "D_e", unit: "cm", value: 0.056418958351092237 },
  { key: "DeIso", label: "D_e iso", unit: "cm", value: 0.10962495100440531 },
  { key: "Ncamadas", label: "N_camadas (fios/camada)", unit: "", value: 11.493733757284566 },
  { key: "Nl", label: "N_l (camadas)", unit: "", value: 2.436110022320118 },
  { key: "ACuIsol", label: "A_Cu isol", unit: "cm²", value: 0.10387612462380073 },
  { key: "ku", label: "k_u", unit: "", value: 0.21640859296625153 },
  { key: "dB", label: "ΔB", unit: "T", value: 0.028571428571428571 },
  { key: "Bm", label: "B_m", unit: "T", value: 0.014285714285714285 },
  { key: "alpha", label: "α", unit: "", value: 0.00011771555555555557 },
  { key: "kec", label: "k_ec", unit: "", value: 0.6366197722844561 },
  { key: "KE", label: "K_E", unit: "", value: 2.4669016176022674e-6 },
  { key: "PH", label: "P_H (histerese)", unit: "W", value: 0.0019867502947845802 },
  { key: "PE", label: "P_E (parasitas)", unit: "W", value: 4.163525791340969e-6 },
  { key: "Pn", label: "P_n (núcleo)", unit: "W", value: 0.001990913820575921 },
  { key: "lw", label: "l_w", unit: "cm", value: 106.39999999999999 },
  { key: "Rwcc", label: "R_wcc", unit: "Ω", value: 0.09443259143325157 },
  { key: "Pwcc", label: "P_wcc", unit: "W", value: 0.09443259143325157 },
  { key: "A", label: "A (normalizado)", unit: "", value: 0.62785934927391907 },
  { key: "FRhca", label: "F_Rhca", unit: "", value: 0.00092492001169219666 },
  { key: "Pwca", label: "P_wca", unit: "W", value: 8.7342593572567473e-5 },
  { key: "Pw", label: "P_w (cobre)", unit: "W", value: 0.09451993402682414 },
  { key: "Pt", label: "P_t (total)", unit: "W", value: 0.096510847847400064 },
];

export const PLANILHA_HARMONICS = [0, 0.04052847345693511, 1.2407856526521076e-18, 0.0045031637174372348, 6.2039282632605379e-19, 0.0016211389382774046];
