import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { InputsPanel, type SemiOpts } from "@/components/buck/InputsPanel";
import { Alerts, Kpi, Section, StepTable, Sym } from "@/components/buck/ui";
import { CoreDrawing, Ruler } from "@/components/buck/CoreDrawing";
import { LossBars, SpectrumChart, WaveformChart } from "@/components/buck/Charts";
import { SemisTab } from "@/components/buck/SemisTab";
import { CompareTab } from "@/components/buck/CompareTab";
import { CORE_CATALOG } from "@/lib/buck/catalog";
import { computeInductor, DEFAULT_INPUTS, PLANILHA_INPUTS, type DesignInputs } from "@/lib/buck/inductor";
import { computeSemis, DEFAULT_SEMI } from "@/lib/buck/semis";
import { n, si } from "@/lib/buck/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Projeto de Conversor Buck — indutor, MOSFET e diodo" },
      { name: "description", content: "Dimensione o indutor do conversor Buck (método da planilha Mathcad), veja o desenho do núcleo em escala 1:1 e especifique MOSFETs, diodo e capacitor." },
      { property: "og:title", content: "Projeto de Conversor Buck" },
      { property: "og:description", content: "Indutor, núcleo em escala 1:1, MOSFETs, diodo e capacitor — conferido contra a planilha do professor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const STORE = "buck-design-v2";

function Index() {
  const [inp, setInp] = useState<DesignInputs>(DEFAULT_INPUTS);
  const [semi, setSemiState] = useState<SemiOpts>(DEFAULT_SEMI);
  const [tab, setTab] = useState("resumo");
  const [zoom, setZoom] = useState(3);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const o = JSON.parse(raw);
        if (o.inp) setInp({ ...DEFAULT_INPUTS, ...o.inp });
        if (o.semi) setSemiState({ ...DEFAULT_SEMI, ...o.semi });
      }
    } catch { /* ignora */ }
  }, []);
  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify({ inp, semi }));
  }, [inp, semi]);

  const set = <K extends keyof DesignInputs>(k: K, v: DesignInputs[K]) => setInp((p) => ({ ...p, [k]: v }));
  const setSemi = <K extends keyof SemiOpts>(k: K, v: SemiOpts[K]) => setSemiState((p) => ({ ...p, [k]: v }));

  const problem = useMemo(() => {
    const need: [string, number][] = [["f", inp.f], ["ΔI_L", inp.ripplePct], ["K_w", inp.Kw], ["J", inp.J], ["B_max", inp.Bmax], ["P_v", inp.Pv], ["f_n", inp.fn], ["B_n", inp.Bn], ["ρ_c", inp.rhoc], ["ρ_w", inp.rhow], ["d_p", inp.dp]];
    if (inp.mode === "conversor") need.push(["V_in", inp.vin], ["V_out", inp.vout], ["P_o", inp.po]);
    else need.push(["L", inp.L], ["IL_cc", inp.ILcc], ["IL_rms", inp.ILrms], ["D_max", inp.Dmax]);
    const bad = need.filter(([, v]) => !(isFinite(v) && v > 0)).map(([k]) => k);
    if (bad.length) return `Preencha com valores positivos: ${bad.join(", ")}.`;
    if (inp.mode === "conversor" && !(inp.vout < inp.vin)) return "No Buck, V_out precisa ser menor que V_in.";
    return null;
  }, [inp]);

  const r = useMemo(() => (problem ? null : computeInductor(inp)), [inp, problem]);
  const semiOk = r && (inp.mode === "planilha" || (inp.vin > inp.vout && inp.vout > 0 && inp.po > 0)) && inp.rippleVpct > 0;
  const s = useMemo(
    () => (r && semiOk ? computeSemis({ ...semi, vin: inp.vin, ...(inp.mode === "planilha" ? { vout: r.Dmax * inp.vin, po: r.Dmax * inp.vin * r.ILcc } : { vout: inp.vout, po: inp.po }), f: inp.f, L: r.L, rippleVpct: inp.rippleVpct }) : null),
    [r, semiOk, semi, inp],
  );

  const save = () => {
    const blob = new Blob([JSON.stringify({ inp, semi }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "projeto-buck.json";
    a.click();
  };
  const load = (file: File) =>
    file.text().then((t) => {
      try {
        const o = JSON.parse(t);
        setInp({ ...DEFAULT_INPUTS, ...(o.inp ?? o) });
        if (o.semi) setSemiState({ ...DEFAULT_SEMI, ...o.semi });
      } catch {
        alert("Arquivo inválido.");
      }
    });

  const tabs = [
    ["resumo", "Resumo"], ["fio", "Fio"], ["nucleo", "Núcleo"], ["execucao", "Execução"], ["perdas", "Perdas"],
    ["desenho", "Desenho do núcleo"], ["semis", "MOSFET e diodo"], ["conferencia", "Planilha × Site"], ["catalogo", "Catálogo"],
  ] as const;

  return (
    <div className="min-h-screen bg-grid-paper">
      <header className="no-print sticky top-0 z-20 border-b bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="num flex size-9 items-center justify-center rounded-md bg-accent text-lg font-bold text-accent-foreground">L</span>
            <div>
              <h1 className="text-base font-semibold leading-tight sm:text-lg">Projeto de Conversor Buck</h1>
              <p className="text-xs opacity-75">Indutor (método Edilson Mineiro / Kazimierczuk) · chaves · capacitor</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => window.print()}>Salvar PDF</Button>
            <Button size="sm" variant="secondary" onClick={save}>Salvar</Button>
            <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>Carregar</Button>
            <Button size="sm" variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => { setInp(DEFAULT_INPUTS); setSemiState(DEFAULT_SEMI); }}>
              Restaurar padrão
            </Button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1500px] gap-5 px-4 py-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="no-print h-fit rounded-xl border bg-card p-4 shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <InputsPanel inp={inp} set={set} semi={semi} setSemi={setSemi} />
        </aside>

        <section className="min-w-0 space-y-4">
          {problem || !r ? (
            <Alerts items={[problem ?? "Verifique as entradas."]} okText="" />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <Kpi label="Indutância" value={si(r.L, "H", 4)} sub={`D = ${n(r.Dmax)}`} />
                <Kpi label="Núcleo" value={r.core.name} sub={r.core.family} />
                <Kpi label="Espiras" value={r.NL} sub={`floor(${r.NLraw.toFixed(2)})`} />
                <Kpi label="Fio" value={`AWG ${r.awgUsado}`} sub={`${r.Nfios} fio(s) em paralelo`} tone="accent" />
                <Kpi label="Entreferro" value={`${(r.lg * 10).toFixed(3)} mm`} sub="gap total" />
                <Kpi label="k_u" value={r.ku.toFixed(3)} sub={r.possibilidade} tone={r.ku < 0.4 ? "ok" : "bad"} />
              </div>

              <Tabs value={tab} onValueChange={setTab}>
                <div className="no-print -mx-4 overflow-x-auto px-4">
                  <TabsList className="h-auto w-max gap-1 bg-card p-1 shadow-sm">
                    {tabs.map(([id, label]) => (
                      <TabsTrigger key={id} value={id} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        {label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                <div className="mt-4 rounded-xl border bg-background/80 p-4 shadow-sm sm:p-5">
                  <TabsContent forceMount value="resumo" className="space-y-6 data-[state=inactive]:hidden print:!block">
                    <Alerts items={[...r.warnings, ...(s?.warnings ?? [])]} okText="Todas as verificações passaram (k_u < 0,4, J dentro do limite, CCM)." />
                    <div className="grid gap-6 xl:grid-cols-2">
                      <Section title="Corrente no indutor">
                        <div className="rounded-lg border bg-card p-2"><WaveformChart r={r} /></div>
                      </Section>
                      <Section title="Perdas estimadas">
                        <div className="rounded-lg border bg-card p-4">
                          <LossBars
                            items={[
                              { label: "Núcleo", value: r.Pn },
                              { label: "Cobre CC", value: r.Pwcc },
                              { label: "Cobre CA", value: r.Pwca },
                              ...(s ? [{ label: `Q1 ${s.bestHigh.part.name}`, value: s.bestHigh.Ptot }] : []),
                              ...(s?.bestLow ? [{ label: `Q2 ${s.bestLow.part.name}`, value: s.bestLow.Ptot }] : []),
                              ...(s?.bestDiode ? [{ label: `D ${s.bestDiode.part.name}`, value: s.bestDiode.Ptot }] : []),
                            ]}
                          />
                          {s && (
                            <p className="mt-3 text-sm text-muted-foreground">
                              Rendimento estimado: <span className="num font-semibold text-primary">{((inp.po / (inp.po + r.Pt + s.Psemis)) * 100).toFixed(1)}%</span>
                            </p>
                          )}
                        </div>
                      </Section>
                    </div>
                    <Section title="Resumo do indutor (item 6 da planilha)">
                      <StepTable
                        rows={[
                          { label: "Núcleo utilizado", value: r.core.name.replace("_", " ") },
                          { label: "Número de espiras N_L", value: `${r.NL}` },
                          { label: "Fio", value: `AWG ${r.awgUsado} × ${r.Nfios}` },
                          { label: "Entreferro l_g", value: `${n(r.lg, 5)} cm` },
                          { label: "k_u", value: n(r.ku), tone: r.ku < 0.4 ? "ok" : "bad" },
                          { label: "Densidade final J_final", value: `${n(r.Jfinal)} A/cm²` },
                          { label: "P_H / P_E", value: `${si(r.PH, "W", 3)} / ${si(r.PE, "W", 3)}` },
                          { label: "P_n (núcleo)", value: si(r.Pn, "W") },
                          { label: "P_wcc / P_wca", value: `${si(r.Pwcc, "W", 3)} / ${si(r.Pwca, "W", 3)}` },
                          { label: "P_t (total no indutor)", value: si(r.Pt, "W"), hl: true },
                        ]}
                      />
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="fio" className="space-y-6 data-[state=inactive]:hidden print:!block print:break-before-page">
                    <Section title="2 · Escolha do fio" hint="Efeito pelicular limita o diâmetro; usa-se 35% de 2δ.">
                      <StepTable
                        rows={[
                          { label: "δ (profundidade de penetração)", value: `${n(r.delta, 6)} cm`, formula: "7,6328 / √f" },
                          { label: "Diâmetro máximo", value: `${n(r.diametroMax, 6)} cm`, formula: "2δ" },
                          { label: "Diâmetro ótimo", value: `${n(r.diametroOtimo, 6)} cm`, formula: "0,35 · 2δ" },
                          { label: "AWG ótimo", value: `${r.awgOtimo}`, formula: "AWG(D_ótimo)" },
                          { label: "AWG utilizado", value: `${r.awgUsado}`, formula: inp.awgMode === "manual" ? "redefinido pelo usuário" : "automático", hl: true },
                          { label: "D_i (sem isolante)", value: `${n(r.Di, 6)} cm`, formula: "(2,54/π)·10^(−AWG/20)" },
                          { label: "S_fio", value: `${n(r.SfioPelicular, 5)} cm²`, formula: "π·(D_i/2)²" },
                          { label: "A_Cu necessária", value: `${n(r.ACu, 5)} cm²`, formula: "IL_rms / J" },
                          { label: "N_fios em paralelo", value: `${r.Nfios}`, formula: "ceil(A_Cu / S_fio)", hl: true },
                          { label: "Ap_Cu", value: `${n(r.ApCu, 5)} cm²`, formula: "A_Cu / N_fios" },
                          { label: "J_final", value: `${n(r.Jfinal)} A/cm²`, formula: "IL_rms / (S_fio·N_fios)" },
                          { label: "D_i com isolamento", value: `${n(r.DiIso, 6)} cm`, formula: "D_i + 0,028·√D_i" },
                          { label: "S_fio com isolamento", value: `${n(r.SfioIso, 5)} cm²`, formula: "π·(D_i,iso/2)²" },
                        ]}
                      />
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="nucleo" className="space-y-6 data-[state=inactive]:hidden print:!block print:break-before-page">
                    <Section title="3 · Escolha do núcleo">
                      <StepTable
                        rows={[
                          { label: "Ae·Aw requerido", value: `${n(r.AeAwReq, 6)} cm⁴`, formula: "L·IL_rms·IL_peak·10⁴/(K_w·J·B_max)" },
                          { label: "Núcleo", value: r.core.name.replace("_", " "), formula: inp.coreMode === "auto" ? "menor volume que atende" : "escolhido", hl: true },
                          { label: "Ae / Aw", value: `${r.core.Ae} cm² / ${r.core.Aw} cm²` },
                          { label: "Ae·Aw do núcleo", value: `${r.core.AeAw} cm⁴`, tone: r.core.AeAw >= r.AeAwReq ? "ok" : "bad" },
                          { label: "Ve · l_t · l_e · D", value: `${r.core.Ve} cm³ · ${r.core.lt} · ${r.core.le} · ${r.core.D} cm` },
                          { label: "NL calculado", value: n(r.NLraw, 6), formula: "L·IL_peak·10⁴/(Ae·B_max)" },
                          { label: "NL adotado", value: `${r.NL} espiras`, formula: "floor(NL)", hl: true },
                          { label: "Entreferro l_g", value: `${n(r.lg, 6)} cm`, formula: "μ_o·NL²·Ae·10^-2/L" },
                          { label: "D_e (feixe)", value: `${n(r.De, 6)} cm`, formula: "√(4·A_Cu/π)" },
                          { label: "D_e com isolamento", value: `${n(r.DeIso, 6)} cm`, formula: "D_e + N_fios·0,028·√D_e" },
                          { label: "Fios por camada", value: n(r.Ncamadas), formula: "2·D / D_e,iso" },
                          { label: "Nº de camadas N_l", value: n(r.Nl), formula: "NL / N_camadas" },
                        ]}
                      />
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="execucao" className="space-y-6 data-[state=inactive]:hidden print:!block print:break-before-page">
                    <Section title="4 · Possibilidade de execução" hint="O cobre com isolante deve ocupar menos de 40% da janela.">
                      <StepTable
                        rows={[
                          { label: "A_Cu,isol", value: `${n(r.ACuIsol, 6)} cm²`, formula: "S_fio,iso·NL·N_fios" },
                          { label: "k_u", value: n(r.ku, 6), formula: "A_Cu,isol / Aw", tone: r.ku < 0.4 ? "ok" : "bad" },
                          { label: "Possibilidade", value: r.possibilidade, formula: "k_u < 0,4", hl: true, tone: r.ku < 0.4 ? "ok" : "bad" },
                        ]}
                      />
                      <div className="h-4 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full", r.ku < 0.4 ? "bg-success" : "bg-destructive")} style={{ width: `${Math.min(100, (r.ku / 0.4) * 100)}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground">Barra cheia = limite de 0,4.</p>
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="perdas" className="space-y-6 data-[state=inactive]:hidden print:!block print:break-before-page">
                    <Section title="5.1 · Perdas no núcleo">
                      <StepTable
                        rows={[
                          { label: "ΔB", value: `${n(r.dB, 6)} T`, formula: "B_max·ΔI_L/IL_peak" },
                          { label: "B_m", value: `${n(r.Bm, 6)} T`, formula: "ΔB/2" },
                          { label: "α", value: n(r.alpha, 5), formula: "P_v/(f_n·B_n²)" },
                          { label: "k_ec", value: n(r.kec, 6), formula: "1/(2π·D·(1−D))" },
                          { label: "K_E", value: n(r.KE, 5), formula: "k_ec·Ae·10^-4/ρ_c" },
                          { label: "P_H histerese", value: si(r.PH, "W"), formula: "B_m²·α·f·Ve" },
                          { label: "P_E parasitas", value: si(r.PE, "W"), formula: "B_m²·K_E·f²·Ve·10^-6" },
                          { label: "P_n", value: si(r.Pn, "W"), formula: "P_H + P_E", hl: true },
                        ]}
                      />
                    </Section>
                    <Section title="5.2 / 5.3 · Perdas no cobre">
                      <StepTable
                        rows={[
                          { label: "l_w", value: `${n(r.lw)} cm`, formula: "NL·l_t" },
                          { label: "R_wcc", value: si(r.Rwcc, "Ω"), formula: "(ρ_w/N_fios)·4·l_w·10^-2/(π·(D_i·10^-2)²)" },
                          { label: "P_wcc", value: si(r.Pwcc, "W"), formula: "IL_cc²·R_wcc" },
                          { label: "A (normalizado)", value: n(r.A, 6), formula: "(π/4)^(3/4)·(D_i/δ)·√d_p" },
                          ...r.caRows.map((c) => ({ label: `F_R[${c.n}] · I_mn[${c.n}]`, value: `${n(c.F_Rn, 5)} · ${si(r.Imn[c.n]!, "A", 4)}`, formula: "A·√n·(F_RS + 2(N_l²−1)F_RP/3)" })),
                          { label: "F_Rhca", value: n(r.FRhca, 6), formula: "Σ ½·F_Rn·(I_mn/IL_rms)²" },
                          { label: "P_wca", value: si(r.Pwca, "W"), formula: "P_wcc·F_Rhca" },
                          { label: "P_w", value: si(r.Pw, "W"), formula: "P_wcc + P_wca" },
                          { label: "P_t total", value: si(r.Pt, "W"), formula: "P_w + P_n", hl: true },
                        ]}
                      />
                    </Section>
                    <Section title="Espectro de corrente (harmônicos)">
                      <div className="rounded-lg border bg-card p-2"><SpectrumChart r={r} /></div>
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="desenho" className="space-y-4 data-[state=inactive]:hidden print:!block print:break-before-page">
                    <Section
                      title={`Núcleo ${r.core.name.replace("_", " ")} — ${r.NL} espiras de ${r.Nfios}× AWG ${r.awgUsado}`}
                      hint="Cotas em mm. Cobre em laranja; gap (exagerado se < 0,25 mm) em destaque. Espiras em vermelho não cabem."
                      right={
                        <div className="no-print flex gap-1 rounded-md bg-muted p-1 text-xs">
                          {[1, 2, 3, 4].map((z) => (
                            <button key={z} onClick={() => setZoom(z)} className={cn("rounded px-2.5 py-1", zoom === z ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground")}>
                              {z === 1 ? "1:1 real" : `${z}×`}
                            </button>
                          ))}
                        </div>
                      }
                    >
                      <div className="overflow-x-auto rounded-lg border bg-card p-3 print:hidden">
                        <CoreDrawing core={r.core} scale={zoom} lg={r.lg} NL={r.NL} DeIso={r.DeIso} perLayer={r.Ncamadas} />
                      </div>
                      <div className="print-1to1 hidden space-y-2 print:block">
                        <p className="text-xs">Escala 1:1 — imprima em 100% e confira com a régua.</p>
                        <Ruler />
                        <CoreDrawing core={r.core} scale={1} lg={r.lg} NL={r.NL} DeIso={r.DeIso} perLayer={r.Ncamadas} />
                      </div>
                      <div className="no-print flex items-center gap-3">
                        <Ruler scale={zoom} />
                      </div>
                      <StepTable
                        rows={[
                          { label: "Entreferro total", value: `${(r.lg * 10).toFixed(3)} mm`, formula: "só na perna central" },
                          { label: "Espaçador nas 3 pernas", value: `${(r.lg * 5).toFixed(3)} mm cada`, formula: "se usar calço de papel/mylar: l_g/2" },
                          { label: "Comprimento do fio (por fio)", value: `${(r.lw / 100 * 1.1).toFixed(2)} m`, formula: "NL·l_t + 10% para terminais" },
                          { label: "Camadas / fios por camada", value: `${n(r.Nl, 3)} / ${Math.floor(r.Ncamadas)}` },
                        ]}
                      />
                    </Section>
                  </TabsContent>

                  <TabsContent forceMount value="semis" className=" data-[state=inactive]:hidden print:!block print:break-before-page">
                    {s ? (
                      <SemisTab s={s} vin={inp.vin} vMargin={semi.vMargin} iMargin={semi.iMargin} tAmb={semi.tAmb} sync={semi.topology === "sincrono"} />
                    ) : (
                      <Alerts items={["Informe V_in > V_out, P_o e ΔV_o para especificar MOSFET, diodo e capacitor."]} okText="" />
                    )}
                  </TabsContent>

                  <TabsContent forceMount value="conferencia" className=" data-[state=inactive]:hidden no-print">
                    <CompareTab onLoad={() => { setInp(PLANILHA_INPUTS); setTab("resumo"); }} />
                  </TabsContent>

                  <TabsContent forceMount value="catalogo" className=" data-[state=inactive]:hidden no-print">
                    <div className="overflow-x-auto rounded-lg border bg-card">
                      <table className="w-full min-w-[720px] text-sm">
                        <thead className="bg-muted text-left text-xs text-muted-foreground">
                          <tr>{["Núcleo", "Ae cm²", "Aw cm²", "Ve cm³", "AeAw cm⁴", "μr", "l_t", "l_e", "D", ""].map((h) => <th key={h} className="px-3 py-2 font-medium"><Sym>{h}</Sym></th>)}</tr>
                        </thead>
                        <tbody className="divide-y">
                          {CORE_CATALOG.map((c) => {
                            const fits = c.AeAw >= r.AeAwReq;
                            return (
                              <tr key={c.name} className={cn(c.name === r.core.name && "bg-highlight", !fits && "text-muted-foreground")}>
                                <td className="px-3 py-1.5 font-medium">{c.name.replace("_", " ")}</td>
                                {[c.Ae, c.Aw, c.Ve, c.AeAw, c.murc, c.lt, c.le, c.D].map((v, i) => <td key={i} className="num px-3 py-1.5">{v}</td>)}
                                <td className="px-3 py-1.5">
                                  <button className="text-xs font-medium text-accent hover:underline" onClick={() => { setInp((p) => ({ ...p, coreMode: "manual", coreName: c.name })); setTab("desenho"); }}>
                                    usar
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Em cinza: núcleos com Ae·Aw abaixo do requerido ({n(r.AeAwReq)} cm⁴).</p>
                  </TabsContent>
                </div>
              </Tabs>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
