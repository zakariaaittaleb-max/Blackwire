import { cookies } from "next/headers";
import ExcelJS from "exceljs";
import { AXES, SECTORS } from "@/lib/radar/framework";
import { ADMIN_COOKIE, LEVEL_NAMES, Unauthorized, adminDashboard, json, readAdminJson, type DashboardData } from "@/lib/admin/data";
import { COLUMNS, COLUMN_BY_ID, cellText, type Column } from "@/lib/admin/columns";
import { compareSector, includedDiagnostics, syntheses } from "@/lib/admin/stats";

export const dynamic = "force-dynamic";

/** Date affichée à l'heure de Casablanca (Excel n'a pas de fuseau horaire). */
function casablancaDate(iso: string): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Casablanca",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second));
}

function styleHeader(sheet: ExcelJS.Worksheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF16171A" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 32;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
}

async function buildWorkbook(data: DashboardData, columns: Column[], ids: string[] | null): Promise<ArrayBuffer> {
  const excluded = new Set(data.excluded);
  const ctx = { excluded };
  const wb = new ExcelJS.Workbook();
  wb.creator = "Blackwire";
  wb.created = new Date();

  // ── Feuille 1 : les leads (vue de la grille, ou tout) ──
  const order = ids ? new Map(ids.map((id, i) => [id, i])) : null;
  const rows = order ? data.leads.filter((l) => order.has(l.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!) : data.leads;
  const sheet = wb.addWorksheet("Leads");
  sheet.columns = columns.map((c) => ({
    header: c.label,
    key: c.id,
    width: Math.max(10, Math.round(c.width / 7)),
    style: c.type === "date" ? { numFmt: "dd/mm/yyyy hh:mm" } : undefined,
  }));
  for (const l of rows) {
    const row: Record<string, unknown> = {};
    for (const c of columns) {
      const v = c.value(l, ctx);
      row[c.id] = c.type === "date" && typeof v === "string" ? casablancaDate(v) : c.type === "number" ? v : cellText(c, l, ctx);
    }
    sheet.addRow(row);
  }
  styleHeader(sheet);

  // ── Feuille 2 : recherche vs données, par secteur (leads exclus non comptés) ──
  const diagnostics = includedDiagnostics(data.leads, excluded);
  const comp = wb.addWorksheet("Recherche vs données");
  comp.columns = [
    { header: "Secteur", key: "label", width: 30 },
    { header: "Diagnostics", key: "n", width: 12 },
    { header: "Score global · recherche", key: "gr", width: 14 },
    { header: "Score global · données", key: "gd", width: 14 },
    ...AXES.flatMap((a) => [
      { header: `${a.short} · recherche`, key: `${a.id}_r`, width: 13 },
      { header: `${a.short} · données`, key: `${a.id}_d`, width: 13 },
      { header: `${a.short} · écart`, key: `${a.id}_g`, width: 11 },
    ]),
    { header: "Source du repère", key: "source", width: 50 },
  ];
  for (const id of [...SECTORS.map((s) => s.id), "tous"]) {
    const c = compareSector(id, diagnostics, data.references);
    const row: Record<string, unknown> = { label: c.label, n: c.n, gr: c.globalResearch, gd: c.globalData, source: c.sources.join(" / ") };
    for (const a of c.axes) Object.assign(row, { [`${a.id}_r`]: a.research, [`${a.id}_d`]: a.data, [`${a.id}_g`]: a.gap });
    const added = comp.addRow(row);
    if (id === "tous") added.font = { bold: true };
  }
  styleHeader(comp);

  // ── Feuille 3 : synthèse des données collectées ──
  const { all, sectors } = syntheses(diagnostics);
  const synth = wb.addWorksheet("Synthèse secteurs");
  synth.columns = [
    { header: "Secteur", key: "label", width: 30 },
    { header: "Diagnostics", key: "n", width: 12 },
    { header: "Score moyen", key: "mean", width: 12 },
    { header: "Score médian", key: "median", width: 12 },
    { header: "Score min", key: "min", width: 10 },
    { header: "Score max", key: "max", width: 10 },
    ...AXES.map((a) => ({ header: `${a.name} (moyenne)`, key: `axis_${a.id}`, width: 16 })),
    ...LEVEL_NAMES.map((name, i) => ({ header: `Niveau ${i + 1} · ${name}`, key: `lvl_${i}`, width: 12 })),
  ];
  for (const s of [...sectors, all]) {
    const row: Record<string, unknown> = { label: s.label, n: s.n, mean: s.globalMean, median: s.globalMedian, min: s.globalMin, max: s.globalMax };
    for (const a of s.axes) row[`axis_${a.id}`] = a.mean;
    s.levels.forEach((c, i) => (row[`lvl_${i}`] = c));
    const added = synth.addRow(row);
    if (s.id === "tous") added.font = { bold: true };
  }
  styleHeader(synth);
  synth.addRow([]);
  synth.addRow([
    `Scores sur 100, hors ${excluded.size} lead(s) exclu(s) des statistiques. Une moyenne sectorielle n'est indicative qu'à partir d'une vingtaine de diagnostics.`,
  ]).font = { italic: true, color: { argb: "FF6B6E76" } };

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

async function respond(columnIds: string[] | null, ids: string[] | null) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  let data: DashboardData;
  try {
    data = await adminDashboard(token);
  } catch (e) {
    if (e instanceof Unauthorized) return json({ error: "Session expirée. Reconnectez-vous." }, 401);
    console.error("[admin] export :", e instanceof Error ? e.message : e);
    return json({ error: "Service indisponible, réessayez." }, 502);
  }
  const columns = columnIds ? columnIds.map((id) => COLUMN_BY_ID.get(id)).filter((c): c is Column => !!c) : COLUMNS;
  const buffer = await buildWorkbook(data, columns.length ? columns : COLUMNS, ids);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="blackwire-leads-${day}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Export complet : toutes les colonnes, tous les leads. */
export async function GET() {
  return respond(null, null);
}

/** Export de la vue de la grille : colonnes visibles dans leur ordre, lignes filtrées et triées. */
export async function POST(request: Request) {
  const body = await readAdminJson(request);
  if (!body) return json({ error: "Requête refusée." }, 403);
  if (!body) return json({ error: "Requête invalide." }, 400);
  const columns = Array.isArray(body.columns) ? body.columns.filter((x): x is string => typeof x === "string").slice(0, 200) : null;
  const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string").slice(0, 20000) : null;
  return respond(columns, ids);
}
