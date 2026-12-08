import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Blackwire",
  description:
    "De l'intégration ERP à l'infrastructure robuste, nous concevons des solutions techniques qui s'adaptent à vos opérations, et non l'inverse.",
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
      </body>
    </html>
  );
}
