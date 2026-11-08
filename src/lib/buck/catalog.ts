/**
 * Catálogos: núcleos (valores idênticos à planilha Mathcad do professor),
 * MOSFETs e diodos (valores típicos de datasheet — sempre confira o datasheet).
 */

export interface CoreMech {
  /** largura total A [mm] */ A: number;
  /** altura de UM "E" B [mm] (montado = 2B) */ B: number;
  /** profundidade (empilhamento) C [mm] */ C: number;
  /** profundidade da janela em UM "E" H [mm] (janela montada = 2H) */ H: number;
  /** vão interno entre pernas externas Wi [mm] */ Wi: number;
  /** largura da perna central Wc [mm] */ Wc: number;
}

export interface Core {
  family: "Thornton" | "Magmattec";
  name: string;
  Ae: number; // cm²
  Aw: number; // cm²
  Ve: number; // cm³
  AeAw: number; // cm⁴
  murc: number;
  lt: number; // cm
  le: number; // cm
  D: number; // cm (comprimento da janela)
  mech: CoreMech;
}

export const CORE_CATALOG: Core[] = [
  { family: "Thornton", name: "EE13_Thor", Ae: 0.161, Aw: 0.3381, Ve: 0.493, AeAw: 0.0544, murc: 1353, lt: 2.8, le: 3.07, D: 0.46, mech: { A: 13.0, B: 6.5, C: 4.0, H: 4.5, Wi: 8.9, Wc: 3.7 } },
  { family: "Thornton", name: "EE20_Thor", Ae: 0.31, Aw: 0.26, Ve: 1.34, AeAw: 0.08, murc: 1208, lt: 3.8, le: 4.3, D: 0.63, mech: { A: 20.2, B: 10.1, C: 5.0, H: 6.4, Wi: 14.0, Wc: 5.5 } },
  { family: "Thornton", name: "EE25_Thor", Ae: 0.392, Aw: 0.855, Ve: 1.935, AeAw: 0.336, murc: 1694.5, lt: 4.6, le: 4.93, D: 0.66, mech: { A: 25.4, B: 9.53, C: 6.35, H: 6.2, Wi: 18.8, Wc: 6.35 } },
  { family: "Thornton", name: "EE28_Thor", Ae: 0.86, Aw: 0.7, Ve: 4.24, AeAw: 0.6, murc: 1503, lt: 4.7, le: 4.93, D: 0.63, mech: { A: 28.5, B: 10.4, C: 10.7, H: 6.4, Wi: 20.0, Wc: 7.25 } },
  { family: "Thornton", name: "EE30/07_Thor", Ae: 0.6, Aw: 1.19, Ve: 4, AeAw: 0.7, murc: 1604, lt: 5.6, le: 6.7, D: 0.97, mech: { A: 30.05, B: 15.0, C: 7.06, H: 9.7, Wi: 19.5, Wc: 6.96 } },
  { family: "Thornton", name: "EE30/14_Thor", Ae: 1.22, Aw: 1.19, Ve: 8.174, AeAw: 1.45, murc: 1750, lt: 6.7, le: 6.7, D: 0.97, mech: { A: 30.05, B: 15.0, C: 14.0, H: 9.7, Wi: 19.5, Wc: 6.96 } },
  { family: "Thornton", name: "EE42/15_Thor", Ae: 1.81, Aw: 1.57, Ve: 17.6, AeAw: 2.84, murc: 1719, lt: 8.7, le: 9.7, D: 1.48, mech: { A: 42.0, B: 21.2, C: 14.9, H: 14.8, Wi: 29.5, Wc: 11.9 } },
  { family: "Thornton", name: "EE42/20_Thor", Ae: 2.4, Aw: 1.57, Ve: 23.3, AeAw: 3.77, murc: 1794, lt: 10.5, le: 9.7, D: 1.48, mech: { A: 42.0, B: 21.2, C: 19.85, H: 14.8, Wi: 29.5, Wc: 11.9 } },
  { family: "Thornton", name: "EE55/21_Thor", Ae: 3.54, Aw: 2.5, Ve: 42.5, AeAw: 8.85, murc: 1759, lt: 11.6, le: 12, D: 1.85, mech: { A: 55.15, B: 27.5, C: 20.6, H: 18.5, Wi: 37.5, Wc: 16.95 } },
  { family: "Magmattec", name: "EE2005_Mag", Ae: 0.31, Aw: 0.48, Ve: 0.827, AeAw: 0.145, murc: 1750, lt: 3.8, le: 4.3, D: 0.63, mech: { A: 20.2, B: 10.1, C: 5.0, H: 6.4, Wi: 14.0, Wc: 5.5 } },
  { family: "Magmattec", name: "EE2507_Mag", Ae: 0.52, Aw: 0.7, Ve: 1.748, AeAw: 0.452, murc: 1750, lt: 5.2, le: 5.75, D: 0.87, mech: { A: 25.4, B: 12.8, C: 6.6, H: 9.0, Wi: 18.3, Wc: 6.6 } },
  { family: "Magmattec", name: "EE3007_Mag", Ae: 0.6, Aw: 1.19, Ve: 2.45, AeAw: 0.714, murc: 1750, lt: 5.6, le: 6.7, D: 0.97, mech: { A: 30.05, B: 15.0, C: 7.06, H: 9.7, Wi: 19.5, Wc: 6.96 } },
  { family: "Magmattec", name: "EE3014_Mag", Ae: 1.22, Aw: 1.19, Ve: 8.174, AeAw: 1.45, murc: 1750, lt: 6.7, le: 6.7, D: 0.97, mech: { A: 30.05, B: 15.0, C: 14.0, H: 9.7, Wi: 19.5, Wc: 6.96 } },
  { family: "Magmattec", name: "EE4012_Mag", Ae: 1.53, Aw: 1.7, Ve: 6.164, AeAw: 2.6, murc: 1750, lt: 7, le: 7.9, D: 1.1, mech: { A: 40.9, B: 16.5, C: 12.5, H: 10.4, Wi: 28.3, Wc: 12.5 } },
  { family: "Magmattec", name: "EE4220_Mag", Ae: 2.4, Aw: 2.56, Ve: 12.69, AeAw: 6.14, murc: 1750, lt: 10.5, le: 9.7, D: 1.5, mech: { A: 42.0, B: 21.2, C: 20.0, H: 14.8, Wi: 29.5, Wc: 11.9 } },
  { family: "Magmattec", name: "EE5525_Mag", Ae: 4.22, Aw: 3.756, Ve: 28.84, AeAw: 15.85, murc: 1750, lt: 12, le: 12, D: 1.9, mech: { A: 54.9, B: 27.6, C: 24.6, H: 18.5, Wi: 37.5, Wc: 16.8 } },
  { family: "Magmattec", name: "EE6527_Mag", Ae: 5.32, Aw: 5.37, Ve: 44.5, AeAw: 28.568, murc: 1750, lt: 14.8, le: 14.7, D: 2.2, mech: { A: 65.1, B: 32.5, C: 27.0, H: 22.2, Wi: 44.2, Wc: 19.7 } },
];

export function findCore(name: string): Core {
  return CORE_CATALOG.find((c) => c.name === name) ?? CORE_CATALOG[0]!;
}

/** Checa coerência geométrica das medidas mecânicas (para o desenho). */
export function mechIssues(m: CoreMech): string[] {
  const out: string[] = [];
  if (!(m.Wc < m.Wi)) out.push("Perna central (Wc) deve ser menor que o vão interno (Wi).");
  if (!(m.Wi < m.A)) out.push("Vão interno (Wi) deve ser menor que a largura total (A).");
  if (!(m.H < m.B)) out.push("Profundidade da janela (H) deve ser menor que a altura do E (B).");
  const outer = (m.A - m.Wi) / 2;
  if (outer < m.Wc / 2 * 0.6) out.push("Pernas externas muito finas em relação à central — confira A e Wi.");
  return out;
}

/* ----------------------------- semicondutores ---------------------------- */

export type Package = "TO-220" | "TO-220F" | "TO-247" | "DO-41" | "DO-201" | "TO-220AC";

/** Resistência térmica junção-ambiente sem dissipador (°C/W), típica. */
export const RTH_JA: Record<Package, number> = {
  "TO-220": 62,
  "TO-220F": 65,
  "TO-247": 40,
  "DO-41": 80,
  "DO-201": 50,
  "TO-220AC": 60,
};

export interface Mosfet {
  name: string;
  vds: number; // V
  id: number; // A (25 °C)
  rds: number; // Ω @25 °C, Vgs=10 V
  qg: number; // nC
  tr: number; // ns
  tf: number; // ns
  coss: number; // pF
  vsd: number; // V (diodo de corpo)
  pkg: Package;
  note?: string;
}

export const MOSFET_PARTS: Mosfet[] = [
  { name: "IRLB8721", vds: 30, id: 62, rds: 0.0087, qg: 7.6, tr: 15, tf: 10, coss: 360, vsd: 1.0, pkg: "TO-220" },
  { name: "IRLZ44N", vds: 55, id: 47, rds: 0.022, qg: 48, tr: 84, tf: 15, coss: 400, vsd: 1.3, pkg: "TO-220", note: "nível lógico" },
  { name: "IRFZ44N", vds: 55, id: 49, rds: 0.0175, qg: 63, tr: 60, tf: 45, coss: 360, vsd: 1.3, pkg: "TO-220" },
  { name: "IRF3205", vds: 55, id: 110, rds: 0.008, qg: 146, tr: 101, tf: 65, coss: 781, vsd: 1.3, pkg: "TO-220" },
  { name: "IRFI1310N", vds: 100, id: 24, rds: 0.036, qg: 110, tr: 56, tf: 40, coss: 290, vsd: 1.3, pkg: "TO-220F", note: "usado na placa vermelha do kit" },
  { name: "IRF540N", vds: 100, id: 33, rds: 0.044, qg: 71, tr: 35, tf: 35, coss: 250, vsd: 1.3, pkg: "TO-220" },
  { name: "IRF640N", vds: 200, id: 18, rds: 0.15, qg: 67, tr: 19, tf: 5.5, coss: 185, vsd: 1.3, pkg: "TO-220" },
  { name: "IRFP250N", vds: 200, id: 30, rds: 0.075, qg: 123, tr: 43, tf: 33, coss: 315, vsd: 1.3, pkg: "TO-247" },
  { name: "IRF840", vds: 500, id: 8, rds: 0.85, qg: 63, tr: 23, tf: 20, coss: 310, vsd: 2.0, pkg: "TO-220" },
  { name: "IRFP460", vds: 500, id: 20, rds: 0.27, qg: 210, tr: 59, tf: 58, coss: 870, vsd: 1.8, pkg: "TO-247" },
];

export type DiodeKind = "Schottky" | "Ultrarrápido" | "Uso geral";

export interface Diode {
  name: string;
  kind: DiodeKind;
  vr: number; // V
  ifAvg: number; // A
  vf: number; // V @ IF nominal
  trr: number; // ns
  qrr: number; // nC (≈0 para Schottky)
  pkg: Package;
}

export const DIODE_PARTS: Diode[] = [
  { name: "1N5819", kind: "Schottky", vr: 40, ifAvg: 1, vf: 0.6, trr: 0, qrr: 0, pkg: "DO-41" },
  { name: "1N5822", kind: "Schottky", vr: 40, ifAvg: 3, vf: 0.525, trr: 0, qrr: 0, pkg: "DO-201" },
  { name: "SB560", kind: "Schottky", vr: 60, ifAvg: 5, vf: 0.7, trr: 0, qrr: 0, pkg: "DO-201" },
  { name: "SB5100", kind: "Schottky", vr: 100, ifAvg: 5, vf: 0.85, trr: 0, qrr: 0, pkg: "DO-201" },
  { name: "MBR1045", kind: "Schottky", vr: 45, ifAvg: 10, vf: 0.57, trr: 0, qrr: 0, pkg: "TO-220AC" },
  { name: "MBR10100", kind: "Schottky", vr: 100, ifAvg: 10, vf: 0.8, trr: 0, qrr: 0, pkg: "TO-220AC" },
  { name: "MBR20100CT", kind: "Schottky", vr: 100, ifAvg: 20, vf: 0.85, trr: 0, qrr: 0, pkg: "TO-220" },
  { name: "UF4007", kind: "Ultrarrápido", vr: 1000, ifAvg: 1, vf: 1.7, trr: 75, qrr: 30, pkg: "DO-41" },
  { name: "MUR460", kind: "Ultrarrápido", vr: 600, ifAvg: 4, vf: 1.28, trr: 75, qrr: 50, pkg: "DO-201" },
  { name: "MUR1560", kind: "Ultrarrápido", vr: 600, ifAvg: 15, vf: 1.25, trr: 60, qrr: 80, pkg: "TO-220AC" },
  { name: "1N4007", kind: "Uso geral", vr: 1000, ifAvg: 1, vf: 1.1, trr: 2000, qrr: 2000, pkg: "DO-41" },
];

export const STD_CAPACITORS_uF = [1, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800, 10000];
export const CAPACITOR_VOLTAGES = [6.3, 10, 16, 25, 35, 50, 63, 100, 160, 200, 250, 400, 450];
