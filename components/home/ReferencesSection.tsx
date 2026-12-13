import Image from "next/image";
import { C } from "@/lib/theme";
import { Eyebrow } from "./ui";

/** Références clients, dans l'ordre fourni par Blackwire. Fichiers : public/logos/clients. */
const CLIENTS: { file: string; name: string; w: number; h: number }[] = [
  { file: "ricoh", name: "Ricoh", w: 113, h: 39 },
  { file: "cafe-asta", name: "Café ASTA", w: 65, h: 65 },
  { file: "bmci", name: "BMCI, Groupe BNP Paribas", w: 87, h: 53 },
  { file: "jumia", name: "Jumia", w: 172, h: 29 },
  { file: "cigma-usmba", name: "CIGMA, Université Hassan Iᵉʳ de Settat", w: 109, h: 63 },
  { file: "fenip", name: "FENIP, Fédération nationale des industries de transformation et de valorisation des produits de la pêche", w: 130, h: 62 },
  { file: "avito", name: "Avito.ma", w: 98, h: 24 },
  { file: "n-one-datacenters", name: "N+ONE Datacenters", w: 101, h: 37 },
  { file: "lycee-jean-charcot", name: "Lycée français international Jean-Charcot", w: 103, h: 47 },
  { file: "maribat", name: "Maribat, la Marocaine industrielle des batteries", w: 105, h: 59 },
  { file: "tragem", name: "Tragem", w: 61, h: 65 },
  { file: "k-academy", name: "Academy", w: 64, h: 64 },
  { file: "intelcia", name: "Intelcia", w: 106, h: 22 },
  { file: "adidas", name: "Adidas", w: 65, h: 44 },
  { file: "oxygene", name: "Oxygène", w: 63, h: 63 },
  { file: "akwa-group", name: "Akwa Group", w: 122, h: 40 },
  { file: "first-eponge", name: "First Éponge", w: 94, h: 55 },
  { file: "aksal", name: "Aksal", w: 65, h: 65 },
  { file: "attijariwafa-bank", name: "Attijariwafa bank", w: 67, h: 62 },
  { file: "nokia", name: "Nokia", w: 135, h: 23 },
];

export default function ReferencesSection() {
  return (
    <section id="references" aria-labelledby="references-title" className="scroll-mt-20" style={{ background: C.paper, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div id="references-title">
          <Eyebrow>Ils nous ont fait confiance</Eyebrow>
        </div>
        <ul className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {CLIENTS.map((c) => (
            <li key={c.file} className="h-[92px] rounded-xl flex items-center justify-center px-4" style={{ border: `1px solid ${C.line}` }}>
              {/* Logos affichés à leur taille d'origine (jamais agrandis) pour rester nets. */}
              <Image src={`/logos/clients/${c.file}.png`} alt={c.name} title={c.name} width={c.w} height={c.h} className="max-w-full h-auto" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
