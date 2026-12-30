import { cookies } from "next/headers";
import { ADMIN_COOKIE, LEAD_STATUSES, Unauthorized, adminDeleteLeads, adminSetStatus, json, readAdminJson } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Gérer des leads : { action: "delete", ids } les supprime définitivement ;
 * { action: "status", ids, status } change leur statut. Rien d'autre n'est modifiable.
 */
export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return json({ error: "Session expirée." }, 401);
  const body = await readAdminJson(request);
  if (!body) return json({ error: "Requête refusée." }, 403);

  const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string" && UUID.test(x)) : [];
  if (!ids.length || ids.length > 5000) return json({ error: "Requête invalide." }, 400);

  try {
    if (body.action === "delete") return json({ ok: true, count: await adminDeleteLeads(token, ids) });
    if (body.action === "status" && typeof body.status === "string" && (LEAD_STATUSES as readonly string[]).includes(body.status)) {
      return json({ ok: true, count: await adminSetStatus(token, ids, body.status) });
    }
    return json({ error: "Requête invalide." }, 400);
  } catch (e) {
    if (e instanceof Unauthorized) return json({ error: "Session expirée." }, 401);
    console.error("[admin] leads :", e instanceof Error ? e.message : e);
    return json({ error: "Service indisponible." }, 502);
  }
}
