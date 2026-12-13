"use client";

import { useMemo, useState } from "react";
import { AXES, SECTORS, type AxisId } from "@/lib/radar/framework";
import { formatDate, type Lead, type SectorReference } from "@/lib/admin/data";
import { compareSector, includedDiagnostics, referenceGlobal } from "@/lib/admin/stats";
import { CompareRadar, Legend, VIZ } from "./charts";
import type { AdminActions } from "./AdminApp";

type Draft = Record<AxisId, string> & { source: string };

const toDraft = (r: SectorReference | undefined): Draft => ({
  ...(Object.fromEntries(AXES.map((a) => [a.id, r ? String(r[a.id]) : ""])) as Record<AxisId, string>),
  source: r?.source ?? "",
});

const valid = (v: string) => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 100;

/**
 * Repères « recherche » par secteur : les valeurs attendues sur chaque axe, d'après une étude
 * ou une hypothèse d'expert. Modifiables ici ; comparées en direct aux diagnostics collectés.
 */
export default function ReferencesView({
  references,
  leads,
  excluded,
  actions,
}: {
  references: SectorReference[];
  leads: Lead[];
  excluded: ReadonlySet<string>;
  actions: AdminActions;
}) {
  const diagnostics = useMemo(() => includedDiagnostics(leads, excluded), [leads, excluded]);

  return (
    <section aria-labelledby="refs-title" className="space-y-5">
      <div className="rounded-2xl border border-[#E4E0D6] bg-white p-5 sm:p-6">
        <h2 id="refs-title" className="text-lg font-bold">
          Repères « recherche » par secteur
        </h2>
        <p className="mt-2 text-[14px] text-[#5B5E66] max-w-3xl">
          Ce sont les scores attendus (sur 100) pour une entreprise type de chaque secteur. Les valeurs de départ reprennent les repères Maroc du
          Radar (sourcés, le plus souvent estimés à partir de moyennes nationales) ; vous pouvez les ajuster et citer votre source. Le score global est pondéré comme dans le
          Radar. Ces repères servent uniquement aux comparaisons de cet espace : le Radar des visiteurs n&apos;est pas modifié.
        </p>
        <div className="mt-3">
          <Legend
            items={[
              { label: "Repère recherche (en cours de saisie)", color: VIZ.research, dashed: true },
              { label: "Données collectées (diagnostics inclus)", color: VIZ.data },
            ]}
          />
        </div>
      </div>

      <div className="grid 2xl:grid-cols-2 gap-5">
        {SECTORS.map((s) => (
          <SectorCard
            key={s.id + (references.find((r) => r.sector_id === s.id)?.updated_at ?? "")}
            sectorId={s.id}
            label={s.label}
            reference={references.find((r) => r.sector_id === s.id)}
            diagnostics={diagnostics}
            references={references}
            actions={actions}
          />
        ))}
      </div>
    </section>
  );
}

function SectorCard({
  sectorId,
  label,
  reference,
  diagnostics,
  references,
  actions,
}: {
  sectorId: string;
  label: string;
  reference: SectorReference | undefined;
  diagnostics: Lead[];
  references: SectorReference[];
  actions: AdminActions;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(reference));
  const [saving, setSaving] = useState(false);
  const initial = toDraft(reference);
  const dirty = AXES.some((a) => draft[a.id] !== initial[a.id]) || draft.source !== initial.source;
  const allValid = AXES.every((a) => valid(draft[a.id]));

  const values = Object.fromEntries(AXES.map((a) => [a.id, Number(draft[a.id])])) as Record<AxisId, number>;
  const comparison = compareSector(sectorId, diagnostics, references);
  const draftGlobal = allValid ? referenceGlobal({ ...(reference ?? ({} as SectorReference)), sector_id: sectorId, ...values }) : null;

  const save = async () => {
    setSaving(true);
    await actions.saveReference(sectorId, values, draft.source.trim());
    setSaving(false);
  };

  return (
    <article className="rounded-2xl border border-[#E4E0D6] bg-white p-5" aria-labelledby={`ref-${sectorId}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`ref-${sectorId}`} className="text-[16px] font-bold">
          {label}
        </h3>
        <span className="text-[12px] text-[#5B5E66]">
          {comparison.n} diagnostic{comparison.n > 1 ? "s" : ""} inclus{comparison.n > 0 && comparison.n < 20 ? " · échantillon faible" : ""}
        </span>
      </div>

      <div className="mt-3 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-center">
        <table className="text-[13px] w-full max-w-[560px]">
          <thead>
            <tr className="text-[#5B5E66] text-left">
              <th className="font-medium pb-1">Axe</th>
              <th className="font-medium pb-1 text-right pr-1">Recherche</th>
              <th className="font-medium pb-1 text-right pl-4">Données</th>
              <th className="font-medium pb-1 text-right pl-4">Écart</th>
            </tr>
          </thead>
          <tbody>
            {AXES.map((a, i) => {
              const d = comparison.axes[i].data;
              const gap = valid(draft[a.id]) && d !== null ? Math.round((d - Number(draft[a.id])) * 10) / 10 : null;
              return (
                <tr key={a.id} className="border-t border-[#F0EDE6]">
                  <th scope="row" className="font-normal text-left py-1 pr-2">
                    {a.name}
                  </th>
                  <td className="py-1 text-right">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      inputMode="decimal"
                      value={draft[a.id]}
                      onChange={(e) => setDraft({ ...draft, [a.id]: e.target.value })}
                      aria-label={`Repère ${a.name}, ${label}`}
                      aria-invalid={!valid(draft[a.id])}
                      className={`w-20 rounded-lg border px-2 min-h-9 text-right tabular-nums ${valid(draft[a.id]) ? "border-[#E4E0D6]" : "border-[#B42318] bg-[#FDF1EF]"}`}
                    />
                  </td>
                  <td className="py-1 pl-4 text-right tabular-nums">{d === null ? "-" : d.toFixed(1)}</td>
                  <td className="py-1 pl-4 text-right tabular-nums">{gap === null ? "-" : `${gap > 0 ? "+" : ""}${gap.toFixed(1)}`}</td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-[#E4E0D6] font-semibold">
              <th scope="row" className="text-left py-1.5">
                Global pondéré
              </th>
              <td className="py-1.5 text-right tabular-nums pr-1">{draftGlobal === null ? "-" : draftGlobal.toFixed(1)}</td>
              <td className="py-1.5 pl-4 text-right tabular-nums">{comparison.globalData === null ? "-" : comparison.globalData.toFixed(1)}</td>
              <td className="py-1.5 pl-4 text-right tabular-nums">
                {draftGlobal !== null && comparison.globalData !== null
                  ? `${comparison.globalData - draftGlobal > 0 ? "+" : ""}${(Math.round((comparison.globalData - draftGlobal) * 10) / 10).toFixed(1)}`
                  : "-"}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="justify-self-center">
          <CompareRadar
            axes={AXES.map((a) => a.short)}
            size={300}
            series={[
              { label: "Recherche", color: VIZ.research, dashed: true, values: AXES.map((a) => (valid(draft[a.id]) ? Number(draft[a.id]) : null)) },
              { label: "Données", color: VIZ.data, fill: VIZ.dataFill, values: comparison.axes.map((a) => a.data) },
            ]}
          />
        </div>
      </div>

      <label className="block mt-4 text-[13px] text-[#5B5E66]">
        Source du repère
        <textarea
          value={draft.source}
          maxLength={1000}
          rows={2}
          onChange={(e) => setDraft({ ...draft, source: e.target.value })}
          placeholder="Ex. : nom de l’étude, éditeur, année, taille de l’échantillon"
          className="mt-1 w-full rounded-lg border border-[#E4E0D6] px-3 py-2 text-[14px] text-[#16171A]"
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12px] text-[#5B5E66]">{reference?.updated_at ? `Modifié le ${formatDate(reference.updated_at)}${reference.updated_by ? ` par ${reference.updated_by}` : ""}` : "Jamais enregistré"}</span>
        <div className="flex gap-2">
          {dirty && (
            <button type="button" onClick={() => setDraft(initial)} className="rounded-full border border-[#E4E0D6] px-4 min-h-10 text-[14px]">
              Annuler
            </button>
          )}
          <button type="button" disabled={!dirty || !allValid || saving} onClick={save} className="rounded-full bg-[#16171A] text-white px-5 min-h-10 text-[14px] font-semibold disabled:opacity-40">
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </article>
  );
}
