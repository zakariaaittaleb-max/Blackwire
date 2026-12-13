import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ADMIN_COOKIE } from "@/lib/admin/data";
import { AuthCard, Notice, input, primaryButton } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  "1": "Identifiant ou mot de passe incorrect. Après 5 essais, l'accès est bloqué 15 minutes.",
  service: "Le service est momentanément indisponible. Réessayez dans un instant.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  // Déjà connecté : la page /admin vérifiera la session et renverra ici si elle a expiré.
  if ((await cookies()).has(ADMIN_COOKIE) && !sp.erreur && !sp.deconnecte && !sp.expire) redirect("/admin");
  const error = typeof sp.erreur === "string" ? ERRORS[sp.erreur] : undefined;

  return (
    <AuthCard title="Espace admin">
      <p className="mt-1 text-[14px] text-[#5B5E66]">Accès réservé à l&apos;équipe Blackwire.</p>
      {error && <Notice tone="error">{error}</Notice>}
      {sp.deconnecte && <Notice tone="info">Vous êtes déconnecté.</Notice>}
      {sp.expire && <Notice tone="info">Votre session a expiré. Reconnectez-vous.</Notice>}
      <form method="post" action="/api/admin/login" className="mt-6 space-y-4">
        <div>
          <label htmlFor="user" className="block text-[14px] font-medium mb-1.5">
            Identifiant
          </label>
          <input id="user" name="user" autoComplete="username" required autoCapitalize="none" className={input} />
        </div>
        <div>
          <label htmlFor="password" className="block text-[14px] font-medium mb-1.5">
            Mot de passe
          </label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
        </div>
        <button type="submit" className={`${primaryButton} w-full`}>
          Se connecter
        </button>
      </form>
    </AuthCard>
  );
}
