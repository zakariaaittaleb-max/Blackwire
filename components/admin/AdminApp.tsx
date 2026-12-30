"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COMPANY_SIZES, SECTORS, type AxisId } from "@/lib/radar/framework";
import { STATUS_LABELS, type DashboardData, type Lead, type NotificationSettings, type SectorReference } from "@/lib/admin/data";
import { EMPTY_FILTERS, applyFilters, type Filters } from "@/lib/admin/stats";
import DashboardView from "./DashboardView";
import LeadsGrid from "./LeadsGrid";
import LeadDrawer from "./LeadDrawer";
import NotificationsView from "./NotificationsView";
import ReferencesView from "./ReferencesView";

type Tab = "tableau" | "leads" | "reperes" | "alertes";
const TABS: { id: Tab; label: string }[] = [
  { id: "tableau", label: "Tableau de bord" },
  { id: "leads", label: "Base des leads" },
  { id: "reperes", label: "Repères secteurs" },
  { id: "alertes", label: "Alertes" },
];

export interface AdminActions {
  /** Exclut ou réintègre des leads dans les statistiques (mise à jour immédiate, puis enregistrement). */
  setExcluded: (ids: string[], excluded: boolean) => Promise<void>;
  saveReference: (sectorId: string, values: Record<AxisId, number>, source: string) => Promise<boolean>;
  /** Supprime définitivement des leads (la confirmation est demandée par l'appelant). */
  deleteLeads: (ids: string[]) => Promise<boolean>;
  /** Change le statut de leads (mise à jour immédiate, annulée si l'enregistrement échoue). */
  setStatus: (ids: string[], status: string) => Promise<void>;
  /** Enregistre les alertes de nouveau lead ; renvoie les réglages enregistrés, ou null en cas d'échec. */
  saveNotifications: (settings: NotificationSettings) => Promise<NotificationSettings | null>;
  /** Envoie une alerte de test avec les réglages enregistrés. */
  testNotifications: () => Promise<void>;
  openLead: (id: string) => void;
}

export default function AdminApp({ initial }: { initial: DashboardData }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("tableau");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [excluded, setExcludedState] = useState<Set<string>>(() => new Set(initial.excluded));
  const excludedRef = useRef(excluded);
  const [leads, setLeads] = useState<Lead[]>(initial.leads);
  const [references, setReferences] = useState<SectorReference[]>(initial.references);
  const [notifications, setNotifications] = useState<NotificationSettings | null>(initial.notifications);
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // L'onglet suit l'adresse (#leads, #reperes) : on peut le mettre en favori ou revenir en arrière.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as Tab;
      setTab(TABS.some((t) => t.id === h) ? h : "tableau");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const notify = useCallback((tone: "ok" | "error", text: string) => {
    setToast({ tone, text });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const sessionExpired = useCallback(() => {
    router.replace("/admin/login?expire=1");
  }, [router]);

  const actions: AdminActions = useMemo(
    () => ({
      setExcluded: async (ids, value) => {
        if (!ids.length) return;
        const previous = excludedRef.current;
        const next = new Set(previous);
        for (const id of ids) {
          if (value) next.add(id);
          else next.delete(id);
        }
        excludedRef.current = next;
        setExcludedState(next);
        const res = await fetch("/api/admin/exclusions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids, excluded: value }),
        }).catch(() => null);
        if (res?.status === 401) return sessionExpired();
        if (!res?.ok) {
          excludedRef.current = previous;
          setExcludedState(previous);
          notify("error", "La modification n'a pas pu être enregistrée. Réessayez.");
          return;
        }
        notify("ok", `${ids.length} lead${ids.length > 1 ? "s" : ""} ${value ? "exclu" : "réintégré"}${ids.length > 1 ? "s" : ""} ${value ? "des" : "dans les"} statistiques.`);
      },
      saveReference: async (sectorId, values, source) => {
        const res = await fetch("/api/admin/reference", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sector: sectorId, values, source }),
        }).catch(() => null);
        if (res?.status === 401) {
          sessionExpired();
          return false;
        }
        if (!res?.ok) {
          const msg = (await res?.json().catch(() => null))?.error;
          notify("error", msg || "Le repère n'a pas pu être enregistré.");
          return false;
        }
        setReferences((cur) => {
          const updated = { sector_id: sectorId, ...values, source, updated_at: new Date().toISOString(), updated_by: initial.user };
          return cur.some((r) => r.sector_id === sectorId) ? cur.map((r) => (r.sector_id === sectorId ? updated : r)) : [...cur, updated];
        });
        notify("ok", "Repère enregistré.");
        return true;
      },
      saveNotifications: async (settings) => {
        const res = await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }).catch(() => null);
        if (res?.status === 401) {
          sessionExpired();
          return null;
        }
        const data = await res?.json().catch(() => null);
        if (!res?.ok || !data?.settings) {
          notify("error", data?.error || "Les alertes n'ont pas pu être enregistrées.");
          return null;
        }
        setNotifications(data.settings as NotificationSettings);
        notify("ok", "Alertes enregistrées.");
        return data.settings as NotificationSettings;
      },
      testNotifications: async () => {
        const res = await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "test" }),
        }).catch(() => null);
        if (res?.status === 401) return sessionExpired();
        if (!res?.ok) {
          const msg = (await res?.json().catch(() => null))?.error;
          notify("error", msg || "L'alerte de test n'est pas partie.");
          return;
        }
        notify("ok", "Alerte de test envoyée : vérifiez votre téléphone et votre boîte mail.");
      },
      deleteLeads: async (ids) => {
        if (!ids.length) return false;
        const res = await fetch("/api/admin/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete", ids }),
        }).catch(() => null);
        if (res?.status === 401) {
          sessionExpired();
          return false;
        }
        if (!res?.ok) {
          notify("error", "La suppression n'a pas pu être enregistrée. Réessayez.");
          return false;
        }
        const gone = new Set(ids);
        setLeads((cur) => cur.filter((l) => !gone.has(l.id)));
        setOpenId((cur) => (cur && gone.has(cur) ? null : cur));
        notify("ok", `${ids.length} lead${ids.length > 1 ? "s" : ""} supprimé${ids.length > 1 ? "s" : ""}.`);
        return true;
      },
      setStatus: async (ids, status) => {
        if (!ids.length) return;
        const target = new Set(ids);
        let previous: Lead[] = [];
        setLeads((cur) => {
          previous = cur;
          return cur.map((l) => (target.has(l.id) ? { ...l, status } : l));
        });
        const res = await fetch("/api/admin/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "status", ids, status }),
        }).catch(() => null);
        if (res?.status === 401) return sessionExpired();
        if (!res?.ok) {
          setLeads(previous);
          notify("error", "Le statut n'a pas pu être enregistré. Réessayez.");
          return;
        }
        notify("ok", `Statut « ${STATUS_LABELS[status] ?? status} » appliqué à ${ids.length} lead${ids.length > 1 ? "s" : ""}.`);
      },
      openLead: (id) => setOpenId(id),
    }),
    [initial.user, notify, sessionExpired],
  );

  const onGridError = useCallback((t: string) => notify("error", t), [notify]);
  const closeLead = useCallback(() => setOpenId(null), []);
  const filtered = useMemo(() => applyFilters(leads, filters), [leads, filters]);
  const openLead = openId ? leads.find((l) => l.id === openId) : undefined;

  return (
    <>
      <nav className="border-b border-[#E4E0D6] bg-white sticky top-16 z-10" aria-label="Sections de l'admin">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`px-4 min-h-12 inline-flex items-center text-[14px] font-semibold border-b-2 whitespace-nowrap ${
                tab === t.id ? "border-[#EFBF04] text-[#16171A]" : "border-transparent text-[#5B5E66] hover:text-[#16171A]"
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-5 sm:px-8 py-6 sm:py-8">
        {(tab === "tableau" || tab === "leads") && <FilterBar filters={filters} onChange={setFilters} total={leads.length} shown={filtered.length} />}

        {tab === "tableau" && <DashboardView leads={filtered} excluded={excluded} references={references} actions={actions} />}
        {tab === "leads" && <LeadsGrid leads={filtered} excluded={excluded} actions={actions} onError={onGridError} />}
        {tab === "reperes" && <ReferencesView references={references} leads={leads} excluded={excluded} actions={actions} />}
        {tab === "alertes" && <NotificationsView saved={notifications} actions={actions} />}
      </main>

      {openLead && <LeadDrawer lead={openLead} excluded={excluded.has(openLead.id)} actions={actions} onClose={closeLead} />}

      <div aria-live="polite" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50">
        {toast && (
          <p className={`rounded-full px-5 py-3 text-[14px] shadow-lg ${toast.tone === "ok" ? "bg-[#16171A] text-white" : "bg-[#B42318] text-white"}`}>{toast.text}</p>
        )}
      </div>
    </>
  );
}

/* ───────────────────────── Filtres communs ───────────────────────── */

const PERIODS: { id: string; label: string; days: number | null }[] = [
  { id: "tout", label: "Toute la période", days: null },
  { id: "7", label: "7 derniers jours", days: 7 },
  { id: "30", label: "30 derniers jours", days: 30 },
  { id: "90", label: "90 derniers jours", days: 90 },
  { id: "365", label: "12 derniers mois", days: 365 },
];

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
/** Premier jour (inclus) d'une période glissante de `days` jours se terminant aujourd'hui. */
const periodStart = (days: number) => isoDay(new Date(Date.now() - (days - 1) * 86400000));

function FilterBar({ filters, onChange, total, shown }: { filters: Filters; onChange: (f: Filters) => void; total: number; shown: number }) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const period = (() => {
    if (!filters.from && !filters.to) return "tout";
    if (filters.to) return "perso";
    const match = PERIODS.find((p) => p.days !== null && filters.from === periodStart(p.days));
    return match?.id ?? "perso";
  })();
  const active = filters.from || filters.to || filters.sectors.length || filters.sizes.length || filters.sources.length || filters.statuses.length;

  return (
    <div className="mb-6 rounded-2xl bg-white border border-[#E4E0D6] p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-[12px] text-[#5B5E66]">
          <span className="block mb-1">Période</span>
          <select
            value={period}
            onChange={(e) => {
              const p = PERIODS.find((x) => x.id === e.target.value);
              if (e.target.value === "perso") set({ from: filters.from || periodStart(30), to: isoDay(new Date()) });
              else set({ from: p?.days ? periodStart(p.days) : "", to: "" });
            }}
            className="rounded-xl border border-[#E4E0D6] bg-white px-3 min-h-11 text-[14px] text-[#16171A]"
          >
            {PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
            <option value="perso">Dates personnalisées</option>
          </select>
        </label>
        {period === "perso" && (
          <>
            <label className="text-[12px] text-[#5B5E66]">
              <span className="block mb-1">Du</span>
              <input type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} className="rounded-xl border border-[#E4E0D6] px-3 min-h-11 text-[14px] text-[#16171A]" />
            </label>
            <label className="text-[12px] text-[#5B5E66]">
              <span className="block mb-1">Au</span>
              <input type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} className="rounded-xl border border-[#E4E0D6] px-3 min-h-11 text-[14px] text-[#16171A]" />
            </label>
          </>
        )}
        <MultiSelect label="Secteur" options={SECTORS.map((s) => ({ value: s.id, label: s.label }))} values={filters.sectors} onChange={(v) => set({ sectors: v })} />
        <MultiSelect label="Taille" options={COMPANY_SIZES.map((s) => ({ value: s.id, label: s.label }))} values={filters.sizes} onChange={(v) => set({ sizes: v })} />
        <MultiSelect
          label="Source"
          options={[
            { value: "radar", label: "Radar" },
            { value: "contact", label: "Contact" },
          ]}
          values={filters.sources}
          onChange={(v) => set({ sources: v })}
        />
        <MultiSelect label="Statut" options={Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))} values={filters.statuses} onChange={(v) => set({ statuses: v })} />
        {active ? (
          <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className="text-[14px] underline underline-offset-2 min-h-11 px-1">
            Tout effacer
          </button>
        ) : null}
        <p className="ml-auto text-[13px] text-[#5B5E66] self-center">
          {shown === total ? `${total} leads` : `${shown} leads sur ${total}`}
        </p>
      </div>
    </div>
  );
}

export function MultiSelect({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  values: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const summary = !values.length ? "Tous" : values.length === 1 ? options.find((o) => o.value === values[0])?.label ?? "1 choix" : `${values.length} choix`;
  return (
    <div className="relative text-[12px] text-[#5B5E66]" ref={ref}>
      <span className="block mb-1">{label}</span>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`rounded-xl border px-3 min-h-11 text-[14px] text-left min-w-[140px] max-w-[220px] truncate ${values.length ? "border-[#16171A] bg-[#FEF6E0] text-[#16171A]" : "border-[#E4E0D6] bg-white text-[#16171A]"}`}
      >
        {summary} <span aria-hidden>▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-64 rounded-xl border border-[#E4E0D6] bg-white shadow-xl p-2">
          {options.map((o) => (
            <label key={o.value} className="flex items-center gap-2 px-2 min-h-10 rounded-lg hover:bg-[#F7F5F0] text-[14px] text-[#16171A] cursor-pointer">
              <input
                type="checkbox"
                checked={values.includes(o.value)}
                onChange={(e) => onChange(e.target.checked ? [...values, o.value] : values.filter((v) => v !== o.value))}
                className="w-4 h-4 accent-[#16171A]"
              />
              {o.label}
            </label>
          ))}
          {values.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="mt-1 w-full text-left px-2 min-h-9 text-[13px] underline underline-offset-2 text-[#16171A]">
              Effacer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
