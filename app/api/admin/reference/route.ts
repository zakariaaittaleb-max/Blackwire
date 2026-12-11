import { cookies } from "next/headers";
import { AXES, SECTORS, type AxisId } from "@/lib/radar/framework";
import { ADMIN_COOKIE, Unauthorized, adminSetReference, json, readAdminJson } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

/** Enregistrer le repère « recherche » d'un secteur (5 scores de 0 à 100 et leur source). */
export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return json({ error: "Session expirée." }, 401);
  const body = await readAdminJson(request);
  if (!body) return json({ error: "Requête refusée." }, 403);
  const sector = typeof body?.sector === "string" ? body.sector : "";
  const raw = (body?.values ?? {}) as Record<string, unknown>;
  const values = Object.fromEntries(AXES.map((a) => [a.id, Number(raw[a.id])])) as Record<AxisId, number>;
  const source = typeof body?.source === "string" ? body.source.slice(0, 1000) : "";
  if (!SECTORS.some((s) => s.id === sector) || Object.values(values).some((v) => !Number.isFinite(v) || v < 0 || v > 100)) {
    return json({ error: "Chaque valeur doit être un nombre entre 0 et 100." }, 400);
  }
  try {
    await adminSetReference(token, sector, values, source);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof Unauthorized) return json({ error: "Session expirée." }, 401);
    console.error("[admin] repère :", e instanceof Error ? e.message : e);
    return json({ error: "Service indisponible." }, 502);
  }
}
