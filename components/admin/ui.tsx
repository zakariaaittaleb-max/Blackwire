import BrandLogo from "@/components/BrandLogo";

export const input =
  "w-full rounded-xl px-4 py-3 text-[15px] bg-white border border-[#E4E0D6] outline-none focus:ring-2 focus:ring-[#16171A]/80";
export const primaryButton =
  "inline-flex items-center justify-center rounded-full px-6 min-h-11 text-[15px] font-semibold bg-[#EFBF04] text-[#16171A] hover:brightness-95";
export const ghostButton =
  "inline-flex items-center justify-center rounded-full px-4 min-h-11 text-[14px] font-medium border border-[#E4E0D6] bg-white hover:bg-[#F7F5F0]";

/** Carte centrée pour les écrans courts (connexion, mot de passe). */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <div className="mt-8 rounded-2xl bg-white border border-[#E4E0D6] p-7">
          <h1 className="text-xl font-bold tracking-[-0.02em]">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok" | "info"; children: React.ReactNode }) {
  const style =
    tone === "error"
      ? "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]"
      : tone === "ok"
        ? "bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]"
        : "bg-[#F2F4F7] text-[#344054] border-[#E4E7EC]";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`mt-4 rounded-xl border px-4 py-3 text-[14px] ${style}`}>
      {children}
    </p>
  );
}
