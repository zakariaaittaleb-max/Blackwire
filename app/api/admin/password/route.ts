import { cookies } from "next/headers";
import { ADMIN_COOKIE, Unauthorized, adminChangePassword, seeOther } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const back = (q: string) => seeOther(`/admin/mot-de-passe?${q}`);
  if (!token) return seeOther("/admin/login");

  const form = await request.formData().catch(() => null);
  const current = String(form?.get("current") ?? "").slice(0, 200);
  const next = String(form?.get("next") ?? "").slice(0, 200);
  const confirm = String(form?.get("confirm") ?? "").slice(0, 200);
  if (next !== confirm) return back("erreur=confirmation");
  if (next.length < 8) return back("erreur=longueur");

  try {
    const ok = await adminChangePassword(token, current, next);
    return back(ok ? "ok=1" : "erreur=actuel");
  } catch (e) {
    if (e instanceof Unauthorized) return seeOther("/admin/login");
    console.error("[admin] mot de passe :", e instanceof Error ? e.message : e);
    return back("erreur=service");
  }
}
