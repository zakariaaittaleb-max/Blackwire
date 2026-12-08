"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// =========================================================================
// 🎛️ FAQ SECTION CONFIGURATION PANEL
// Manual position controls, spacing, texts, and accordion contents!
// =========================================================================
const FAQ_CONFIG = {
  // -----------------------------------------------------------------------
  // 📍 1. POSITION & SPACING MANUAL CONTROLS
  // Change any value below to control the FAQ placement with pixel precision!
  // -----------------------------------------------------------------------
  POSITION: {
    // Distance from the previous section (positive pushes down, negative pulls up over it):
    // Accepts number in pixels (e.g. 120, -40) or CSS strings (e.g. "15vh", "180px")
    MARGIN_TOP: 0,

    // Vertical padding inside the section:
    PADDING_TOP: 100,         // Top spacing above the header in px (e.g. 180, 260, 350)
    PADDING_BOTTOM: 160,      // Bottom spacing in px

    // Fine-tune vertical shift (shifts all FAQ contents smoothly):
    OFFSET_Y: 0,              // e.g. -30 (pulls up), 40 (pushes down)

    // Container width constraint:
    MAX_WIDTH: "max-w-3xl",   // Options: "max-w-2xl", "max-w-3xl", "max-w-4xl"
  },

  // -----------------------------------------------------------------------
  // 📝 2. HEADER TYPOGRAPHY
  // -----------------------------------------------------------------------
  HEADER: {
    LABEL: "Questions fréquentes",
    TITLE: "Ce qu’on nous demande avant de signer",
  },

  // -----------------------------------------------------------------------
  // 💬 3. QUESTIONS & ANSWERS
  // -----------------------------------------------------------------------
  ITEMS: [
    {
      question:
        "Pourquoi développer sur mesure plutôt qu’acheter un logiciel du marché ?",
      answer:
        "Pour la majorité des besoins, un logiciel standard fait très bien l’affaire et coûte moins cher, nous le disons quand c’est le cas. Le sur-mesure se justifie quand votre process constitue justement votre avantage : une logique de tarification particulière, un circuit de validation propre à votre métier, une contrainte réglementaire que l’éditeur ne couvre pas. Tordre un logiciel standard pour l’y forcer coûte souvent plus cher, et vous laisse dépendant d’un éditeur qui décidera seul de ses évolutions.",
    },
    {
      question: "Faut-il tout remplacer d’un coup ?",
      answer:
        "Non, et c’est même rarement une bonne idée. On commence en général par le point qui fait le plus mal, souvent le stock ou la facturation, puis on étend une fois que les équipes ont pris leurs marques. Les outils existants qui fonctionnent bien restent en place et sont connectés au nouveau système plutôt que jetés.",
    },
    {
      question: "Combien de temps prend un projet ERP ?",
      answer:
        "Cela dépend entièrement du périmètre. Un module de gestion de stock se déploie en quelques semaines ; un ERP couvrant stock, ventes, achats et comptabilité se compte en mois. Le cadrage initial, qui dure une à deux semaines, sert précisément à vous donner une fourchette fiable avant tout engagement.",
    },
    {
      question:
        "Mon système est-il prêt pour la facturation électronique ?",
      answer:
        "Trois conditions doivent être réunies : émettre les factures dans un format structuré accepté par la DGI (UBL 2.1 ou CII), dialoguer avec la plateforme de validation, et conserver les factures validées avec leur référence. Un tableur ou un logiciel de facturation non mis à jour ne remplit aucune des trois. Nous auditons l’existant et vous disons ce qu’il manque.",
    },
    {
      question: "Que se passe-t-il après la livraison ?",
      answer:
        "Vous recevez la documentation, les accès et le code. Vos équipes sont formées pendant le déploiement, pas après. Un accompagnement peut être prévu au-delà, mais il doit rester un choix : un client qui ne peut plus se passer de son prestataire pour la moindre modification n’a pas été correctement outillé.",
    },
    {
      question: "Travaillez-vous avec de petites structures ?",
      answer:
        "Oui. Une partie de nos missions concerne des équipes de moins de vingt personnes, pour qui un projet bien cadré change souvent plus de choses que dans une grande organisation. Les aides publiques rendent d’ailleurs ces projets nettement plus accessibles qu’on ne l’imagine.",
    },
  ],
};

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const handleToggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  // Helper to convert number to pixel string or preserve string units
  const formatUnit = (val: number | string) =>
    typeof val === "number" ? `${val}px` : val;

  const sectionStyle: React.CSSProperties = {
    marginTop: formatUnit(FAQ_CONFIG.POSITION.MARGIN_TOP),
    paddingTop: formatUnit(FAQ_CONFIG.POSITION.PADDING_TOP),
    paddingBottom: formatUnit(FAQ_CONFIG.POSITION.PADDING_BOTTOM),
    transform: FAQ_CONFIG.POSITION.OFFSET_Y
      ? `translateY(${formatUnit(FAQ_CONFIG.POSITION.OFFSET_Y)})`
      : undefined,
  };

  return (
    <section
      id="faq"
      className="bg-black text-white px-6 md:px-12 w-full overflow-hidden"
      style={sectionStyle}
    >
      <div className={`w-full ${FAQ_CONFIG.POSITION.MAX_WIDTH} mx-auto`}>
        {/* Header with gentle scroll fade-in */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-16 md:mb-20"
        >
          <p className="text-xs md:text-sm font-medium tracking-widest text-white/40 uppercase mb-3 text-center">
            {FAQ_CONFIG.HEADER.LABEL}
          </p>
          <h2 className="text-2xl md:text-4xl lg:text-[42px] font-normal text-white tracking-tight leading-[1.2] text-center max-w-xl mx-auto">
            {FAQ_CONFIG.HEADER.TITLE}
          </h2>
        </motion.div>

        {/* Accordion List with gentle scroll fade-in */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="w-full"
        >
          {FAQ_CONFIG.ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={idx}
                className={`border-t border-white/15 transition-colors ${idx === FAQ_CONFIG.ITEMS.length - 1 ? "border-b border-white/15" : ""
                  }`}
              >
                {/* Question Trigger */}
                <button
                  type="button"
                  onClick={() => handleToggle(idx)}
                  className="w-full py-6 md:py-7 flex items-center justify-between text-left group transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                >
                  <span className="text-base md:text-lg lg:text-[19px] font-medium text-white pr-6 leading-snug group-hover:text-white/80 transition-colors">
                    {item.question}
                  </span>
                  <span
                    className="text-lg md:text-xl font-light text-white/40 group-hover:text-white transition-all duration-200 select-none shrink-0"
                    aria-hidden="true"
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {/* Answer Container */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-answer-${idx}`}
                      key="answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        duration: 0.3,
                        ease: [0.04, 0.62, 0.23, 0.98],
                      }}
                      className="overflow-hidden"
                    >
                      <p className="text-sm md:text-base text-white/55 leading-relaxed pb-6 md:pb-8 pr-8 md:pr-12 font-light">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
