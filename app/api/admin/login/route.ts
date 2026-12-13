import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, adminLogin, seeOther } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const user = String(form?.get("user") ?? "").slice(0, 80);
  const password = String(form?.get("password") ?? "").slice(0, 200);

  if (!user || !password) return seeOther("/admin/login?erreur=1");
  let token: string | null;
  try {
    token = await adminLogin(user, password);
  } catch (e) {
    console.error("[admin] connexion :", e instanceof Error ? e.message : e);
    return seeOther("/admin/login?erreur=service");
  }
  if (!token) return seeOther("/admin/login?erreur=1");

  const res = new NextResponse(null, { status: 303, headers: { Location: "/admin", "Cache-Control": "no-store" } });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_SECONDS,
  });
  return res;
}
