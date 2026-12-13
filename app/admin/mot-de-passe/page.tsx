import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ADMIN_COOKIE } from "@/lib/admin/data";
import { AuthCard, Notice, input, primaryButton } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  actuel: "Le mot de passe actuel est incorrect.",
  confirmation: "Les deux nouveaux mots de passe ne sont pas identiques.",
  longueur: "Le nouveau mot de passe doit contenir au moins 8 caractères.",
  service: "Le service est momentanément indisponible. Réessayez dans un instant.",
};

export default async function AdminPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await cookies()).has(ADMIN_COOKIE)) redirect("/admin/login");
  const sp = await searchParams;
  const error = typeof sp.erreur === "string" ? ERRORS[sp.erreur] : undefined;

  return (
    <AuthCard title="Changer le mot de passe">
      {sp.ok && <Notice tone="ok">Mot de passe modifié. Les autres sessions ouvertes ont été fermées.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <form method="post" action="/api/admin/password" className="mt-6 space-y-4">
        <div>
          <label htmlFor="current" className="block text-[14px] font-medium mb-1.5">
            Mot de passe actuel
          </label>
          <input id="current" name="current" type="password" autoComplete="current-password" required className={input} />
        </div>
        <div>
          <label htmlFor="next" className="block text-[14px] font-medium mb-1.5">
            Nouveau mot de passe <span className="font-normal text-[#5B5E66]">(8 caractères minimum)</span>
          </label>
          <input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required className={input} />
        </div>
        <div>
          <label htmlFor="confirm" className="block text-[14px] font-medium mb-1.5">
            Confirmer le nouveau mot de passe
          </label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className={input} />
        </div>
        <button type="submit" className={`${primaryButton} w-full`}>
          Enregistrer
        </button>
      </form>
      <p className="mt-5 text-center text-[14px]">
        <Link href="/admin" className="underline underline-offset-2">
          Retour aux leads
        </Link>
      </p>
    </AuthCard>
  );
}
