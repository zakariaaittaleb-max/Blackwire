"use client";

import { useMemo, useState } from "react";
import { AXES, SECTORS } from "@/lib/radar/framework";
import { formatDate, sectorLabel, type Lead, type SectorReference } from "@/lib/admin/data";
import { compareSector, countBy, includedDiagnostics, syntheses, weeklyCounts, type Comparison } from "@/lib/admin/stats";
import { CompareRadar, HBars, HeatmapLegend, Legend, VIZ, WeeklyColumns, divColor, seqColor } from "./charts";
import type { AdminActions } from "./AdminApp";

const MIN_RELIABLE = 20;

export default function DashboardView({
  leads,
  excluded,
  references,
  actions,
}: {
  leads: Lead[];
  excluded: ReadonlySet<string>;
  references: SectorReference[];
  actions: AdminActions;
}) {
  const [sector, setSector] = useState("tous");
  const [heatMode, setHeatMode] = useState<"data" | "research" | "gap">("data");

  const radarLeads = useMemo(() => leads.filter((l) => l.source === "radar" && l.global_score !== null), [leads]);
  const diagnostics = useMemo(() => includedDiagnostics(leads, excluded), [leads, excluded]);
  const comparison = useMemo(() => compareSector(sector, diagnostics, references), [sector, diagnostics, references]);
  const allComparisons = useMemo(
    () => [...SECTORS.map((s) => compareSector(s.id, diagnostics, references)), compareSector("tous", diagnostics, references)],
    [diagnostics, references],
  );
  const { all } = useMemo(() => syntheses(diagnostics), [diagnostics]);
  const weekly = useMemo(() => weeklyCounts(leads), [leads]);
  const won = leads.filter((l) => l.status === "rdv" || l.status === "client").length;
  const excludedHere = radarLeads.filter((l) => excluded.has(l.id)).length;

  return (
    <div className="space-y-6">
      {/* Indicateurs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Kpi label="Leads" value={String(leads.length)} sub={`${radarLeads.length} Radar · ${leads.length - radarLeads.length} contact`} />
        <Kpi label="Diagnostics dans les stats" value={String(diagnostics.length)} sub={excludedHere ? `${excludedHere} exclu${excludedHere > 1 ? "s" : ""}` : "aucun exclu"} />
        <Kpi label="Score moyen" value={all.globalMean !== null ? `${Math.round(all.globalMean)}/100` : "-"} sub={all.globalMedian !== null ? `médiane ${Math.round(all.globalMedian)}` : "aucun diagnostic"} />
        <Kpi label="Repère recherche (global)" value={comparison.globalResearch !== null && sector === "tous" ? `${Math.round(comparison.globalResearch)}/100` : allComparisons.at(-1)?.globalResearch != null ? `${Math.round(allComparisons.at(-1)!.globalResearch!)}/100` : "-"} sub="moyenne pondérée des secteurs" />
        <Kpi label="RDV + clients" value={String(won)} sub={leads.length ? `${Math.round((won / leads.length) * 100)} % des leads` : "-"} />
      </div>

      {/* Recherche vs données */}
      <Card
        title="Radar : repère de recherche vs données collectées"
        subtitle="Le repère vient de l'onglet Repères secteurs. Les données sont la moyenne des diagnostics inclus dans les stats."
        right={
          <label className="text-[12px] text-[#5B5E66]">
            <span className="sr-only">Secteur</span>
            <select value={sector} onChange={(e) => setSector(e.target.value)} className="rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px] text-[#16171A]">
              <option value="tous">Tous secteurs</option>
              {SECTORS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-8">
          <div>
            <Legend
              items={[
                { label: "Repère recherche", color: VIZ.research, dashed: true },
                { label: `Données collectées (n = ${comparison.n})`, color: VIZ.data },
              ]}
            />
            <div className="mt-2 max-w-[440px] mx-auto">
              <CompareRadar
                axes={comparison.axes.map((a) => a.short)}
                series={[
                  { label: "Recherche", color: VIZ.research, dashed: true, values: comparison.axes.map((a) => a.research) },
                  { label: "Données", color: VIZ.data, fill: VIZ.dataFill, values: comparison.axes.map((a) => a.data) },
                ]}
              />
            </div>
          </div>
          <div>
            <ComparisonTable c={comparison} />
            <IncludedPicker sector={sector} leads={radarLeads} excluded={excluded} actions={actions} />
          </div>
        </div>
      </Card>

      {/* Carte de chaleur */}
      <Card
        title="Secteurs × axes"
        subtitle={
          heatMode === "gap"
            ? "Écart données − recherche, en points. Orange : les entreprises sont en dessous du repère ; bleu : au-dessus."
            : heatMode === "data"
              ? "Score moyen des diagnostics inclus (sur 100)."
              : "Repère de recherche (sur 100)."
        }
        right={
          <div className="inline-flex rounded-full border border-[#E4E0D6] p-1 bg-[#F7F5F0]" role="radiogroup" aria-label="Valeurs affichées">
            {(
              [
                ["data", "Données"],
                ["research", "Recherche"],
                ["gap", "Écart"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={heatMode === id}
                onClick={() => setHeatMode(id)}
                className={`px-4 min-h-9 rounded-full text-[13px] font-semibold ${heatMode === id ? "bg-white shadow-sm text-[#16171A]" : "text-[#5B5E66]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        <Heatmap rows={allComparisons} mode={heatMode} />
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Leads par semaine" subtitle="Selon les filtres en haut de page.">
          <Legend
            items={[
              { label: "Radar", color: VIZ.radar },
              { label: "Contact", color: VIZ.contact },
            ]}
          />
          <div className="mt-4">
            <WeeklyColumns data={weekly} />
          </div>
        </Card>
        <Card title="Niveau de maturité global" subtitle="Diagnostics inclus dans les stats.">
          <HBars data={countBy(diagnostics, "level").map((c) => ({ label: c.label, value: c.value }))} />
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card title="Leads par secteur">
          <HBars data={countBy(leads, "sector").map((c) => ({ label: c.label, value: c.value }))} />
        </Card>
        <Card title="Leads par taille">
          <HBars data={countBy(leads, "size").map((c) => ({ label: c.label, value: c.value }))} />
        </Card>
        <Card title="Suivi commercial" subtitle="Statut des leads.">
          <HBars data={countBy(leads, "status").map((c) => ({ label: c.label, value: c.value }))} />
        </Card>
      </div>
    </div>
  );
}

function Card({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-[#E4E0D6] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] text-[#5B5E66] max-w-2xl">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white border border-[#E4E0D6] p-4 sm:p-5">
      <p className="text-[12px] text-[#5B5E66]">{label}</p>
      <p className="mt-1 text-[28px] font-bold tabular-nums tracking-[-0.03em] leading-tight">{value}</p>
      {sub && <p className="text-[12px] text-[#5B5E66]">{sub}</p>}
    </div>
  );
}

const fmtGap = (g: number | null) => (g === null ? "-" : `${g > 0 ? "+" : ""}${Math.round(g)}`);

function ComparisonTable({ c }: { c: Comparison }) {
  const globalGap = c.globalData !== null && c.globalResearch !== null ? c.globalData - c.globalResearch : null;
  return (
    <div>
      <table className="w-full text-[14px]">
        <caption className="sr-only">Repère de recherche et données collectées par axe : {c.label}</caption>
        <thead className="text-[12px] text-[#5B5E66] text-left">
          <tr className="border-b border-[#E4E0D6]">
            <th className="py-2 font-medium">Axe</th>
            <th className="py-2 font-medium text-right">Recherche</th>
            <th className="py-2 font-medium text-right">Données</th>
            <th className="py-2 font-medium text-right">Écart</th>
          </tr>
        </thead>
        <tbody>
          {c.axes.map((a) => (
            <tr key={a.id} className="border-b border-[#F0EDE6]">
              <th scope="row" className="py-2 font-normal text-left">
                {a.name}
              </th>
              <td className="py-2 text-right tabular-nums">{a.research === null ? "-" : Math.round(a.research)}</td>
              <td className="py-2 text-right tabular-nums">{a.data === null ? "-" : Math.round(a.data)}</td>
              <td className="py-2 text-right tabular-nums font-semibold">{fmtGap(a.gap)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="py-2 font-semibold text-left">
              Score global
            </th>
            <td className="py-2 text-right tabular-nums font-semibold">{c.globalResearch === null ? "-" : Math.round(c.globalResearch)}</td>
            <td className="py-2 text-right tabular-nums font-semibold">{c.globalData === null ? "-" : Math.round(c.globalData)}</td>
            <td className="py-2 text-right tabular-nums font-semibold">{fmtGap(globalGap)}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-[12px] text-[#5B5E66]">
        {c.n === 0
          ? "Aucun diagnostic inclus pour ce choix : seul le repère de recherche est affiché."
          : c.n < MIN_RELIABLE
            ? `${c.n} diagnostic${c.n > 1 ? "s" : ""} : les moyennes sont indicatives (fiables à partir d'environ ${MIN_RELIABLE}).`
            : `${c.n} diagnostics.`}{" "}
        Source du repère : {c.sources.length ? c.sources.join(" / ") : "non renseignée"}
      </p>
    </div>
  );
}

/** Choix des diagnostics qui entrent dans le calcul « données » du secteur affiché. */
function IncludedPicker({ sector, leads, excluded, actions }: { sector: string; leads: Lead[]; excluded: ReadonlySet<string>; actions: AdminActions }) {
  const [open, setOpen] = useState(false);
  const pool = sector === "tous" ? leads : leads.filter((l) => l.sector_id === sector);
  const inCount = pool.filter((l) => !excluded.has(l.id)).length;
  return (
    <div className="mt-5 rounded-xl border border-[#E4E0D6]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between gap-3 px-4 min-h-12 text-[14px] font-semibold text-left">
        <span>
          Diagnostics pris en compte : {inCount} sur {pool.length}
        </span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="border-t border-[#E4E0D6] p-3">
          {pool.length === 0 ? (
            <p className="text-[13px] text-[#5B5E66] px-1">Aucun diagnostic pour ce secteur avec les filtres actuels.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 mb-2">
                <button type="button" onClick={() => actions.setExcluded(pool.filter((l) => excluded.has(l.id)).map((l) => l.id), false)} className="text-[13px] rounded-full border border-[#E4E0D6] px-3 min-h-9">
                  Tout inclure
                </button>
                <button type="button" onClick={() => actions.setExcluded(pool.filter((l) => !excluded.has(l.id)).map((l) => l.id), true)} className="text-[13px] rounded-full border border-[#E4E0D6] px-3 min-h-9">
                  Tout exclure
                </button>
              </div>
              <ul className="max-h-72 overflow-y-auto divide-y divide-[#F0EDE6]">
                {pool.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-1 min-h-11 text-[14px]">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-[#16171A]"
                      checked={!excluded.has(l.id)}
                      onChange={(e) => actions.setExcluded([l.id], !e.target.checked)}
                      aria-label={`Inclure ${l.name} dans les statistiques`}
                    />
                    <button type="button" onClick={() => actions.openLead(l.id)} className="flex-1 min-w-0 text-left truncate hover:underline">
                      {l.name}
                      <span className="text-[12px] text-[#5B5E66]">
                        {" "}
                        · {sector === "tous" ? `${sectorLabel(l.sector_id)} · ` : ""}
                        {formatDate(l.created_at)}
                      </span>
                    </button>
                    <span className="tabular-nums font-semibold">{Math.round(Number(l.global_score))}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Heatmap({ rows, mode }: { rows: Comparison[]; mode: "data" | "research" | "gap" }) {
  const [hover, setHover] = useState<string | null>(null);
  const cell = (c: Comparison, axis: string | "global") => {
    const a = axis === "global" ? null : c.axes.find((x) => x.id === axis)!;
    const research = a ? a.research : c.globalResearch;
    const data = a ? a.data : c.globalData;
    const gap = research !== null && data !== null ? data - research : null;
    const v = mode === "data" ? data : mode === "research" ? research : gap;
    const color = v === null ? { bg: "#F7F5F0", fg: "#9A9CA3" } : mode === "gap" ? divColor(v) : seqColor(v);
    const label = v === null ? "-" : mode === "gap" ? fmtGap(v) : String(Math.round(v));
    const title = `${c.label} · ${a ? a.name : "Score global"} : recherche ${research === null ? "-" : Math.round(research)}, données ${data === null ? "-" : Math.round(data)}, écart ${fmtGap(gap)}`;
    return { color, label, title };
  };
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-separate" style={{ borderSpacing: 2 }}>
          <thead>
            <tr className="text-[12px] text-[#5B5E66]">
              <th className="text-left font-medium px-2 py-1">Secteur</th>
              <th className="font-medium px-2 py-1">n</th>
              {AXES.map((a) => (
                <th key={a.id} className="font-medium px-2 py-1" title={a.name}>
                  {a.short}
                </th>
              ))}
              <th className="font-medium px-2 py-1">Global</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.id === "tous" ? "font-semibold" : ""}>
                <th scope="row" className="text-left text-[14px] font-medium px-2 py-1 whitespace-nowrap">
                  {r.label}
                </th>
                <td className="text-center text-[13px] tabular-nums text-[#5B5E66] px-2">{r.n}</td>
                {[...AXES.map((a) => a.id as string), "global"].map((axis) => {
                  const { color, label, title } = cell(r, axis);
                  const key = `${r.id}:${axis}`;
                  return (
                    <td
                      key={axis}
                      title={title}
                      onMouseEnter={() => setHover(key)}
                      onMouseLeave={() => setHover(null)}
                      className="text-center text-[14px] tabular-nums rounded-[4px] h-11 min-w-16"
                      style={{ background: color.bg, color: color.fg, outline: hover === key ? `2px solid ${VIZ.ink}` : undefined }}
                    >
                      {label}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <HeatmapLegend mode={mode === "gap" ? "gap" : "values"} />
      </div>
    </div>
  );
}
