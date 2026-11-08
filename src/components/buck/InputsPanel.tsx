import type { ReactNode } from "react";
import { CORE_CATALOG } from "@/lib/buck/catalog";
import type { DesignInputs } from "@/lib/buck/inductor";
import type { SemiInputs } from "@/lib/buck/semis";
import { Sym } from "./ui";
import { cn } from "@/lib/utils";

export type SemiOpts = Omit<SemiInputs, "vin" | "vout" | "po" | "f" | "L" | "rippleVpct">;

interface Props {
  inp: DesignInputs;
  set: <K extends keyof DesignInputs>(k: K, v: DesignInputs[K]) => void;
  semi: SemiOpts;
  setSemi: <K extends keyof SemiOpts>(k: K, v: SemiOpts[K]) => void;
}

const fieldCls =
  "num h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25 disabled:opacity-50";

function NumField({
  label, unit, value, onChange, scale = 1, step = "any", disabled,
}: {
  label: string; unit?: string; value: number; onChange: (v: number) => void; scale?: number; step?: string; disabled?: boolean;
}) {
  const shown = isFinite(value) ? +(value / scale).toPrecision(10) : "";
  return (
    <label className="block space-y-1">
      <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span className="text-foreground">
          <Sym>{label}</Sym>
        </span>
        {unit && <span className="num">{unit}</span>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        className={fieldCls}
        value={shown}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === "" ? NaN : parseFloat(e.target.value) * scale)}
      />
    </label>
  );
}

function SelectField({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-foreground">{label}</span>
      <select className={cn(fieldCls, "font-sans")} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

function Group({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t pt-4 first:border-t-0 first:pt-0">
      <legend className="mb-1 flex items-center gap-2 text-sm font-semibold text-primary">
        <span className="num flex size-5 items-center justify-center rounded bg-primary text-[11px] text-primary-foreground">{n}</span>
        {title}
      </legend>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </fieldset>
  );
}

export function InputsPanel({ inp, set, semi, setSemi }: Props) {
  const conv = inp.mode === "conversor";
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-sm">
        {(["conversor", "planilha"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => set("mode", m)}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition",
              inp.mode === m ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m === "conversor" ? "Pelo conversor" : "Como na planilha"}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        {conv
          ? "Informe tensões e potência: IL e D são calculados. L pode ser informado (como na planilha) ou calculado pelo ΔI_L."
          : "Informe L, IL e D diretamente, exatamente como no Mathcad."}
      </p>

      <Group n="1" title="Especificações">
        <NumField label="V_in" unit="V" value={inp.vin} onChange={(v) => set("vin", v)} />
        <NumField label="V_out" unit="V" value={inp.vout} onChange={(v) => set("vout", v)} />
        <NumField label="P_o" unit="W" value={inp.po} onChange={(v) => set("po", v)} />
        <NumField label="Frequência f" unit="kHz" scale={1e3} value={inp.f} onChange={(v) => set("f", v)} />
        <NumField label="ΔI_L (% de IL_cc)" unit="%" value={inp.ripplePct} onChange={(v) => set("ripplePct", v)} />
        <NumField label="ΔV_o (% de V_out)" unit="%" value={inp.rippleVpct} onChange={(v) => set("rippleVpct", v)} />
        {conv && (
          <>
            <SelectField label="Indutância" value={inp.Lmode ?? "informado"} onChange={(v) => set("Lmode", v as DesignInputs["Lmode"])}>
              <option value="informado">Informar L</option>
              <option value="ripple">Calcular pelo ΔI_L</option>
            </SelectField>
            <NumField label="Indutância L" unit="µH" scale={1e-6} value={inp.L} disabled={inp.Lmode === "ripple"} onChange={(v) => set("L", v)} />
          </>
        )}
        {!conv && (
          <>
            <NumField label="Indutância L" unit="µH" scale={1e-6} value={inp.L} onChange={(v) => set("L", v)} />
            <NumField label="IL_cc (médio)" unit="A" value={inp.ILcc} onChange={(v) => set("ILcc", v)} />
            <NumField label="IL_rms (eficaz)" unit="A" value={inp.ILrms} onChange={(v) => set("ILrms", v)} />
            <NumField label="D_max" value={inp.Dmax} onChange={(v) => set("Dmax", v)} />
          </>
        )}
      </Group>

      <Group n="2" title="Parâmetros de projeto">
        <NumField label="K_w (enrolamento)" value={inp.Kw} onChange={(v) => set("Kw", v)} />
        <NumField label="J" unit="A/cm²" value={inp.J} onChange={(v) => set("J", v)} />
        <NumField label="B_max" unit="T" value={inp.Bmax} onChange={(v) => set("Bmax", v)} />
        <NumField label="Nº de harmônicos" step="1" value={inp.nHarm} onChange={(v) => set("nHarm", v)} />
      </Group>

      <Group n="3" title="Perdas (datasheet)">
        <NumField label="P_v @80 °C" unit="mW/cm³" scale={1e-3} value={inp.Pv} onChange={(v) => set("Pv", v)} />
        <NumField label="f_n" unit="kHz" scale={1e3} value={inp.fn} onChange={(v) => set("fn", v)} />
        <NumField label="B_n" unit="T" value={inp.Bn} onChange={(v) => set("Bn", v)} />
        <NumField label="ρ_c (núcleo)" unit="Ω·m" value={inp.rhoc} onChange={(v) => set("rhoc", v)} />
        <NumField label="ρ_w (cobre)" unit="Ω·m" value={inp.rhow} onChange={(v) => set("rhow", v)} />
        <NumField label="d_p (d_i/p)" value={inp.dp} onChange={(v) => set("dp", v)} />
      </Group>

      <Group n="4" title="Fio e núcleo">
        <SelectField label="Bitola" value={inp.awgMode} onChange={(v) => set("awgMode", v as DesignInputs["awgMode"])}>
          <option value="auto">Automática (ótima)</option>
          <option value="manual">Redefinir manualmente</option>
        </SelectField>
        <NumField label="AWG" step="1" value={inp.awg} disabled={inp.awgMode !== "manual"} onChange={(v) => set("awg", v)} />
        <SelectField label="Núcleo" value={inp.coreMode} onChange={(v) => set("coreMode", v as DesignInputs["coreMode"])}>
          <option value="auto">Menor que atende</option>
          <option value="manual">Escolher</option>
        </SelectField>
        <SelectField label="Modelo" value={inp.coreName} onChange={(v) => set("coreName", v)}>
          {(["Thornton", "Magmattec"] as const).map((fam) => (
            <optgroup key={fam} label={fam}>
              {CORE_CATALOG.filter((c) => c.family === fam).map((c) => (
                <option key={c.name} value={c.name} disabled={inp.coreMode === "auto"}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
      </Group>

      <Group n="5" title="Chaves e diodo">
        <SelectField label="Topologia" value={semi.topology} onChange={(v) => setSemi("topology", v as SemiOpts["topology"])}>
          <option value="regular">Regular (MOSFET + diodo)</option>
          <option value="sincrono">Síncrono (2 MOSFETs)</option>
        </SelectField>
        <NumField label="T_ambiente" unit="°C" value={semi.tAmb} onChange={(v) => setSemi("tAmb", v)} />
        <NumField label="Margem de tensão" unit="×" value={semi.vMargin} onChange={(v) => setSemi("vMargin", v)} />
        <NumField label="Margem de corrente" unit="×" value={semi.iMargin} onChange={(v) => setSemi("iMargin", v)} />
        <NumField label="V_GS do driver" unit="V" value={semi.vgs} onChange={(v) => setSemi("vgs", v)} />
        <NumField label="Tempo morto" unit="ns" scale={1e-9} value={semi.deadTime} onChange={(v) => setSemi("deadTime", v)} />
      </Group>
    </div>
  );
}
