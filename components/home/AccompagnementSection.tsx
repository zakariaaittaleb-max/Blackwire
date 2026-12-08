import Link from "next/link";
import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, SectionTitle } from "./ui";

const STEPS = [
  {
    step: "Étape 1",
    name: "Audit digital",
    lead: "Le rendez-vous qui suit le radar.",
    text: "Un consultant analyse sur le terrain vos processus, vos outils et vos données, puis construit avec vous une feuille de route chiffrée.",
    items: ["Audit du système d'information", "Cartographie des flux de données", "Feuille de route et arbitrages techniques", "Restitution en visio ou sur site"],
  },
  {
    step: "Étape 2",
    name: "Infrastructure & ERP",
    lead: "Un socle fiable.",
    text: "Nous déployons les fondations : ERP, câblage structuré, réseau, hébergement et sécurité, documentés et dimensionnés pour la suite.",
    items: ["ERP et outils de gestion, conformes DGI", "Câblage structuré et courants faibles (ISO/IEC 11801)", "Réseau, Wi-Fi professionnel et sites reliés", "Sauvegardes, plan de reprise et sécurité"],
  },
  {
    step: "Étape 3",
    name: "Automatisation & intégration IA",
    lead: "La mise en œuvre.",
    text: "Nous connectons vos outils, automatisons les tâches répétitives et mettons l'IA en production, avec un encadrement clair.",
    items: ["Connecteurs, API et consolidation des données", "Automatisation des tâches répétitives", "Dématérialisation et échanges électroniques", "Intégration de l'IA dans les processus existants"],
  },
  {
    step: "Étape 4",
    name: "Formation à l'intelligence hybride",
    lead: "L'autonomie de vos équipes.",
    text: "Un outil que personne ne maîtrise ne sert à rien. Vos équipes apprennent à travailler avec l'IA et les données, en gardant le jugement humain au centre.",
    items: ["Prise en main des outils déployés", "Usages de l'IA par métier", "Vérification et esprit critique face à l'IA", "Formations finançables (GIAC, CSF)"],
  },
];

const CASES = [
  {
    tag: "Distribution",
    title: "Un seul système pour quatre métiers",
    before: "Stock, ventes, comptabilité et suivi commercial vivaient dans quatre outils. Chaque commande était ressaisie trois fois.",
    result: "Fin de la triple saisie, stock consultable en temps réel.",
  },
  {
    tag: "Industrie",
    title: "Un reporting de production sans ressaisie",
    before: "Relevés papier recopiés le soir dans un tableur : deux jours de décalage, et des erreurs.",
    result: "Reporting disponible le jour même, données nettement plus fiables.",
  },
  {
    tag: "Multisite",
    title: "Des sites enfin reliés et sécurisés",
    before: "Chaque site avait ses serveurs et ses sauvegardes, quand elles existaient. Aucun plan de reprise.",
    result: "Disponibilité stabilisée, sauvegardes testées et pas seulement planifiées.",
  },
];

export default function AccompagnementSection() {
  return (
    <section id="accompagnement" className="scroll-mt-20" style={{ background: C.ivory, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <Reveal className="max-w-2xl">
          <Eyebrow>Après le radar</Eyebrow>
          <SectionTitle>Un parcours en quatre étapes, adapté à vos résultats.</SectionTitle>
          <p className="mt-5 text-[17px] leading-relaxed" style={{ color: C.muted }}>
            Le radar indique par où commencer. Vous n&apos;achetez que l&apos;étape dont vous avez besoin.
          </p>
        </Reveal>

        <div className="mt-10 sm:mt-14 grid md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 relative">
          {STEPS.map((s, i) => (
            <Reveal key={s.name} delay={i * 0.08}>
              <article className="h-full rounded-2xl p-6 sm:p-8 flex flex-col" style={{ background: i === 0 ? C.night : C.paper, color: i === 0 ? C.onNight : C.ink, border: `1px solid ${i === 0 ? C.night : C.line}` }}>
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-semibold" style={{ color: i === 0 ? C.gold : C.goldDeep }}>
                    {s.step}
                  </span>
                  <span className="h-px flex-1" style={{ background: i === 0 ? "rgba(245,243,238,0.12)" : C.line }} />
                </div>
                <h3 className="mt-5 text-[22px] font-bold tracking-[-0.025em] leading-tight">{s.name}</h3>
                <p className="mt-1 text-[15px] font-medium" style={{ color: i === 0 ? C.gold : C.ink }}>
                  {s.lead}
                </p>
                <p className="mt-3 text-[15px] leading-relaxed" style={{ color: i === 0 ? C.onNightMuted : C.muted }}>
                  {s.text}
                </p>
                <ul className="mt-5 sm:mt-6 space-y-2.5 text-[14px]">
                  {s.items.map((it) => (
                    <li key={it} className="flex items-start gap-2.5">
                      <span className="mt-[7px] w-1.5 h-1.5 rounded-full shrink-0" style={{ background: C.gold }} />
                      {it}
                    </li>
                  ))}
                </ul>
                {i === 0 && (
                  <Link href="/radar" className="mt-6 sm:mt-8 inline-flex items-center min-h-11 gap-2 text-[14px] font-semibold hover:underline underline-offset-4" style={{ color: C.gold }}>
                    Commencer par le radar →
                  </Link>
                )}
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-16 sm:mt-24">
          <h3 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em]">Ils sont passés à l&apos;action</h3>
        </Reveal>
        <p className="mt-2 text-[13px] md:hidden" style={{ color: C.muted }}>
          Faites défiler pour voir les {CASES.length} cas.
        </p>
        <div className="mt-6 md:mt-8 -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 flex md:grid md:grid-cols-3 gap-4 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-5 pb-2 md:pb-0 [scrollbar-width:none]">
          {CASES.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.08} className="shrink-0 w-[85%] sm:w-[60%] md:w-auto snap-start">
              <article className="h-full rounded-2xl p-6 sm:p-7" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                <span className="text-[12px] font-semibold rounded-full px-3 py-1" style={{ background: C.ivory, color: C.muted }}>
                  {c.tag}
                </span>
                <h4 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] leading-snug">{c.title}</h4>
                <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: C.muted }}>
                  {c.before}
                </p>
                <p className="mt-4 pt-4 text-[14.5px] leading-relaxed font-medium" style={{ borderTop: `1px solid ${C.line}` }}>
                  <span style={{ color: C.goldDeep }}>Résultat · </span>
                  {c.result}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
