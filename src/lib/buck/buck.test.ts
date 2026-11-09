import { describe, expect, it } from "vitest";
import { CORE_CATALOG } from "./catalog";
import {
  computeInductor, PLANILHA_HARMONICS, PLANILHA_INPUTS, PLANILHA_REFERENCE, awgFromDiameter,
} from "./inductor";
import { computeSemis, DEFAULT_SEMI, stresses } from "./semis";

describe("Simulação planilha Mathcad × site", () => {
  const r = computeInductor(PLANILHA_INPUTS);

  for (const ref of PLANILHA_REFERENCE) {
    it(`${ref.label} bate com a planilha`, () => {
      const v = r[ref.key] as number;
      expect(Math.abs(v - ref.value) / Math.max(Math.abs(ref.value), 1e-30)).toBeLessThan(1e-9);
    });
  }

  it("harmônicos I_mn batem com a planilha", () => {
    PLANILHA_HARMONICS.forEach((h, n) => expect(r.Imn[n]!).toBeCloseTo(h, 12));
  });

  it("núcleo e possibilidade iguais à planilha", () => {
    expect(r.core.name).toBe("EE2005_Mag");
    expect(r.possibilidade).toBe("OK");
  });

  it("AWG(diâmetro) segue o laço da planilha", () => {
    expect(awgFromDiameter(0.016895923047173241)).toBe(33);
  });

  it("catálogo tem os 17 núcleos da planilha", () => {
    expect(CORE_CATALOG).toHaveLength(17);
  });
});

describe("Espiras no modo conversor", () => {
  it("com L informado, P_o = 6 W dá as mesmas 28 espiras da planilha", () => {
    const r = computeInductor({ ...PLANILHA_INPUTS, mode: "conversor", Lmode: "informado", vin: 12, vout: 6, po: 6 });
    expect(r.NL).toBe(28);
  });
  it("espiras mudam quando a potência muda", () => {
    const a = computeInductor({ ...PLANILHA_INPUTS, mode: "conversor", Lmode: "informado", po: 6 });
    const b = computeInductor({ ...PLANILHA_INPUTS, mode: "conversor", Lmode: "informado", po: 9 });
    expect(b.NL).not.toBe(a.NL);
  });
});

describe("Semicondutores", () => {
  // Kit do laboratório: 12 V, 250 µH, 50 kHz, 5 Ω, D = 0,5
  const base = { ...DEFAULT_SEMI, vin: 12, vout: 6, po: 7.2, f: 50e3, L: 250e-6, rippleVpct: 1 };

  it("ripple e corrente do kit (Lab 3)", () => {
    const st = stresses(base);
    expect(st.Io).toBeCloseTo(1.2, 9);
    expect(st.dIL).toBeCloseTo(0.24, 9);
    expect(st.mode).toBe("CCM");
  });

  it("detecta DCM quando L < L_crit", () => {
    const st = stresses({ ...base, L: 10e-6 });
    expect(st.Lcrit).toBeCloseTo(25e-6, 12);
    expect(st.mode).toBe("DCM");
  });

  it("MOSFET aprovado bloqueia ≥ 1,5·V_in e diodo nunca é de uso geral", () => {
    const res = computeSemis(base);
    expect(res.bestHigh.part.vds).toBeGreaterThanOrEqual(18);
    expect(res.bestDiode?.part.kind).not.toBe("Uso geral");
  });

  it("síncrono usa MOSFET na chave baixa no lugar do diodo", () => {
    const res = computeSemis({ ...base, topology: "sincrono" });
    expect(res.bestDiode).toBeNull();
    expect(res.bestLow).not.toBeNull();
  });
});

describe("ΔI_L coerente com L no modo conversor", () => {
  it("ΔI_L = V_o(1−D)/(L·f) e ΔB acompanha", () => {
    const r = computeInductor({ ...PLANILHA_INPUTS, mode: "conversor", Lmode: "informado", vin: 24, vout: 5, po: 10, f: 50e3 });
    expect(r.dIL).toBeCloseTo((5 * (1 - 5 / 24)) / (250e-6 * 50e3), 12);
    expect(r.dB).toBeCloseTo((0.3 * r.dIL) / r.ILpeak, 12);
  });
});
