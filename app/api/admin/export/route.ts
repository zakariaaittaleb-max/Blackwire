import { cookies } from "next/headers";
import ExcelJS from "exceljs";
import { AXES } from "@/lib/radar/framework";
import {
  ADMIN_COOKIE,
  ANSWER_COLUMNS,
  LEVEL_NAMES,
  RDV_LABELS,
  STATUS_LABELS,
  Unauthorized,
  adminLeads,
  levelLabel,
  roadmapTitles,
  sectorLabel,
  sectorSyntheses,
  sizeLabel,
} from "@/lib/admin/data";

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
  header.height = 30;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
}

export async function GET() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  let data;
  try {
    data = await adminLeads(token);
  } catch (e) {
    if (e instanceof Unauthorized) return new Response("Accès refusé. Connectez-vous sur /admin/login.", { status: 401 });
    console.error("[admin] export :", e instanceof Error ? e.message : e);
    return new Response("Service indisponible, réessayez.", { status: 502 });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Blackwire";
  wb.created = new Date();

  // ── Feuille 1 : tous les leads ──
  const leads = wb.addWorksheet("Leads");
  leads.columns = [
    { header: "Date", key: "date", width: 17, style: { numFmt: "dd/mm/yyyy hh:mm" } },
    { header: "Source", key: "source", width: 10 },
    { header: "Nom", key: "name", width: 24 },
    { header: "E-mail", key: "email", width: 30 },
    { header: "Téléphone", key: "phone", width: 16 },
    { header: "Fonction", key: "role", width: 22 },
    { header: "Secteur", key: "sector", width: 28 },
    { header: "Taille", key: "size", width: 20 },
    { header: "Score global", key: "global", width: 11 },
    { header: "Niveau", key: "level", width: 11 },
    ...AXES.map((a) => ({ header: a.name, key: `axis_${a.id}`, width: 14 })),
    { header: "Statut", key: "status", width: 11 },
    { header: "Rendez-vous", key: "rdv", width: 12 },
    { header: "Objet", key: "subject", width: 24 },
    { header: "Message", key: "message", width: 40 },
    { header: "Feuille de route", key: "roadmap", width: 50 },
    { header: "Piste Odoo", key: "odoo", width: 10 },
    { header: "E-mail envoyé", key: "delivered", width: 10 },
    { header: "Consentement", key: "consent", width: 12 },
    { header: "Version référentiel", key: "version", width: 10 },
    ...ANSWER_COLUMNS.map((q) => ({ header: `${q.id} · ${q.criterion} (niveau 1-5)`, key: `q_${q.id}`, width: 14 })),
  ];
  for (const l of data.leads) {
    const row: Record<string, unknown> = {
      date: casablancaDate(l.created_at),
      source: l.source === "radar" ? "Radar" : "Contact",
      name: l.name,
      email: l.email,
      phone: l.phone ?? "",
      role: l.role ?? "",
      sector: sectorLabel(l.sector_id),
      size: sizeLabel(l.size_id),
      global: l.global_score !== null ? Number(l.global_score) : null,
      level: levelLabel(l.global_level),
      status: STATUS_LABELS[l.status] ?? l.status,
      rdv: l.rdv_mode ? RDV_LABELS[l.rdv_mode] : "",
      subject: l.subject ?? "",
      message: l.message ?? "",
      roadmap: roadmapTitles(l.roadmap).join("\n"),
      odoo: l.odoo_lead_id ?? "",
      delivered: l.email_delivered === null ? "" : l.email_delivered ? "Oui" : "Non",
      consent: l.consent ? "Oui" : "Non",
      version: l.framework_version ?? "",
    };
    for (const a of AXES) {
      const v = l.axis_scores?.[a.id];
      row[`axis_${a.id}`] = typeof v === "number" ? v : null;
    }
    for (const q of ANSWER_COLUMNS) row[`q_${q.id}`] = l.answers?.[q.id] ?? null;
    leads.addRow(row);
  }
  styleHeader(leads);

  // ── Feuille 2 : synthèse par secteur ──
  const { all, sectors } = sectorSyntheses(data.leads);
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
  synth.addRow(["Scores sur 100. Une moyenne sectorielle n'est indicative qu'à partir d'une vingtaine de diagnostics."]).font = {
    italic: true,
    color: { argb: "FF6B6E76" },
  };

  const buffer = await wb.xlsx.writeBuffer();
  const day = new Date().toISOString().slice(0, 10);
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="blackwire-leads-${day}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
