import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  Unauthorized,
  adminSendTestAlert,
  adminSetNotifications,
  json,
  notificationError,
  readAdminJson,
  type NotificationSettings,
} from "@/lib/admin/data";

export const dynamic = "force-dynamic";

/** Enregistrer les alertes de nouveau lead, ou envoyer une alerte de test (action: "test"). */
export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return json({ error: "Session expirée." }, 401);
  const body = await readAdminJson(request);
  if (!body) return json({ error: "Requête refusée." }, 403);

  try {
    if (body.action === "test") {
      const r = await adminSendTestAlert(token);
      if (r.noChannel) return json({ error: "Enregistrez d'abord au moins une alerte activée." }, 400);
      return r.ok ? json({ ok: true }) : json({ error: "L'alerte de test n'est pas partie. Vérifiez les réglages." }, 502);
    }

    const settings: NotificationSettings = {
      push_enabled: body.push_enabled === true,
      push_topic: typeof body.push_topic === "string" ? body.push_topic.trim().slice(0, 64) : "",
      email_enabled: body.email_enabled === true,
      email_to: typeof body.email_to === "string" ? body.email_to.trim().toLowerCase().slice(0, 120) : "",
    };
    const problem = notificationError(settings);
    if (problem) return json({ error: problem }, 400);
    return json({ ok: true, settings: await adminSetNotifications(token, settings) });
  } catch (e) {
    if (e instanceof Unauthorized) return json({ error: "Session expirée." }, 401);
    console.error("[admin] alertes :", e instanceof Error ? e.message : e);
    return json({ error: "Service indisponible." }, 502);
  }
}
