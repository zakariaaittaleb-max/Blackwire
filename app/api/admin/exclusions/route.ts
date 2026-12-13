import { cookies } from "next/headers";
import { ADMIN_COOKIE, Unauthorized, adminSetExcluded, json, readAdminJson } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Exclure ou réintégrer des leads dans les statistiques. Les leads eux-mêmes ne sont pas modifiés. */
export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return json({ error: "Session expirée." }, 401);
  const body = await readAdminJson(request);
  if (!body) return json({ error: "Requête refusée." }, 403);
  const ids = Array.isArray(body?.ids) ? body.ids.filter((x): x is string => typeof x === "string" && UUID.test(x)) : [];
  if (!body || typeof body.excluded !== "boolean" || !ids.length || ids.length > 5000) return json({ error: "Requête invalide." }, 400);
  try {
    const count = await adminSetExcluded(token, ids, body.excluded);
    return json({ ok: true, count });
  } catch (e) {
    if (e instanceof Unauthorized) return json({ error: "Session expirée." }, 401);
    console.error("[admin] exclusions :", e instanceof Error ? e.message : e);
    return json({ error: "Service indisponible." }, 502);
  }
}
