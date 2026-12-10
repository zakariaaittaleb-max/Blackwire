import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact : parler à un consultant",
  description:
    "Audit digital, intégration de l'IA, ERP ou formation finançable (GIAC, CSF) : écrivez à Blackwire par formulaire, e-mail ou WhatsApp. Réponse rapide.",
  alternates: { canonical: "/contact" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
