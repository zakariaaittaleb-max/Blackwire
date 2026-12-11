import type { Metadata } from "next";

// Espace réservé : jamais indexé par les moteurs de recherche.
export const metadata: Metadata = {
  title: "Espace admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#F7F5F0] text-[#16171A] [color-scheme:light]">{children}</div>;
}
