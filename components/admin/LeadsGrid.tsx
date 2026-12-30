"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATUS_LABELS, type Lead } from "@/lib/admin/data";
import {
  COLUMNS,
  COLUMN_BY_ID,
  cellText,
  compareValues,
  isActiveFilter,
  matchesFilter,
  type Column,
  type ColumnFilter,
} from "@/lib/admin/columns";
import type { AdminActions } from "./AdminApp";

const STORAGE_KEY = "bw-admin-grid-v1";
const MIN_WIDTH = 60;

interface Layout {
  order: string[];
  widths: Record<string, number>;
  hidden: string[];
  pageSize: number;
  sort: { id: string; dir: "asc" | "desc" } | null;
}

const DEFAULT_LAYOUT: Layout = {
  order: COLUMNS.map((c) => c.id),
  widths: {},
  hidden: COLUMNS.filter((c) => c.hidden).map((c) => c.id),
  pageSize: 50,
  sort: { id: "created_at", dir: "desc" },
};

/** Disposition enregistrée, complétée des colonnes ajoutées depuis (et purgée des colonnes disparues). */
function loadLayout(): Layout {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Layout> | null;
    if (!raw) return DEFAULT_LAYOUT;
    const known = (raw.order ?? []).filter((id) => COLUMN_BY_ID.has(id));
    const added = COLUMNS.filter((c) => !known.includes(c.id));
    return {
      order: [...known, ...added.map((c) => c.id)],
      widths: raw.widths ?? {},
      hidden: [...(raw.hidden ?? []).filter((id) => COLUMN_BY_ID.has(id)), ...added.filter((c) => c.hidden).map((c) => c.id)],
      pageSize: [25, 50, 100, 200].includes(raw.pageSize ?? 0) ? raw.pageSize! : 50,
      sort: raw.sort && COLUMN_BY_ID.has(raw.sort.id) ? raw.sort : DEFAULT_LAYOUT.sort,
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

function popoverPosition(anchor: HTMLElement): { left: number; top: number } {
  const r = anchor.getBoundingClientRect();
  return { left: Math.max(8, Math.min(r.left - 220, window.innerWidth - 272)), top: r.bottom + 4 };
}

function emptyFilter(col: Column): ColumnFilter {
  switch (col.type) {
    case "text":
      return { type: "text", contains: "" };
    case "number":
      return { type: "number", min: "", max: "" };
    case "date":
      return { type: "date", from: "", to: "" };
    case "enum":
      return { type: "enum", values: [] };
  }
}

export default function LeadsGrid({
  leads,
  excluded,
  actions,
  onError,
}: {
  leads: Lead[];
  excluded: ReadonlySet<string>;
  actions: AdminActions;
  onError: (text: string) => void;
}) {
  const router = useRouter();
  // La grille ne s'affiche que dans le navigateur (onglet choisi après chargement) : le stockage local y est lisible.
  const [layout, setLayout] = useState<Layout>(() => (typeof window === "undefined" ? DEFAULT_LAYOUT : loadLayout()));
  const [filters, setFilters] = useState<Record<string, ColumnFilter>>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Position du menu de filtre : en position fixe pour ne pas être coupé par le défilement de la grille.
  const [openFilter, setOpenFilter] = useState<{ id: string; anchor: HTMLElement; left: number; top: number } | null>(null);
  const closeFilter = useCallback(() => setOpenFilter(null), []);
  const [columnsMenu, setColumnsMenu] = useState(false);
  const closeColumns = useCallback(() => setColumnsMenu(false), []);
  const scroller = useRef<HTMLDivElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Le menu de filtre suit son en-tête quand la grille ou la page défile.
  const filterAnchor = openFilter?.anchor;
  useEffect(() => {
    if (!filterAnchor) return;
    const follow = () => setOpenFilter((o) => (o ? { ...o, ...popoverPosition(o.anchor) } : o));
    const el = scroller.current;
    el?.addEventListener("scroll", follow);
    window.addEventListener("scroll", follow);
    window.addEventListener("resize", follow);
    return () => {
      el?.removeEventListener("scroll", follow);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, [filterAnchor]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [layout]);

  const ctx = useMemo(() => ({ excluded }), [excluded]);
  const visibleCols = layout.order.filter((id) => !layout.hidden.includes(id)).map((id) => COLUMN_BY_ID.get(id)!);
  const width = (c: Column) => layout.widths[c.id] ?? c.width;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let out = leads.filter((l) => {
      if (q && !COLUMNS.some((c) => !c.hidden && cellText(c, l, ctx).toLowerCase().includes(q))) return false;
      for (const [id, f] of Object.entries(filters)) {
        const col = COLUMN_BY_ID.get(id);
        if (col && isActiveFilter(f) && !matchesFilter(col, l, f, ctx)) return false;
      }
      return true;
    });
    if (layout.sort) {
      const col = COLUMN_BY_ID.get(layout.sort.id)!;
      const dir = layout.sort.dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {
        const va = col.value(a, ctx);
        const vb = col.value(b, ctx);
        if (va === null || va === "") return vb === null || vb === "" ? 0 : 1;
        if (vb === null || vb === "") return -1;
        return compareValues(va, vb) * dir;
      });
    }
    return out;
  }, [leads, search, filters, layout.sort, ctx]);

  const pages = Math.max(1, Math.ceil(rows.length / layout.pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = rows.slice(current * layout.pageSize, (current + 1) * layout.pageSize);
  const activeFilters = Object.entries(filters).filter(([, f]) => isActiveFilter(f)).length;
  const selectedIds = [...selected].filter((id) => leads.some((l) => l.id === id));
  const allPageSelected = pageRows.length > 0 && pageRows.every((l) => selected.has(l.id));

  const update = (patch: Partial<Layout>) => setLayout((l) => ({ ...l, ...patch }));
  const toggleSort = (id: string) => {
    const s = layout.sort;
    update({ sort: s?.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : null });
  };
  const move = (id: string, target: string) => {
    if (id === target) return;
    const order = layout.order.filter((x) => x !== id);
    order.splice(order.indexOf(target), 0, id);
    update({ order });
  };
  const shift = (id: string, delta: number) => {
    const visible = layout.order.filter((x) => !layout.hidden.includes(x));
    const i = visible.indexOf(id);
    const target = visible[i + delta];
    if (!target) return;
    const order = [...layout.order];
    const a = order.indexOf(id);
    const b = order.indexOf(target);
    [order[a], order[b]] = [order[b], order[a]];
    update({ order });
  };

  // Redimensionnement : on suit le pointeur depuis la poignée du bord droit de l'en-tête.
  const startResize = (e: React.PointerEvent, col: Column) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = width(col);
    const onMove = (ev: PointerEvent) => setLayout((l) => ({ ...l, widths: { ...l.widths, [col.id]: Math.max(MIN_WIDTH, Math.round(startW + ev.clientX - startX)) } }));
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
    };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
  const resizeByKey = (e: React.KeyboardEvent, col: Column) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const w = Math.max(MIN_WIDTH, width(col) + (e.key === "ArrowRight" ? 20 : -20));
    update({ widths: { ...layout.widths, [col.id]: w } });
  };

  const exportView = async (ids: string[]) => {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columns: visibleCols.map((c) => c.id), ids }),
      });
      if (res.status === 401) {
        router.replace("/admin/login?expire=1");
        return;
      }
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `blackwire-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      onError("L'export n'a pas pu être généré. Réessayez.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <section aria-label="Base des leads">
      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <label className="flex-1 min-w-[220px]">
          <span className="sr-only">Rechercher dans les leads</span>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Rechercher (nom, e-mail, téléphone, secteur…)"
            className="w-full rounded-xl border border-[#E4E0D6] bg-white px-4 min-h-11 text-[14px]"
          />
        </label>
        <div className="relative">
          <button type="button" aria-expanded={columnsMenu} onClick={() => setColumnsMenu((o) => !o)} className="rounded-full border border-[#E4E0D6] bg-white px-4 min-h-11 text-[14px] font-medium">
            Colonnes ({visibleCols.length}/{COLUMNS.length})
          </button>
          {columnsMenu && <ColumnsMenu layout={layout} update={update} shift={shift} onClose={closeColumns} />}
        </div>
        {activeFilters > 0 && (
          <button type="button" onClick={() => setFilters({})} className="rounded-full border border-[#16171A] bg-[#FEF6E0] px-4 min-h-11 text-[14px] font-medium">
            Effacer {activeFilters} filtre{activeFilters > 1 ? "s" : ""} de colonne
          </button>
        )}
        <button type="button" disabled={exporting || !rows.length} onClick={() => exportView(rows.map((l) => l.id))} className="rounded-full bg-[#EFBF04] px-5 min-h-11 text-[14px] font-semibold disabled:opacity-50">
          {exporting ? "Export…" : `Exporter la vue en Excel (${rows.length})`}
        </button>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3 rounded-xl bg-[#16171A] text-white px-4 py-2" role="region" aria-label="Actions sur la sélection">
          <span className="text-[14px] mr-2">
            {selectedIds.length} sélectionné{selectedIds.length > 1 ? "s" : ""}
          </span>
          <button type="button" onClick={() => actions.setExcluded(selectedIds, true)} className="rounded-full border border-white/30 px-4 min-h-10 text-[13px]">
            Exclure des stats
          </button>
          <button type="button" onClick={() => actions.setExcluded(selectedIds, false)} className="rounded-full border border-white/30 px-4 min-h-10 text-[13px]">
            Réintégrer dans les stats
          </button>
          <button type="button" disabled={exporting} onClick={() => exportView(rows.filter((l) => selected.has(l.id)).map((l) => l.id))} className="rounded-full border border-white/30 px-4 min-h-10 text-[13px]">
            Exporter la sélection
          </button>
          <label className="sr-only" htmlFor="bulk-status">Changer le statut de la sélection</label>
          <select
            id="bulk-status"
            value=""
            onChange={(e) => e.target.value && actions.setStatus(selectedIds, e.target.value)}
            className="rounded-full border border-white/30 bg-transparent px-3 min-h-10 text-[13px] text-white"
          >
            <option value="" className="text-[#16171A]">Changer le statut…</option>
            {Object.entries(STATUS_LABELS).map(([id, label]) => (
              <option key={id} value={id} className="text-[#16171A]">{label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={async () => {
              const n = selectedIds.length;
              if (!window.confirm(`Supprimer définitivement ${n} lead${n > 1 ? "s" : ""} ? Cette action est irréversible. Pensez à exporter d'abord si besoin.`)) return;
              if (await actions.deleteLeads(selectedIds)) setSelected(new Set());
            }}
            className="rounded-full border border-[#F1B8B0] bg-[#B42318] px-4 min-h-10 text-[13px] font-semibold"
          >
            Supprimer
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto underline underline-offset-2 text-[13px] min-h-10 px-2">
            Désélectionner
          </button>
        </div>
      )}

      {/* Grille */}
      <div ref={scroller} className="rounded-2xl border border-[#E4E0D6] bg-white overflow-auto max-h-[70vh]">
        <table className="text-[13px] border-separate" style={{ borderSpacing: 0, tableLayout: "fixed", width: 44 + visibleCols.reduce((s, c) => s + width(c), 0) }}>
          <colgroup>
            <col style={{ width: 44 }} />
            {visibleCols.map((c) => (
              <col key={c.id} style={{ width: width(c) }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-[5]">
            <tr>
              <th className="sticky left-0 z-[6] bg-[#FBFAF7] border-b border-[#E4E0D6] px-3">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-[#16171A]"
                  checked={allPageSelected}
                  onChange={(e) => {
                    const next = new Set(selected);
                    for (const l of pageRows) {
                      if (e.target.checked) next.add(l.id);
                      else next.delete(l.id);
                    }
                    setSelected(next);
                  }}
                  aria-label="Sélectionner les leads de la page"
                />
              </th>
              {visibleCols.map((c) => {
                const sorted = layout.sort?.id === c.id ? layout.sort.dir : null;
                const filtered = isActiveFilter(filters[c.id]);
                return (
                  <th
                    key={c.id}
                    draggable
                    onDragStart={(e) => {
                      setDragId(c.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      setDropId(c.id);
                    }}
                    onDragLeave={() => setDropId((d) => (d === c.id ? null : d))}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragId) move(dragId, c.id);
                      setDragId(null);
                      setDropId(null);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setDropId(null);
                    }}
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                    className={`relative bg-[#FBFAF7] border-b border-[#E4E0D6] text-left font-semibold text-[#5B5E66] select-none cursor-grab ${dropId === c.id && dragId !== c.id ? "shadow-[inset_3px_0_0_#EFBF04]" : ""} ${dragId === c.id ? "opacity-50" : ""}`}
                    title="Glissez pour déplacer la colonne"
                  >
                    <div className="flex items-center gap-1 pl-3 pr-4 min-h-11">
                      <button type="button" onClick={() => toggleSort(c.id)} className="flex-1 min-w-0 text-left truncate hover:text-[#16171A]" title={`Trier par ${c.label}`}>
                        {c.label}
                        <span aria-hidden className="ml-1 text-[#16171A]">
                          {sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : ""}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          const anchor = e.currentTarget;
                          setOpenFilter((o) => (o?.id === c.id ? null : { id: c.id, anchor, ...popoverPosition(anchor) }));
                        }}
                        aria-label={`Filtrer la colonne ${c.label}`}
                        aria-expanded={openFilter?.id === c.id}
                        className={`shrink-0 w-7 h-7 rounded-md inline-flex items-center justify-center ${filtered ? "bg-[#EFBF04] text-[#16171A]" : "hover:bg-[#EFECE4]"}`}
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                          <path d="M1 2h10L7 6.5V10L5 11V6.5z" fill="currentColor" />
                        </svg>
                      </button>
                    </div>
                    {openFilter?.id === c.id && (
                      <FilterPopover
                        col={c}
                        position={openFilter}
                        value={filters[c.id] ?? emptyFilter(c)}
                        onChange={(f) => {
                          setFilters((cur) => ({ ...cur, [c.id]: f }));
                          setPage(0);
                        }}
                        onClose={closeFilter}
                      />
                    )}
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Largeur de la colonne ${c.label} (flèches gauche et droite)`}
                      aria-valuenow={width(c)}
                      tabIndex={0}
                      onPointerDown={(e) => startResize(e, c)}
                      onKeyDown={(e) => resizeByKey(e, c)}
                      onDoubleClick={() => update({ widths: Object.fromEntries(Object.entries(layout.widths).filter(([k]) => k !== c.id)) })}
                      className="absolute right-0 top-0 h-full w-2.5 cursor-col-resize hover:bg-[#EFBF04]/60 focus:bg-[#EFBF04]/60 outline-none"
                      title="Glissez pour redimensionner (double-clic : largeur par défaut)"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((l) => {
              const isExcluded = excluded.has(l.id);
              return (
                <tr key={l.id} className={`group ${selected.has(l.id) ? "bg-[#FEF6E0]" : "hover:bg-[#FBFAF7]"} ${isExcluded ? "text-[#8A8C93]" : ""}`}>
                  <td className={`sticky left-0 z-[1] border-b border-[#F0EDE6] px-3 ${selected.has(l.id) ? "bg-[#FEF6E0]" : "bg-white group-hover:bg-[#FBFAF7]"}`}>
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-[#16171A]"
                      checked={selected.has(l.id)}
                      onChange={(e) => {
                        const next = new Set(selected);
                        if (e.target.checked) next.add(l.id);
                        else next.delete(l.id);
                        setSelected(next);
                      }}
                      aria-label={`Sélectionner ${l.name}`}
                    />
                  </td>
                  {visibleCols.map((c) => {
                    const text = cellText(c, l, ctx);
                    if (c.id === "name") {
                      return (
                        <td key={c.id} className="border-b border-[#F0EDE6] px-3 h-11 truncate">
                          <button type="button" onClick={() => actions.openLead(l.id)} className="font-semibold text-[#16171A] hover:underline underline-offset-2 truncate max-w-full text-left" title={`Ouvrir la fiche de ${l.name}`}>
                            {text}
                          </button>
                        </td>
                      );
                    }
                    if (c.id === "included" && c.value(l, ctx) !== null) {
                      return (
                        <td key={c.id} className="border-b border-[#F0EDE6] px-3 h-11">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" className="w-4 h-4 accent-[#16171A]" checked={!isExcluded} onChange={(e) => actions.setExcluded([l.id], !e.target.checked)} aria-label={`Inclure ${l.name} dans les statistiques`} />
                            <span className={isExcluded ? "text-[#B42318]" : ""}>{text}</span>
                          </label>
                        </td>
                      );
                    }
                    return (
                      <td key={c.id} className={`border-b border-[#F0EDE6] px-3 h-11 truncate ${c.type === "number" ? "text-right tabular-nums" : ""}`} title={text}>
                        {c.id === "email" && text ? (
                          <a href={`mailto:${text}`} className="hover:underline">
                            {text}
                          </a>
                        ) : c.id === "phone" && text ? (
                          <a href={`tel:${text}`} className="hover:underline">
                            {text}
                          </a>
                        ) : (
                          text
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={visibleCols.length + 1} className="px-4 py-10 text-center text-[#5B5E66] text-[14px]">
                  Aucun lead ne correspond aux filtres.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-[13px] text-[#5B5E66]">
        <span>
          {rows.length ? `${current * layout.pageSize + 1} à ${Math.min(rows.length, (current + 1) * layout.pageSize)} sur ${rows.length}` : "0 lead"}
          {" · "}glissez un en-tête pour déplacer une colonne, son bord droit pour la redimensionner.
        </span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            Lignes par page
            <select
              value={layout.pageSize}
              onChange={(e) => {
                update({ pageSize: Number(e.target.value) });
                setPage(0);
              }}
              className="rounded-lg border border-[#E4E0D6] bg-white px-2 min-h-10 text-[#16171A]"
            >
              {[25, 50, 100, 200].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded-full border border-[#E4E0D6] bg-white px-4 min-h-10 disabled:opacity-40 text-[#16171A]">
            Précédent
          </button>
          <span className="tabular-nums">
            {current + 1}/{pages}
          </span>
          <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded-full border border-[#E4E0D6] bg-white px-4 min-h-10 disabled:opacity-40 text-[#16171A]">
            Suivant
          </button>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Menus ───────────────────────── */

function useDismiss(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Un clic sur le bouton qui a ouvert le menu est laissé à ce bouton (il le referme lui-même).
    const click = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest?.('[aria-expanded="true"]')) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    // Le clic qui ouvre le menu ne doit pas le refermer aussitôt.
    const t = setTimeout(() => document.addEventListener("mousedown", click));
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", key);
    };
  }, [onClose]);
  return ref;
}

function ColumnsMenu({ layout, update, shift, onClose }: { layout: Layout; update: (p: Partial<Layout>) => void; shift: (id: string, d: number) => void; onClose: () => void }) {
  const ref = useDismiss(onClose);
  const groups = ["Lead", "Diagnostic", "Suivi", "Réponses"] as const;
  const toggle = (id: string, show: boolean) => update({ hidden: show ? layout.hidden.filter((h) => h !== id) : [...layout.hidden, id] });
  return (
    <div ref={ref} className="absolute right-0 z-30 mt-1 w-80 max-h-[70vh] overflow-y-auto rounded-xl border border-[#E4E0D6] bg-white shadow-xl p-3 text-[14px]">
      <div className="flex gap-2 mb-2">
        <button type="button" onClick={() => update({ hidden: [] })} className="text-[13px] rounded-full border border-[#E4E0D6] px-3 min-h-9">
          Tout afficher
        </button>
        <button type="button" onClick={() => update({ ...DEFAULT_LAYOUT, pageSize: layout.pageSize })} className="text-[13px] rounded-full border border-[#E4E0D6] px-3 min-h-9">
          Disposition par défaut
        </button>
      </div>
      <p className="text-[12px] text-[#5B5E66] mb-2">Ordre d&apos;affichage : utilisez les flèches, ou glissez les en-têtes dans la grille.</p>
      {groups.map((g) => {
        const ids = layout.order.filter((id) => COLUMN_BY_ID.get(id)!.group === g);
        return (
          <fieldset key={g} className="mb-2">
            <legend className="text-[11px] uppercase tracking-[0.08em] text-[#5B5E66] mt-2 mb-1">
              {g}
              {g === "Réponses" && (
                <button
                  type="button"
                  className="ml-2 normal-case tracking-normal underline underline-offset-2"
                  onClick={() => {
                    const allShown = ids.every((id) => !layout.hidden.includes(id));
                    update({ hidden: allShown ? [...new Set([...layout.hidden, ...ids])] : layout.hidden.filter((h) => !ids.includes(h)) });
                  }}
                >
                  tout basculer
                </button>
              )}
            </legend>
            {ids.map((id) => {
              const c = COLUMN_BY_ID.get(id)!;
              const shown = !layout.hidden.includes(id);
              return (
                <div key={id} className="flex items-center gap-2 min-h-9">
                  <label className="flex-1 flex items-center gap-2 cursor-pointer min-w-0">
                    <input type="checkbox" checked={shown} onChange={(e) => toggle(id, e.target.checked)} className="w-4 h-4 accent-[#16171A]" />
                    <span className="truncate">{c.label}</span>
                  </label>
                  {shown && (
                    <>
                      <button type="button" onClick={() => shift(id, -1)} aria-label={`Déplacer ${c.label} vers la gauche`} className="w-8 h-8 rounded-md hover:bg-[#F7F5F0]">
                        ←
                      </button>
                      <button type="button" onClick={() => shift(id, 1)} aria-label={`Déplacer ${c.label} vers la droite`} className="w-8 h-8 rounded-md hover:bg-[#F7F5F0]">
                        →
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </fieldset>
        );
      })}
    </div>
  );
}

function FilterPopover({
  col,
  position,
  value,
  onChange,
  onClose,
}: {
  col: Column;
  position: { left: number; top: number };
  value: ColumnFilter;
  onChange: (f: ColumnFilter) => void;
  onClose: () => void;
}) {
  const ref = useDismiss(onClose);
  const input = "w-full rounded-lg border border-[#E4E0D6] px-3 min-h-10 text-[14px] text-[#16171A] font-normal";
  return (
    <div
      ref={ref}
      draggable={false}
      onDragStart={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{ left: position.left, top: position.top }}
      className="fixed z-30 w-64 max-h-[60vh] overflow-y-auto rounded-xl border border-[#E4E0D6] bg-white shadow-xl p-3 text-[13px] font-normal cursor-default"
    >
      <p className="font-semibold text-[#16171A] mb-2">Filtrer : {col.label}</p>
      {value.type === "text" && (
        <input autoFocus className={input} placeholder="Contient…" value={value.contains} onChange={(e) => onChange({ type: "text", contains: e.target.value })} />
      )}
      {value.type === "number" && (
        <div className="flex gap-2">
          <input autoFocus type="number" className={input} placeholder="Min" value={value.min} onChange={(e) => onChange({ ...value, min: e.target.value })} />
          <input type="number" className={input} placeholder="Max" value={value.max} onChange={(e) => onChange({ ...value, max: e.target.value })} />
        </div>
      )}
      {value.type === "date" && (
        <div className="space-y-2">
          <label className="block text-[#5B5E66]">
            Du
            <input type="date" className={input} value={value.from} onChange={(e) => onChange({ ...value, from: e.target.value })} />
          </label>
          <label className="block text-[#5B5E66]">
            Au
            <input type="date" className={input} value={value.to} onChange={(e) => onChange({ ...value, to: e.target.value })} />
          </label>
        </div>
      )}
      {value.type === "enum" && (
        <div className="max-h-60 overflow-y-auto">
          {(col.options ?? []).map((o) => (
            <label key={o.value} className="flex items-center gap-2 min-h-9 cursor-pointer text-[#16171A]">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#16171A]"
                checked={value.values.includes(o.value)}
                onChange={(e) => onChange({ type: "enum", values: e.target.checked ? [...value.values, o.value] : value.values.filter((v) => v !== o.value) })}
              />
              {o.label}
            </label>
          ))}
          <label className="flex items-center gap-2 min-h-9 cursor-pointer text-[#5B5E66]">
            <input
              type="checkbox"
              className="w-4 h-4 accent-[#16171A]"
              checked={value.values.includes("")}
              onChange={(e) => onChange({ type: "enum", values: e.target.checked ? [...value.values, ""] : value.values.filter((v) => v !== "") })}
            />
            (vide)
          </label>
        </div>
      )}
      <div className="flex justify-between mt-3">
        <button type="button" onClick={() => onChange(emptyFilter(col))} className="underline underline-offset-2 text-[#16171A] min-h-9">
          Effacer
        </button>
        <button type="button" onClick={onClose} className="rounded-full bg-[#16171A] text-white px-4 min-h-9">
          OK
        </button>
      </div>
    </div>
  );
}
