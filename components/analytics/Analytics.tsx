"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { GA_ID, GTM_ID } from "@/lib/analytics";

/**
 * Charge Google Tag Manager (ou, à défaut, GA4 en direct) après l'hydratation, pour ne pas
 * ralentir le premier affichage. Les valeurs de consentement par défaut ont déjà été posées
 * par le script de <head> (voir app/layout.tsx). Jamais sur /admin : l'espace interne n'est pas mesuré.
 */
export default function Analytics() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  if (GTM_ID) {
    return (
      <>
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
      </>
    );
  }
  if (GA_ID) {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="ga4" strategy="afterInteractive">
          {`gtag('js', new Date()); gtag('config', '${GA_ID}');`}
        </Script>
      </>
    );
  }
  return null;
}
