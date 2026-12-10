import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { company } from "@/config/company";
import { ANALYTICS_ENABLED } from "@/lib/analytics";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Données collectées par Blackwire via le Radar Digital et le formulaire de contact, finalités, durée de conservation et droits (loi 09-08).",
  alternates: { canonical: "/politique-confidentialite" },
};

export default function PolitiqueConfidentialite() {
  const l = company.legal;
  return (
    <LegalPage title="Politique de confidentialité" updated="décembre 2026">
      <section>
        <p>
          {l.legalName} attache une grande importance à la protection de vos données personnelles. Cette politique explique quelles données nous collectons sur {company.domain}, pourquoi, combien de temps nous les gardons et comment exercer vos droits, conformément à la loi n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère personnel.
        </p>
      </section>

      <section>
        <h2>Responsable du traitement</h2>
        <p>
          {l.legalName}
          {l.address ? `, ${l.address}` : `, ${l.city}`}. Contact : <a href={`mailto:${company.email}`}>{company.email}</a> · {company.phone.display}.
        </p>
        {l.cndpNumber && <p>Traitement déclaré auprès de la CNDP sous le n° {l.cndpNumber}.</p>}
      </section>

      <section>
        <h2>Données collectées</h2>
        <ul>
          <li>
            <strong>Radar Digital</strong> : secteur d&apos;activité, taille de l&apos;organisation, réponses au questionnaire, nom, adresse e-mail, téléphone ou WhatsApp, fonction et format de rendez-vous souhaité.
          </li>
          <li>
            <strong>Formulaire de contact</strong> : nom, adresse e-mail, sujet et contenu du message.
          </li>
          <li>
            <strong>Navigation</strong> : vos réponses au Radar sont gardées temporairement dans votre navigateur (stockage de session) pour que vous ne les perdiez pas en rechargeant la page ; elles disparaissent à la fermeture de l&apos;onglet. Nous mesurons aussi les performances techniques du site (vitesse d&apos;affichage) de façon anonyme. Nous n&apos;utilisons pas de cookies publicitaires.
          </li>
          {ANALYTICS_ENABLED && (
          <li>
            <strong>Mesure d&apos;audience</strong> : uniquement si vous l&apos;acceptez dans le bandeau prévu à cet effet, nous utilisons Google Analytics (via Google Tag Manager), de Google Ireland Ltd / Google LLC, pour connaître les pages consultées, la provenance des visites et les étapes du Radar atteintes. Ces statistiques déposent des cookies (_ga, _ga_*) conservés 13 mois au plus. Aucun nom, e-mail ou numéro de téléphone n&apos;est transmis à Google, et le partage de données publicitaires est désactivé. Sans votre accord, aucun cookie de mesure n&apos;est déposé. Vous pouvez changer d&apos;avis à tout moment avec le lien « Gérer les cookies » en bas de chaque page.
          </li>
          )}
        </ul>
      </section>

      <section>
        <h2>Finalités et base légale</h2>
        <p>Vos données servent uniquement à :</p>
        <ul>
          <li>calculer et vous communiquer les résultats de votre Radar Digital ;</li>
          <li>vous rappeler pour en parler et organiser un éventuel rendez-vous ;</li>
          <li>répondre à vos demandes envoyées par le formulaire de contact ;</li>
          <li>améliorer le Radar Digital à partir de statistiques agrégées et anonymes.</li>
        </ul>
        <p>Pour le Radar Digital, le traitement repose sur votre consentement, exprimé en cochant la case prévue avant l&apos;envoi. Pour le formulaire de contact, il repose sur votre demande, à laquelle nous répondons. Vos données ne sont ni vendues ni cédées à des tiers à des fins commerciales.</p>
      </section>

      <section>
        <h2>Destinataires et hébergement</h2>
        <p>
          Les données sont accessibles à l&apos;équipe de {company.name} chargée du suivi commercial. Nous faisons appel à des prestataires techniques qui les traitent pour notre compte : Vercel Inc. (hébergement du site, États-Unis), Supabase Inc. (base de données des demandes, hébergée dans l&apos;Union européenne), Hostinger International (messagerie professionnelle) et, si vous l&apos;acceptez, Google (mesure d&apos;audience). Les demandes sont également enregistrées dans notre outil de gestion de la relation client (Odoo). Vos données peuvent donc être traitées hors du Maroc, auprès de prestataires qui s&apos;engagent contractuellement à les protéger.
        </p>
      </section>

      <section>
        <h2>Durée de conservation</h2>
        <p>
          Les données d&apos;un prospect sans suite commerciale sont conservées {company.leadRetention}, puis supprimées. Si une relation commerciale s&apos;engage, elles sont conservées pendant la durée de cette relation et selon les obligations légales applicables.
        </p>
      </section>

      <section>
        <h2>Vos droits</h2>
        <p>
          Vous disposez d&apos;un droit d&apos;accès, de rectification et d&apos;opposition au traitement de vos données (articles 7, 8 et 9 de la loi 09-08), ainsi que du droit de retirer votre consentement à tout moment. Pour les exercer, écrivez à <a href={`mailto:${company.email}`}>{company.email}</a> en précisant votre demande ; nous y répondons dans les meilleurs délais.
        </p>
        <p>
          Vous pouvez également adresser une réclamation à la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP) :{" "}
          <a href="https://www.cndp.ma" target="_blank" rel="noopener noreferrer">
            www.cndp.ma
          </a>
          .
        </p>
      </section>

      <section>
        <h2>Sécurité</h2>
        <p>
          Les échanges avec le site sont chiffrés (HTTPS). L&apos;accès aux données est limité aux personnes qui en ont besoin pour assurer le suivi de votre demande.
        </p>
      </section>
    </LegalPage>
  );
}
