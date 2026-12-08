import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, SectionTitle } from "./ui";

const FAQ = [
  {
    q: "Le Radar Digital est-il vraiment gratuit ?",
    a: "Oui, sans engagement. Il vous donne une image de votre maturité et une feuille de route. Le rappel d'un consultant sert à lire les résultats avec vous ; vous décidez ensuite s'il y a une suite.",
  },
  {
    q: "Sur quoi repose le calcul du score ?",
    a: "Sur des référentiels reconnus : l'EU Digital Maturity Assessment de la Commission européenne, DAMA-DMBOK pour les données, DigComp 2.2 pour les compétences, et pour l'infrastructure le Digital Intensity Index d'Eurostat, les normes ISO/IEC 11801 (câblage structuré) et ISO/IEC 27001 (sécurité), ainsi que la DNSSI de la DGSSI. Chaque critère est noté sur l'échelle de maturité à 5 niveaux du CMMI, puis les axes sont pondérés selon votre secteur. La méthode complète est affichée avec vos résultats.",
  },
  {
    q: "Qui doit remplir le questionnaire ?",
    a: "Idéalement le dirigeant ou un responsable qui a une vue d'ensemble de l'organisation. Comptez environ 5 minutes. Le radar est une auto-évaluation : il oriente, et l'audit digital vient ensuite confirmer sur le terrain.",
  },
  {
    q: "Que deviennent mes réponses et mes coordonnées ?",
    a: "Elles servent uniquement à vous envoyer vos résultats et à vous recontacter au sujet du diagnostic, conformément à la loi 09-08. Elles ne sont ni vendues ni cédées, et sont conservées 3 ans au plus après le dernier contact. Vous pouvez demander leur suppression à tout moment : le détail figure dans notre politique de confidentialité.",
  },
  {
    q: "Le rendez-vous peut-il se faire en présentiel ?",
    a: "Oui, partout au Maroc — Casablanca, Rabat, Marrakech, Tanger et ailleurs. Vous choisissez en fin de questionnaire : visio, présentiel ou indifférent. Un consultant vous rappelle sous 48 heures pour fixer le créneau.",
  },
  {
    q: "Faut-il tout remplacer d'un coup ?",
    a: "Non, et c'est rarement une bonne idée. On commence par le point qui fait le plus mal — c'est justement ce que fait ressortir la feuille de route du radar — puis on étend. Les outils existants qui fonctionnent restent en place et sont connectés plutôt que jetés.",
  },
  {
    q: "Travaillez-vous avec les petites structures et les professions libérales ?",
    a: "Oui. Cabinets médicaux, architectes, experts-comptables, PME de moins de vingt personnes : un projet bien cadré y change souvent plus de choses que dans une grande organisation. Et pour la formation des équipes, les dispositifs GIAC et CSF peuvent en rembourser une partie.",
  },
];

export default function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-20" style={{ background: C.ivory, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-16">
        <Reveal>
          <Eyebrow>Questions fréquentes</Eyebrow>
          <SectionTitle>Avant de commencer.</SectionTitle>
          <p className="mt-5 text-[16px] leading-relaxed" style={{ color: C.muted }}>
            Une autre question ?{" "}
            <a href="/contact" className="font-medium underline underline-offset-4" style={{ color: C.ink }}>
              Écrivez-nous
            </a>
            .
          </p>
        </Reveal>
        <Reveal delay={0.06}>
          <div className="rounded-2xl" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
            {FAQ.map((item, i) => (
              <details key={item.q} className="group px-6 sm:px-7" style={{ borderTop: i ? `1px solid ${C.line}` : undefined }}>
                <summary className="list-none cursor-pointer py-5 flex items-center justify-between gap-6 text-[16px] sm:text-[17px] font-semibold tracking-[-0.01em]">
                  {item.q}
                  <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[18px] leading-none transition-transform duration-200 group-open:rotate-45" style={{ background: C.ivory }} aria-hidden>
                    +
                  </span>
                </summary>
                <p className="pb-6 -mt-1 text-[15px] leading-relaxed pr-8" style={{ color: C.muted }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
