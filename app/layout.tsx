import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import WhatsAppButton from "@/components/WhatsAppButton";
import { company } from "@/config/company";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(company.url),
  title: {
    default: "Blackwire — Radar Digital : mesurez votre maturité digitale et IA",
    template: "%s · Blackwire",
  },
  description:
    "En 5 minutes, le Radar Digital Blackwire évalue votre organisation sur 5 axes — digitalisation, infrastructure et ERP, données, automatisation et IA, compétences — et un consultant vous rappelle sous 48 h. Visio ou présentiel partout au Maroc.",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Blackwire",
    url: company.url,
  },
  alternates: { canonical: "/" },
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
    
      <body className="min-h-full flex flex-col bg-black text-white selection:bg-[#EFBF04] selection:text-black">
        <SmoothScroll>{children}</SmoothScroll>
        <WhatsAppButton />
      </body>
    </html>
  );
}
