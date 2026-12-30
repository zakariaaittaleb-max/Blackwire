"use client";

import { useEffect, useRef } from "react";
import RadarChart from "@/components/radar/RadarChart";
import { AXES, QUESTIONS } from "@/lib/radar/framework";
import { RDV_LABELS, STATUS_LABELS, formatDate, levelLabel, roadmapTitles, sectorLabel, sizeLabel, type Lead } from "@/lib/admin/data";
import type { AdminActions } from "./AdminApp";

/** Fiche d'un lead, en panneau latéral. Lecture seule, sauf l'inclusion dans les statistiques. */
export default function LeadDrawer({ lead: l, excluded, actions, onClose }: { lead: Lead; excluded: boolean; actions: AdminActions; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  const roadmap = roadmapTitles(l.roadmap);
  const isDiagnostic = l.source === "radar" && l.global_score !== null;
  const rows: [string, React.ReactNode][] = [
    ["Date", formatDate(l.created_at)],
    ["Source", l.source === "radar" ? "Radar Digital" : "Formulaire de contact"],
    [
      "E-mail",
      <a key="e" href={`mailto:${l.email}`} className="underline underline-offset-2 break-all">
        {l.email}
      </a>,
    ],
    [
      "Téléphone",
      l.phone ? (
        <a key="t" href={`tel:${l.phone}`} className="underline underline-offset-2">
          {l.phone}
        </a>
      ) : (
        "-"
      ),
    ],
    ["Fonction", l.role || "-"],
    ["Secteur", sectorLabel(l.sector_id) || "-"],
    ["Taille", sizeLabel(l.size_id) || "-"],
    ["Rendez-vous souhaité", l.rdv_mode ? RDV_LABELS[l.rdv_mode] : "-"],
    ["Statut", STATUS_LABELS[l.status] ?? l.status],
    ["Piste Odoo", l.odoo_lead_id ? `n° ${l.odoo_lead_id}` : l.odoo_error ? `non créée (${l.odoo_error})` : "-"],
    ["E-mail de résultats", l.email_delivered === null ? "-" : l.email_delivered ? "envoyé" : "non envoyé"],
    ["Consentement", l.consent ? "oui" : "non"],
  ];

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <button type="button" aria-label="Fermer la fiche" onClick={onClose} className="absolute inset-0 bg-[#16171A]/40 cursor-default" tabIndex={-1} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-[560px] bg-white shadow-2xl overflow-y-auto">
        <header className="sticky top-0 z-[1] bg-white border-b border-[#E4E0D6] px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[#8A6D00]">Fiche lead</p>
            <h2 id="drawer-title" className="mt-1 text-xl font-bold tracking-[-0.02em] truncate">
              {l.name}
            </h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="rounded-full border border-[#E4E0D6] px-4 min-h-10 text-[14px] font-medium shrink-0">
            Fermer
          </button>
        </header>

        <div className="px-6 py-5 space-y-6">
          {isDiagnostic && (
            <label className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${excluded ? "border-[#F1B8B0] bg-[#FDF1EF]" : "border-[#E4E0D6] bg-[#FBFAF7]"}`}>
              <input type="checkbox" className="mt-0.5 w-5 h-5 accent-[#16171A]" checked={!excluded} onChange={(e) => actions.setExcluded([l.id], !e.target.checked)} />
              <span className="text-[14px]">
                <strong className="block">{excluded ? "Exclu des statistiques" : "Pris en compte dans les statistiques"}</strong>
                <span className="text-[#5B5E66]">Décochez pour retirer ce diagnostic des radars et moyennes (test, doublon, réponse peu fiable). Le lead lui-même n&apos;est pas modifié.</span>
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-end gap-3">
            <label className="text-[13px] text-[#5B5E66]">
              <span className="block mb-1">Statut</span>
              <select
                value={l.status}
                onChange={(e) => actions.setStatus([l.id], e.target.value)}
                className="rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px] text-[#16171A]"
              >
                {Object.entries(STATUS_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm(`Supprimer définitivement le lead « ${l.name} » ? Cette action est irréversible.`)) await actions.deleteLeads([l.id]);
              }}
              className="ml-auto rounded-full border border-[#F1B8B0] px-4 min-h-11 text-[14px] font-medium text-[#B42318] hover:bg-[#FDF1EF]"
            >
              Supprimer ce lead
            </button>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14px]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[#5B5E66]">{k}</dt>
                <dd className="min-w-0">{v}</dd>
              </div>
            ))}
          </dl>

          {(l.subject || l.message) && (
            <div>
              <h3 className="text-[15px] font-semibold">{l.subject || "Message"}</h3>
              <p className="mt-2 text-[14px] whitespace-pre-wrap rounded-xl bg-[#F7F5F0] p-4">{l.message}</p>
            </div>
          )}

          {isDiagnostic && (
            <div>
              <p className="text-[14px]">
                Score global : <strong className="text-xl tabular-nums">{Math.round(Number(l.global_score))}/100</strong> · {levelLabel(l.global_level)}
              </p>
              <div className="max-w-[340px] mx-auto">
                <RadarChart
                  data={AXES.map((a) => ({ label: a.short, score: Number(l.axis_scores?.[a.id] ?? 0) }))}
                  tone="light"
                  size={340}
                  showValues
                  animate={false}
                  title={`Radar de ${l.name}`}
                />
              </div>
            </div>
          )}

          {roadmap.length > 0 && (
            <div>
              <h3 className="text-[15px] font-semibold">Feuille de route proposée</h3>
              <ol className="mt-2 list-decimal pl-5 text-[14px] space-y-1">
                {roadmap.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </div>
          )}

          {l.answers && (
            <div>
              <h3 className="text-[15px] font-semibold">Réponses (niveau 1 à 5)</h3>
              {AXES.map((a) => (
                <div key={a.id} className="mt-3">
                  <p className="text-[12px] uppercase tracking-[0.08em] text-[#5B5E66]">
                    {a.name} · {Math.round(Number(l.axis_scores?.[a.id] ?? 0))}/100
                  </p>
                  <ul className="mt-1 space-y-1">
                    {QUESTIONS.filter((q) => q.axis === a.id).map((q) => {
                      const level = l.answers?.[q.id];
                      return (
                        <li key={q.id} className="flex items-center justify-between gap-3 text-[14px]" title={level ? q.levels[level - 1] : undefined}>
                          <span>{q.criterion}</span>
                          <span className="flex items-center gap-1 shrink-0" aria-label={level ? `Niveau ${level} sur 5` : "Sans réponse"}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <span key={n} className="w-2.5 h-2.5 rounded-full" style={{ background: level && n <= level ? "#16171A" : "#E4E0D6" }} />
                            ))}
                            <span className="ml-1 w-3 text-right tabular-nums text-[#5B5E66]">{level ?? "-"}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
