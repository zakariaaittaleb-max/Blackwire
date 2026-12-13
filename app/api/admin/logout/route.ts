import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminLogout } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

export async function POST() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (token) await adminLogout(token).catch(() => undefined);
  const res = new NextResponse(null, { status: 303, headers: { Location: "/admin/login?deconnecte=1", "Cache-Control": "no-store" } });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
