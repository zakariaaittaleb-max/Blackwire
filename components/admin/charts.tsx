"use client";

/**
 * Graphiques du tableau de bord admin, en SVG sans dépendance.
 * Règles appliquées (skill dataviz) : couleurs par rôle, palette validée (bleu #257de0 et or #c99400
 * passent les contrôles daltonisme ; l'or étant < 3:1 sur blanc, chaque graphique a ses valeurs
 * en clair ou un tableau), traits de 2 px, barres ≤ 24 px à bout arrondi, grille discrète,
 * info-bulle au survol, légende dès deux séries, texte toujours dans les encres de texte.
 */
import { useState } from "react";

export const VIZ = {
  research: "#257de0",
  data: "#c99400",
  dataFill: "#EFBF04",
  radar: "#257de0",
  contact: "#f47230",
  bar: "#257de0",
  ink: "#16171A",
  muted: "#5B5E66",
  grid: "#E9E6DE",
  surface: "#FFFFFF",
};

/* ───────────────────────── Info-bulle ───────────────────────── */

function Tooltip({ x, y, children }: { x: number | string; y: number | string; children: React.ReactNode }) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 rounded-lg bg-[#16171A] text-white text-[12px] leading-snug px-3 py-2 shadow-lg whitespace-nowrap"
      style={{ left: x, top: y, transform: "translate(-50%, calc(-100% - 10px))" }}
    >
      {children}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#5B5E66]">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-2">
          <svg width="22" height="10" aria-hidden>
            <line x1="1" y1="5" x2="21" y2="5" stroke={i.color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={i.dashed ? "5 4" : undefined} />
          </svg>
          {i.label}
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── Radar comparatif ───────────────────────── */

export interface RadarSeries {
  label: string;
  color: string;
  fill?: string;
  dashed?: boolean;
  values: (number | null)[];
}

export function CompareRadar({ axes, series, size = 380 }: { axes: string[]; series: RadarSeries[]; size?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const pad = 70;
  const c = size / 2;
  const r = c - pad;
  const n = axes.length;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => [c + ((Math.max(0, Math.min(100, v)) / 100) * r) * Math.cos(ang(i)), c + ((Math.max(0, Math.min(100, v)) / 100) * r) * Math.sin(ang(i))] as const;
  const ring = (v: number) => axes.map((_, i) => pt(i, v).join(",")).join(" ");

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" role="img" aria-label={`Radar comparatif : ${series.map((s) => s.label).join(" et ")}`} style={{ overflow: "visible" }}>
        {[20, 40, 60, 80, 100].map((v) => (
          <polygon key={v} points={ring(v)} fill="none" stroke={VIZ.grid} strokeWidth={1} />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(i, 100);
          return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke={VIZ.grid} strokeWidth={1} />;
        })}
        {[20, 40, 60, 80].map((v) => {
          const [x, y] = pt(0, v);
          return (
            <text key={v} x={x + 4} y={y + 3} fontSize={9} fill={VIZ.muted}>
              {v}
            </text>
          );
        })}
        {series.map((s) =>
          s.values.every((v) => v === null) ? null : (
            <g key={s.label}>
              <polygon
                points={s.values.map((v, i) => pt(i, v ?? 0).join(",")).join(" ")}
                fill={s.fill ?? "none"}
                fillOpacity={s.fill ? 0.14 : 0}
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeDasharray={s.dashed ? "6 4" : undefined}
              />
              {s.values.map((v, i) => {
                if (v === null) return null;
                const [x, y] = pt(i, v);
                return <circle key={i} cx={x} cy={y} r={hover === i ? 5.5 : 4} fill={s.color} stroke={VIZ.surface} strokeWidth={2} />;
              })}
            </g>
          ),
        )}
        {axes.map((label, i) => {
          const a = ang(i);
          const [x, y] = pt(i, 100);
          const cos = Math.cos(a);
          const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
          return (
            <text key={label} x={x + cos * 12} y={y + Math.sin(a) * 14 + 4} textAnchor={anchor} fontSize={12.5} fontWeight={600} fill={VIZ.ink}>
              {label}
            </text>
          );
        })}
        {/* Zones de survol : un secteur angulaire par axe, plus large que la marque. */}
        {axes.map((_, i) => {
          const a0 = ang(i) - Math.PI / n;
          const a1 = ang(i) + Math.PI / n;
          const R = r + 40;
          const d = `M${c},${c} L${c + R * Math.cos(a0)},${c + R * Math.sin(a0)} A${R},${R} 0 0 1 ${c + R * Math.cos(a1)},${c + R * Math.sin(a1)} Z`;
          return <path key={i} d={d} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />;
        })}
      </svg>
      {hover !== null && (
        <Tooltip x={`${(pt(hover, 100)[0] / size) * 100}%`} y={`${(pt(hover, 100)[1] / size) * 100}%`}>
          <strong className="block">{axes[hover]}</strong>
          {series.map((s) => (
            <span key={s.label} className="block">
              <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ background: s.color }} />
              {s.label} : {s.values[hover] === null ? "-" : Math.round(s.values[hover]!)}
            </span>
          ))}
        </Tooltip>
      )}
    </div>
  );
}

/* ───────────────────────── Barres horizontales (une série) ───────────────────────── */

export function HBars({ data, unit = "", color = VIZ.bar, max: forcedMax }: { data: { label: string; value: number; note?: string }[]; unit?: string; color?: string; max?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = forcedMax ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d, i) => (
        <li key={d.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-[13px]" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <span className="truncate text-[#16171A]" title={d.label}>
            {d.label}
          </span>
          <span className="relative h-3.5">
            <span className="absolute inset-y-0 left-0 rounded-r-[4px]" style={{ width: `${(d.value / max) * 100}%`, minWidth: d.value ? 3 : 0, background: color, opacity: hover === null || hover === i ? 1 : 0.45 }} />
          </span>
          <span className="tabular-nums text-[#16171A] font-medium w-14 text-right">
            {Number.isInteger(d.value) ? d.value : d.value.toFixed(1)}
            {unit}
            {d.note && <span className="block text-[11px] font-normal text-[#5B5E66]">{d.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ───────────────────────── Colonnes empilées (leads par semaine) ───────────────────────── */

export function WeeklyColumns({ data }: { data: { week: string; radar: number; contact: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 180;
  const max = Math.max(1, ...data.map((d) => d.radar + d.contact));
  const ticks = [0, Math.ceil(max / 2), max];
  const fmt = (w: string) => new Date(`${w}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", timeZone: "UTC" });
  if (!data.length) return <p className="text-[14px] text-[#5B5E66]">Aucun lead sur la période.</p>;
  const step = Math.max(1, Math.ceil(data.length / 8));
  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative w-6 shrink-0 text-[10px] text-[#5B5E66]" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: H - (t / max) * H }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t" style={{ top: H - (t / max) * H, borderColor: VIZ.grid }} />
          ))}
          <div className="relative flex items-end gap-[2px]" style={{ height: H }}>
            {data.map((d, i) => (
              <div
                key={d.week}
                className="relative flex-1 flex flex-col justify-end items-center h-full"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <div className="w-full max-w-[24px] flex flex-col justify-end gap-[2px]" style={{ height: "100%", opacity: hover === null || hover === i ? 1 : 0.5 }}>
                  {d.contact > 0 && <div className="rounded-t-[4px]" style={{ height: `${(d.contact / max) * 100}%`, background: VIZ.contact }} />}
                  {d.radar > 0 && <div className={d.contact > 0 ? "" : "rounded-t-[4px]"} style={{ height: `${(d.radar / max) * 100}%`, background: VIZ.radar }} />}
                </div>
                {hover === i && (
                  <Tooltip x="50%" y={0}>
                    <strong className="block">Semaine du {fmt(d.week)}</strong>
                    <span className="block">Radar : {d.radar}</span>
                    <span className="block">Contact : {d.contact}</span>
                  </Tooltip>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-[2px] mt-1.5 text-[10px] text-[#5B5E66]">
            {data.map((d, i) => (
              <span key={d.week} className="flex-1 text-center whitespace-nowrap overflow-visible">
                {i % step === 0 ? fmt(d.week) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Carte de chaleur secteur × axe ───────────────────────── */

// Séquentiel : une teinte (bleu), du clair au foncé.
const SEQ = ["#EEF4FC", "#CFE0F7", "#9FC2EF", "#5F9AE6", "#2E74D1", "#1B4F99"];
// Divergent : orange (sous le repère) ↔ gris neutre ↔ bleu (au-dessus).
const DIV_NEG = ["#FCE3D6", "#F6B48F", "#E8803F"];
const DIV_POS = ["#D7E6FA", "#8DB7EE", "#2E74D1"];
const DIV_MID = "#EEEDEA";

export function seqColor(v: number): { bg: string; fg: string } {
  const i = Math.min(SEQ.length - 1, Math.floor((Math.max(0, Math.min(100, v)) / 100) * SEQ.length));
  return { bg: SEQ[i], fg: i >= 4 ? "#FFFFFF" : VIZ.ink };
}

export function divColor(gap: number): { bg: string; fg: string } {
  const a = Math.abs(gap);
  if (a < 5) return { bg: DIV_MID, fg: VIZ.ink };
  const i = a < 10 ? 0 : a < 20 ? 1 : 2;
  return { bg: gap < 0 ? DIV_NEG[i] : DIV_POS[i], fg: i === 2 ? "#FFFFFF" : VIZ.ink };
}

export function HeatmapLegend({ mode }: { mode: "values" | "gap" }) {
  if (mode === "values") {
    return (
      <div className="flex items-center gap-2 text-[11px] text-[#5B5E66]">
        0
        <span className="flex">
          {SEQ.map((c) => (
            <span key={c} className="w-6 h-2.5" style={{ background: c }} />
          ))}
        </span>
        100
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-[11px] text-[#5B5E66]">
      sous le repère
      <span className="flex">
        {[...DIV_NEG].reverse().map((c) => (
          <span key={c} className="w-6 h-2.5" style={{ background: c }} />
        ))}
        <span className="w-6 h-2.5" style={{ background: DIV_MID }} />
        {DIV_POS.map((c) => (
          <span key={c} className="w-6 h-2.5" style={{ background: c }} />
        ))}
      </span>
      au-dessus · écart en points (±5 = neutre)
    </div>
  );
}
