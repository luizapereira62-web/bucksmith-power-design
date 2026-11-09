import type { Core } from "@/lib/buck/catalog";
import { mechIssues } from "@/lib/buck/catalog";

interface Props {
  core: Core;
  /** fator de ampliação na tela (1 = tamanho real em mm) */
  scale: number;
  /** entreferro total [cm] */
  lg?: number;
  /** espiras */
  NL?: number;
  /** diâmetro do feixe de fios com isolamento [cm] */
  DeIso?: number;
  /** fios por camada (planilha: N_camadas = 2·D/D_e_iso) */
  perLayer?: number;
}

const F = 2.4; // tamanho de fonte das cotas [mm de desenho, já compensado pela escala]

function DimH({ x1, x2, y, label, s }: { x1: number; x2: number; y: number; label: string; s: number }) {
  const t = 1 / s;
  return (
    <g stroke="var(--dim)" strokeWidth={0.18 * t} fill="var(--dim)">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <line x1={x1} y1={y - 1.2 * t} x2={x1} y2={y + 1.2 * t} />
      <line x1={x2} y1={y - 1.2 * t} x2={x2} y2={y + 1.2 * t} />
      <text x={(x1 + x2) / 2} y={y - 0.8 * t} fontSize={F * t} textAnchor="middle" stroke="none" fontFamily="IBM Plex Mono, monospace">
        {label}
      </text>
    </g>
  );
}

function DimV({ y1, y2, x, label, s, left }: { y1: number; y2: number; x: number; label: string; s: number; left?: boolean }) {
  const t = 1 / s;
  const tx = left ? x - 0.8 * t : x + 0.8 * t;
  return (
    <g stroke="var(--dim)" strokeWidth={0.18 * t} fill="var(--dim)">
      <line x1={x} y1={y1} x2={x} y2={y2} />
      <line x1={x - 1.2 * t} y1={y1} x2={x + 1.2 * t} y2={y1} />
      <line x1={x - 1.2 * t} y1={y2} x2={x + 1.2 * t} y2={y2} />
      <text
        x={tx}
        y={(y1 + y2) / 2}
        fontSize={F * t}
        textAnchor="middle"
        stroke="none"
        fontFamily="IBM Plex Mono, monospace"
        transform={`rotate(-90 ${tx} ${(y1 + y2) / 2})`}
        dy={left ? 0 : F * t * 0.7}
      >
        {label}
      </text>
    </g>
  );
}

const mm = (x: number) => `${x.toFixed(x < 10 ? 2 : 1)}`;

/** Vista frontal (E-E montado, com gap e enrolamento) + vista superior, em mm reais. */
export function CoreDrawing({ core, scale, lg, NL, DeIso, perLayer }: Props) {
  const m = core.mech;
  const issues = mechIssues(m);
  const s = scale;
  const t = 1 / s; // compensa espessuras/fontes para ficarem legíveis em qualquer escala

  const wo = (m.A - m.Wi) / 2; // perna externa
  const ww = (m.Wi - m.Wc) / 2; // largura de uma janela
  const back = m.B - m.H; // espessura da base do E
  const H2 = 2 * m.B; // altura montada
  const gapMM = lg ? lg * 10 : 0;
  const gapDraw = Math.max(gapMM, 0.25);

  // margens para cotas
  const padL = 9 * t + 2;
  const padR = 9 * t + 2;
  const padT = 10 * t + 3;
  const frontH = H2 + gapDraw;
  const between = 10 * t + 4;
  const topH = m.C;
  const totalW = m.A + padL + padR;
  const totalH = padT + frontH + between + topH + 7 * t + 2;

  const x0 = padL;
  const y0 = padT;
  const midY = y0 + m.B; // linha de junção das duas metades

  // --- enrolamento: círculos de diâmetro D_e_iso dentro de cada janela ---
  const turns: { cx: number; cy: number; over: boolean }[][] = [[], []];
  let overflow = false;
  if (NL && DeIso && NL > 0) {
    const d = DeIso * 10; // mm
    const clear = Math.min(0.4, ww * 0.05); // folga do carretel
    const winH = 2 * m.H - 2 * clear;
    const geomPerCol = Math.max(1, Math.floor(winH / d));
    const perCol = geomPerCol;
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < NL; k++) {
        const col = Math.floor(k / perCol);
        const row = k % perCol;
        const offX = clear + d / 2 + col * d;
        const cx = side === 0 ? x0 + m.A / 2 - m.Wc / 2 - offX : x0 + m.A / 2 + m.Wc / 2 + offX;
        const cy = midY - m.H + clear + d / 2 + row * d + (side === 1 ? gapDraw : 0) * 0;
        const over = offX + d / 2 > ww - clear;
        if (over) overflow = true;
        turns[side]!.push({ cx, cy, over });
      }
    }
  }

  const topY = y0 + frontH + between;

  return (
    <div className="space-y-2">
      <svg
        width={`${totalW * s}mm`}
        height={`${totalH * s}mm`}
        viewBox={`0 0 ${totalW} ${totalH}`}
        xmlns="http://www.w3.org/2000/svg"
        className="max-w-none"
        role="img"
        aria-label={`Desenho do núcleo ${core.name}`}
      >
        {/* ===== Vista frontal ===== */}
        <text x={x0} y={y0 - 7 * t - 1.6} fontSize={F * 1.1 * t} fill="var(--muted-foreground)" fontFamily="IBM Plex Sans, sans-serif">
          Vista frontal (E + E montado)
        </text>
        {/* metade superior */}
        <path
          fillRule="evenodd"
          fill="var(--core-fill)"
          stroke="var(--core-stroke)"
          strokeWidth={0.2 * t}
          d={[
            `M${x0},${y0} h${m.A} v${m.B} h${-wo} v${-m.H} h${-ww} v${m.H - gapDraw / 2}`,
            `h${-m.Wc} v${-(m.H - gapDraw / 2)} h${-ww} v${m.H} h${-wo} Z`,
          ].join(" ")}
        />
        {/* metade inferior (espelhada) */}
        <path
          fill="var(--core-fill)"
          stroke="var(--core-stroke)"
          strokeWidth={0.2 * t}
          d={[
            `M${x0},${y0 + H2 + gapDraw} h${m.A} v${-m.B} h${-wo} v${m.H} h${-ww} v${-(m.H - gapDraw / 2)}`,
            `h${-m.Wc} v${m.H - gapDraw / 2} h${-ww} v${-m.H} h${-wo} Z`,
          ].join(" ")}
          transform={`translate(0 ${-gapDraw})`}
        />
        {/* gap na perna central */}
        {lg !== undefined && (
          <rect
            x={x0 + wo + ww}
            y={midY - gapDraw / 2}
            width={m.Wc}
            height={gapDraw}
            fill="var(--gap)"
            opacity={0.9}
          />
        )}
        {/* enrolamento */}
        {turns.flat().map((c, i) => (
          <circle
            key={i}
            cx={c.cx}
            cy={c.cy}
            r={(DeIso! * 10) / 2}
            fill={c.over ? "var(--destructive)" : "var(--copper)"}
            stroke="var(--copper-stroke)"
            strokeWidth={0.06 * t}
          />
        ))}

        {/* cotas frontais */}
        <DimH x1={x0} x2={x0 + m.A} y={y0 - 2 * t - 0.5} label={`A = ${mm(m.A)}`} s={s} />
        <DimH x1={x0 + wo} x2={x0 + m.A - wo} y={y0 + frontH + 2.5 * t + 0.6} label={`Wi = ${mm(m.Wi)}`} s={s} />
        <DimH x1={x0 + wo + ww} x2={x0 + wo + ww + m.Wc} y={y0 + back + 2.2 * t} label={`Wc = ${mm(m.Wc)}`} s={s} />
        <DimV y1={y0} y2={y0 + H2} x={x0 - 3 * t - 0.6} label={`2B = ${mm(H2)}`} s={s} left />
        <DimV y1={y0 + back} y2={y0 + back + 2 * m.H} x={x0 + m.A + 3 * t + 0.6} label={`2H = ${mm(2 * m.H)}`} s={s} />

        {/* ===== Vista superior ===== */}
        <text x={x0} y={topY - 2.6 * t} fontSize={F * 1.1 * t} fill="var(--muted-foreground)" fontFamily="IBM Plex Sans, sans-serif">
          Vista superior
        </text>
        <rect x={x0} y={topY} width={m.A} height={m.C} fill="none" stroke="var(--core-stroke)" strokeWidth={0.2 * t} />
        <rect x={x0} y={topY} width={wo} height={m.C} fill="var(--core-fill)" />
        <rect x={x0 + m.A - wo} y={topY} width={wo} height={m.C} fill="var(--core-fill)" />
        <rect x={x0 + wo + ww} y={topY} width={m.Wc} height={m.C} fill="var(--core-fill)" />
        {NL && DeIso ? (
          <rect
            x={x0 + wo + ww - Math.min(ww, ((Math.ceil(NL / Math.max(1, Math.floor(perLayer ?? 1))) * DeIso * 10) || 0) + 0.4)}
            y={topY - 0.6}
            width={m.Wc + 2 * Math.min(ww, ((Math.ceil(NL / Math.max(1, Math.floor(perLayer ?? 1))) * DeIso * 10) || 0) + 0.4)}
            height={m.C + 1.2}
            rx={0.8}
            fill="none"
            stroke="var(--copper)"
            strokeWidth={0.5 * t}
            strokeDasharray={`${1 * t} ${0.6 * t}`}
          />
        ) : null}
        <DimV y1={topY} y2={topY + m.C} x={x0 + m.A + 3 * t + 0.6} label={`C = ${mm(m.C)}`} s={s} />
      </svg>

      {(issues.length > 0 || overflow) && (
        <ul className="space-y-1 text-sm text-destructive">
          {overflow && <li>Aviso de montagem: o k_u compara só áreas, mas com feixes redondos arrumados em colunas as espiras em vermelho não cabem na largura da janela. Considere o núcleo seguinte ou menos fios por feixe.</li>}
          {issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Régua de 50 mm para conferir a escala 1:1 na impressão. */
export function Ruler({ scale = 1 }: { scale?: number }) {
  const ticks = [];
  for (let i = 0; i <= 50; i++) {
    const h = i % 10 === 0 ? 3.5 : i % 5 === 0 ? 2.5 : 1.4;
    ticks.push(<line key={i} x1={i} y1={0} x2={i} y2={h} stroke="var(--dim)" strokeWidth={0.12} />);
  }
  return (
    <svg width={`${52 * scale}mm`} height={`${6 * scale}mm`} viewBox="-1 0 52 6">
      <rect x={0} y={0} width={50} height={6} fill="none" stroke="var(--dim)" strokeWidth={0.15} />
      {ticks}
      {[0, 10, 20, 30, 40, 50].map((v) => (
        <text key={v} x={v} y={5.6} fontSize={1.6} textAnchor="middle" fill="var(--dim)" fontFamily="IBM Plex Mono, monospace">
          {v}
        </text>
      ))}
    </svg>
  );
}
