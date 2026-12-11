import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import BrandLogo from "@/components/BrandLogo";
import AdminApp from "@/components/admin/AdminApp";
import { Notice } from "@/components/admin/ui";
import { ADMIN_COOKIE, Unauthorized, adminDashboard, type DashboardData } from "@/lib/admin/data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  let data: DashboardData | null = null;
  try {
    data = await adminDashboard(token);
  } catch (e) {
    if (e instanceof Unauthorized) redirect("/admin/login?expire=1");
    console.error("[admin] lecture du tableau de bord :", e instanceof Error ? e.message : e);
  }

  return (
    <>
      <header className="sticky top-0 z-20 bg-[#0B0C0E] text-[#F5F3EE]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo />
            <span className="hidden sm:inline text-[13px] uppercase tracking-[0.14em] text-[#EFBF04] font-semibold">Espace admin</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {data && <span className="hidden md:inline text-[13px] text-[#F5F3EE]/60">Connecté : {data.user}</span>}
            <Link href="/admin/mot-de-passe" className="text-[13px] underline underline-offset-2 text-[#F5F3EE]/80 px-2 min-h-11 inline-flex items-center whitespace-nowrap">
              Mot de passe
            </Link>
            <form method="post" action="/api/admin/logout">
              <button type="submit" className="text-[13px] rounded-full border border-white/20 px-3 sm:px-4 min-h-11 hover:bg-white/10 whitespace-nowrap">
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </header>
      <h1 className="sr-only">Espace admin Blackwire : leads et diagnostics</h1>
      {data ? (
        <AdminApp initial={data} />
      ) : (
        <main className="max-w-3xl mx-auto px-5 py-10">
          <Notice tone="error">Les données n&apos;ont pas pu être chargées. Rechargez la page dans un instant.</Notice>
        </main>
      )}
    </>
  );
}
