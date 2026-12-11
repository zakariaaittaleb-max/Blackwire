import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import WhatsAppButton from "@/components/WhatsAppButton";
import { company } from "@/config/company";
import Analytics from "@/components/analytics/Analytics";
import ConsentBanner from "@/components/analytics/ConsentBanner";
import ContactClickTracker from "@/components/analytics/ContactClickTracker";
import JsonLd from "@/components/JsonLd";
import { ANALYTICS_ENABLED, consentBootstrapScript } from "@/lib/analytics";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";

/** Codes de validation Search Console et Bing Webmaster Tools (facultatifs, voir docs/seo-geo.md). */
const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? "sFTVGQwDGhPHyXhmdr9nA0vGTLIevMrFi7sR5jT7UKs";
const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(company.url),
  title: {
    default: "Blackwire | Radar Digital : mesurez votre maturité digitale et IA",
    template: "%s · Blackwire",
  },
  description:
    "Radar Digital gratuit : en 5 minutes, mesurez la maturité digitale et IA de votre organisation sur 5 axes. Score, feuille de route et rappel sous 48 h au Maroc.",
  applicationName: "Blackwire",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Blackwire",
    url: company.url,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  alternates: { canonical: "/" },
  verification: {
    ...(googleVerification ? { google: googleVerification } : {}),
    ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} min-h-full bg-black text-white antialiased`}
    >
      <head>
        {ANALYTICS_ENABLED && <script dangerouslySetInnerHTML={{ __html: consentBootstrapScript() }} />}
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
      </head>
      <body className="min-h-full flex flex-col bg-black text-white selection:bg-[#EFBF04] selection:text-black">
        <SmoothScroll>{children}</SmoothScroll>
        <WhatsAppButton />
        <ConsentBanner />
        <ContactClickTracker />
        <Analytics />
      </body>
    </html>
  );
}
