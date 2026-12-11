import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { company } from "@/config/company";

export const metadata: Metadata = {
  title: "Mentions légales et éditeur du site",
  description: "Mentions légales de blackwire.ma : éditeur (Blackwire SARL, Casablanca), hébergement, propriété intellectuelle et contact.",
  alternates: { canonical: "/mentions-legales" },
};

export default function MentionsLegales() {
  const l = company.legal;
  const editor: [string, string | null][] = [
    ["Raison sociale", l.legalName],
    ["Forme juridique", l.form],
    ["Capital social", l.capital],
    ["Siège social", l.address ?? l.city],
    ["Registre du commerce", l.rc],
    ["ICE", l.ice],
    ["Identifiant fiscal", l.identifiantFiscal],
    ["Téléphone", `${company.phone.display} (appel et WhatsApp)`],
    ["E-mail", company.email],
  ];

  return (
    <LegalPage title="Mentions légales" updated="décembre 2026">
      <section>
        <h2>Éditeur du site</h2>
        <p>
          Le site {company.domain} est édité par :
        </p>
        <dl className="mt-4">
          {editor
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="grid sm:grid-cols-[200px_1fr] gap-x-4">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        {l.publicationDirector && <p>Directeur de la publication : {l.publicationDirector}.</p>}
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>
          Le site est hébergé par Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis.{" "}
          <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">
            vercel.com
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          L&apos;ensemble des contenus du site (textes, référentiel et questionnaire du Radar Digital, graphismes, logo) est la propriété de {l.legalName}, sauf mention contraire. Toute reproduction ou réutilisation sans autorisation écrite préalable est interdite.
        </p>
        <p>
          Les logos des clients cités restent la propriété de leurs titulaires respectifs et sont reproduits avec leur accord. Les référentiels mentionnés (EU Digital Maturity Assessment, DAMA-DMBOK, DigComp, CMMI) appartiennent à leurs éditeurs ; Blackwire s&apos;en inspire sans prétendre à une certification ni à un partenariat.
        </p>
      </section>

      <section>
        <h2>Nature du Radar Digital</h2>
        <p>
          Le Radar Digital est une auto-évaluation déclarative. Ses résultats, scores et recommandations sont fournis à titre indicatif, sur la base des réponses saisies ; ils ne constituent ni un audit ni un engagement de résultat. Un audit digital permet de les confirmer sur le terrain.
        </p>
      </section>

      <section>
        <h2>Données personnelles</h2>
        <p>
          Le traitement des données collectées sur ce site est décrit dans notre <a href="/politique-confidentialite">politique de confidentialité</a>.
        </p>
      </section>
    </LegalPage>
  );
}
