import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import BrandLogo from "@/components/BrandLogo";
import RadarChart from "@/components/radar/RadarChart";
import { Notice, ghostButton, primaryButton } from "@/components/admin/ui";
import { AXES, QUESTIONS, SECTORS } from "@/lib/radar/framework";
import {
  ADMIN_COOKIE,
  LEVEL_NAMES,
  RDV_LABELS,
  STATUS_LABELS,
  Unauthorized,
  adminLeads,
  countSince,
  formatDate,
  levelLabel,
  roadmapTitles,
  sectorLabel,
  sectorSyntheses,
  sizeLabel,
  type Lead,
  type SectorSynthesis,
} from "@/lib/admin/data";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function AdminPage({ searchParams }: { searchParams: Promise<SP> }) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  let data: { user: string; leads: Lead[] } | null = null;
  let failed = false;
  try {
    data = await adminLeads(token);
  } catch (e) {
    if (e instanceof Unauthorized) redirect("/admin/login?expire=1");
    console.error("[admin] lecture des leads :", e instanceof Error ? e.message : e);
    failed = true;
  }

  const sp = await searchParams;
  const filters = { secteur: one(sp.secteur), source: one(sp.source), q: one(sp.q).trim() };
  const leads = data?.leads ?? [];
  const selected = leads.find((l) => l.id === one(sp.lead));

  const q = filters.q.toLowerCase();
  const visible = leads.filter(
    (l) =>
      (!filters.secteur || l.sector_id === filters.secteur) &&
      (!filters.source || l.source === filters.source) &&
      (!q || [l.name, l.email, l.phone ?? "", l.role ?? "", l.subject ?? ""].some((f) => f.toLowerCase().includes(q))),
  );

  const { all, sectors } = sectorSyntheses(leads);
  const radarCount = leads.filter((l) => l.source === "radar").length;
  const recent = countSince(leads, 30);

  const query = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...filters, ...extra });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    const s = p.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  return (
    <>
      <header className="sticky top-0 z-20 bg-[#0B0C0E] text-[#F5F3EE]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo />
            <span className="hidden sm:inline text-[13px] uppercase tracking-[0.14em] text-[#EFBF04] font-semibold">Espace admin</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {data && <span className="hidden md:inline text-[13px] text-[#F5F3EE]/60">Connecté : {data.user}</span>}
            <Link href="/admin/mot-de-passe" className="text-[13px] underline underline-offset-2 text-[#F5F3EE]/80 px-2 min-h-11 inline-flex items-center">
              Mot de passe
            </Link>
            <form method="post" action="/api/admin/logout">
              <button type="submit" className="text-[13px] rounded-full border border-white/20 px-4 min-h-11 hover:bg-white/10">
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {failed && <Notice tone="error">Les données n&apos;ont pas pu être chargées. Rechargez la page dans un instant.</Notice>}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Leads et diagnostics</h1>
            <p className="mt-1 text-[14px] text-[#5B5E66]">Lecture seule. Les données viennent du Radar Digital et du formulaire de contact du site.</p>
          </div>
          <a href="/api/admin/export" className={primaryButton}>
            Télécharger en Excel
          </a>
        </div>

        {/* Indicateurs */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Kpi label="Leads au total" value={leads.length} />
          <Kpi label="Diagnostics Radar" value={radarCount} />
          <Kpi label="Messages de contact" value={leads.length - radarCount} />
          <Kpi label="Leads sur 30 jours" value={recent} />
        </div>

        {selected && <LeadDetail lead={selected} closeHref={query({})} />}

        {/* Synthèse par secteur */}
        <section className="mt-12">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em]">Radar par secteur</h2>
          <p className="mt-1 text-[14px] text-[#5B5E66]">
            Moyenne des scores (sur 100) des diagnostics de chaque secteur. Une moyenne n&apos;est indicative qu&apos;à partir d&apos;une vingtaine de
            diagnostics.
          </p>
          {all.n === 0 ? (
            <p className="mt-6 text-[15px]">Aucun diagnostic pour le moment.</p>
          ) : (
            <div className="mt-6 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[all, ...sectors].map((s) => (
                <SectorCard key={s.id} s={s} href={s.id === "tous" ? query({ secteur: "" }) : query({ secteur: s.id })} />
              ))}
            </div>
          )}
        </section>

        {/* Liste des leads */}
        <section className="mt-12" id="leads">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em]">Leads</h2>
          <form method="get" action="/admin#leads" className="mt-4 flex flex-wrap gap-3 items-end">
            <label className="text-[13px]">
              <span className="block mb-1 text-[#5B5E66]">Secteur</span>
              <select name="secteur" defaultValue={filters.secteur} className="rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px]">
                <option value="">Tous</option>
                {SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[13px]">
              <span className="block mb-1 text-[#5B5E66]">Source</span>
              <select name="source" defaultValue={filters.source} className="rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px]">
                <option value="">Toutes</option>
                <option value="radar">Radar</option>
                <option value="contact">Contact</option>
              </select>
            </label>
            <label className="text-[13px] flex-1 min-w-[200px]">
              <span className="block mb-1 text-[#5B5E66]">Recherche (nom, e-mail, téléphone…)</span>
              <input name="q" defaultValue={filters.q} className="w-full rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px]" />
            </label>
            <button type="submit" className={ghostButton}>
              Filtrer
            </button>
            {(filters.secteur || filters.source || filters.q) && (
              <Link href="/admin#leads" className="text-[14px] underline underline-offset-2 min-h-11 inline-flex items-center">
                Effacer
              </Link>
            )}
          </form>

          <p className="mt-4 text-[13px] text-[#5B5E66]">
            {visible.length} lead{visible.length > 1 ? "s" : ""} affiché{visible.length > 1 ? "s" : ""}. Cliquez sur un nom pour voir le détail.
          </p>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-[#E4E0D6] bg-white">
            <table className="w-full text-[14px] min-w-[900px]">
              <thead className="text-left text-[12px] uppercase tracking-[0.06em] text-[#5B5E66] bg-[#FBFAF7]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Nom</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Secteur · taille</th>
                  <th className="px-4 py-3 font-semibold text-right">Score</th>
                  {AXES.map((a) => (
                    <th key={a.id} className="px-2 py-3 font-semibold text-right" title={a.name}>
                      {a.short}
                    </th>
                  ))}
                  <th className="px-4 py-3 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l) => (
                  <tr key={l.id} className={`border-t border-[#EFECE4] align-top ${selected?.id === l.id ? "bg-[#FEF6E0]" : ""}`}>
                    <td className="px-4 py-3 whitespace-nowrap text-[#5B5E66]">{formatDate(l.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link href={query({ lead: l.id })} className="font-semibold underline-offset-2 hover:underline">
                        {l.name}
                      </Link>
                      <span className="block text-[12px] text-[#5B5E66]">
                        {l.source === "radar" ? "Radar" : "Contact"}
                        {l.role ? ` · ${l.role}` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a href={`mailto:${l.email}`} className="block hover:underline">
                        {l.email}
                      </a>
                      {l.phone && (
                        <a href={`tel:${l.phone}`} className="block text-[#5B5E66] hover:underline">
                          {l.phone}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {sectorLabel(l.sector_id) || <span className="text-[#5B5E66]">-</span>}
                      {l.size_id && <span className="block text-[12px] text-[#5B5E66]">{sizeLabel(l.size_id)}</span>}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {l.global_score !== null ? (
                        <>
                          <strong className="tabular-nums">{Math.round(Number(l.global_score))}</strong>
                          <span className="block text-[12px] text-[#8A6D00]">{levelLabel(l.global_level)}</span>
                        </>
                      ) : (
                        <span className="text-[#5B5E66]">-</span>
                      )}
                    </td>
                    {AXES.map((a) => {
                      const v = l.axis_scores?.[a.id];
                      return (
                        <td key={a.id} className="px-2 py-3 text-right tabular-nums text-[#5B5E66]">
                          {typeof v === "number" ? Math.round(v) : "-"}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 whitespace-nowrap">{STATUS_LABELS[l.status] ?? l.status}</td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={6 + AXES.length} className="px-4 py-8 text-center text-[#5B5E66]">
                      Aucun lead ne correspond à ces filtres.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white border border-[#E4E0D6] p-5">
      <p className="text-[13px] text-[#5B5E66]">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums tracking-[-0.03em]">{value}</p>
    </div>
  );
}

function SectorCard({ s, href }: { s: SectorSynthesis; href: string }) {
  const max = Math.max(1, ...s.levels);
  return (
    <article className={`rounded-2xl border p-5 ${s.id === "tous" ? "bg-[#0B0C0E] text-[#F5F3EE] border-[#0B0C0E]" : "bg-white border-[#E4E0D6]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold leading-snug">{s.label}</h3>
          <p className={`text-[13px] ${s.id === "tous" ? "text-[#F5F3EE]/60" : "text-[#5B5E66]"}`}>
            {s.n} diagnostic{s.n > 1 ? "s" : ""}
            {s.n < 20 && " · indicatif"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold tabular-nums leading-none text-[#EFBF04]">{s.globalMean !== null ? Math.round(s.globalMean) : "-"}</p>
          <p className={`text-[12px] mt-1 ${s.id === "tous" ? "text-[#F5F3EE]/60" : "text-[#5B5E66]"}`}>
            moyenne · médiane {s.globalMedian !== null ? Math.round(s.globalMedian) : "-"}
          </p>
        </div>
      </div>
      <div className="mt-2 max-w-[320px] mx-auto">
        <RadarChart
          data={s.axes.map((a) => ({ label: a.short, score: a.mean ?? 0 }))}
          tone={s.id === "tous" ? "dark" : "light"}
          size={360}
          animate={false}
          title={`Radar moyen : ${s.label}`}
        />
      </div>
      <div className="mt-2" aria-label="Répartition par niveau de maturité">
        <div className="flex items-end gap-1.5 h-10">
          {s.levels.map((c, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full" title={`${LEVEL_NAMES[i]} : ${c}`}>
              <div className="rounded-sm bg-[#EFBF04]" style={{ height: `${(c / max) * 100}%`, minHeight: c ? 3 : 0 }} />
            </div>
          ))}
        </div>
        <div className={`mt-1 flex gap-1.5 text-[10px] ${s.id === "tous" ? "text-[#F5F3EE]/55" : "text-[#5B5E66]"}`}>
          {s.levels.map((c, i) => (
            <span key={i} className="flex-1 text-center truncate">
              {LEVEL_NAMES[i]} ({c})
            </span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[13px]">
        <Link href={`${href}#leads`} className={`underline underline-offset-2 ${s.id === "tous" ? "text-[#EFBF04]" : ""}`}>
          {s.id === "tous" ? "Voir tous les leads" : "Voir les leads de ce secteur"}
        </Link>
      </p>
    </article>
  );
}

function LeadDetail({ lead: l, closeHref }: { lead: Lead; closeHref: string }) {
  const roadmap = roadmapTitles(l.roadmap);
  const rows: [string, React.ReactNode][] = [
    ["Date", formatDate(l.created_at)],
    ["Source", l.source === "radar" ? "Radar Digital" : "Formulaire de contact"],
    ["E-mail", <a key="e" href={`mailto:${l.email}`} className="underline underline-offset-2">{l.email}</a>],
    ["Téléphone", l.phone ? <a key="t" href={`tel:${l.phone}`} className="underline underline-offset-2">{l.phone}</a> : "-"],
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
    <section className="mt-8 rounded-2xl border-2 border-[#EFBF04] bg-white p-6 sm:p-8" aria-labelledby="lead-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[#8A6D00]">Fiche lead</p>
          <h2 id="lead-title" className="mt-1 text-2xl font-bold tracking-[-0.02em]">
            {l.name}
          </h2>
        </div>
        <Link href={closeHref} className={ghostButton}>
          Fermer
        </Link>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1fr_1fr] gap-8">
        <div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14px]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[#5B5E66]">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {(l.subject || l.message) && (
            <div className="mt-6">
              <h3 className="text-[15px] font-semibold">{l.subject || "Message"}</h3>
              <p className="mt-2 text-[14px] whitespace-pre-wrap rounded-xl bg-[#F7F5F0] p-4">{l.message}</p>
            </div>
          )}
          {roadmap.length > 0 && (
            <div className="mt-6">
              <h3 className="text-[15px] font-semibold">Feuille de route proposée</h3>
              <ol className="mt-2 list-decimal pl-5 text-[14px] space-y-1">
                {roadmap.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {l.source === "radar" && l.global_score !== null && (
          <div>
            <p className="text-[14px]">
              Score global : <strong className="text-xl tabular-nums">{Math.round(Number(l.global_score))}/100</strong> · {levelLabel(l.global_level)}
            </p>
            <div className="max-w-[340px] mx-auto">
              <RadarChart
                data={AXES.map((a) => ({ label: a.short, score: Number(l.axis_scores?.[a.id] ?? 0) }))}
                tone="light"
                size={360}
                animate={false}
                title={`Radar de ${l.name}`}
              />
            </div>
            {l.answers && (
              <div className="mt-2">
                <h3 className="text-[15px] font-semibold">Réponses (niveau 1 à 5)</h3>
                {AXES.map((a) => (
                  <div key={a.id} className="mt-3">
                    <p className="text-[12px] uppercase tracking-[0.08em] text-[#5B5E66]">{a.name}</p>
                    <ul className="mt-1 space-y-1">
                      {QUESTIONS.filter((q) => q.axis === a.id).map((q) => {
                        const level = l.answers?.[q.id];
                        return (
                          <li key={q.id} className="flex items-center justify-between gap-3 text-[14px]">
                            <span>{q.criterion}</span>
                            <span className="flex gap-1 shrink-0" aria-label={level ? `Niveau ${level} sur 5` : "Sans réponse"}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <span key={n} className="w-2.5 h-2.5 rounded-full" style={{ background: level && n <= level ? "#16171A" : "#E4E0D6" }} />
                              ))}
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
        )}
      </div>
    </section>
  );
}
