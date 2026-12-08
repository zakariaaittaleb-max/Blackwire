import React from "react";
import Image from "next/image";

interface ClientLogo {
  name: string;
  whiteSrc: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

const clientLogos: ClientLogo[] = [
  {
    name: "BMCI",
    whiteSrc: "/logos/white/bmci-icon.png",
    alt: "BMCI Groupe BNP Paribas",
    width: 120,
    height: 38,
    className: "h-7 sm:h-8 w-auto",
  },
  {
    name: "Jumia",
    whiteSrc: "/logos/white/jumia.png",
    alt: "Jumia",
    width: 140,
    height: 25,
    className: "h-5 sm:h-6 w-auto",
  },
  {
    name: "Lavazza",
    whiteSrc: "/logos/white/lavazza.png",
    alt: "Lavazza",
    width: 130,
    height: 32,
    className: "h-6 sm:h-7 w-auto",
  },
  {
    name: "Café ASTA",
    whiteSrc: "/logos/white/cafe-asta.png",
    alt: "Café ASTA",
    width: 110,
    height: 44,
    className: "h-8 sm:h-9 w-auto",
  },
];

export default function ClientLogos() {
  return (
    <section className="w-full pb-10 sm:pb-16 pt-6 sm:pt-10 px-6 max-w-6xl mx-auto translate-y-[20%]">
      <div className="flex flex-col items-center">
        {/* Section title matching reference structure & typography */}
        <p className="text-xs sm:text-[13px] text-[#D4D4D8] tracking-[0.02em] font-medium mb-8 sm:mb-10 text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
          Trusted by teams of every scale
        </p>

        {/* Client Logos Strip */}
        <div className="w-full flex items-center justify-center gap-10 sm:gap-16 md:gap-24 flex-wrap">
          {clientLogos.map((logo) => (
            <div
              key={logo.name}
              className="flex items-center justify-center transition-all duration-300 opacity-80 hover:opacity-100 hover:scale-105 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
            >
              {logo.name === "BMCI" ? (
                /* BMCI display with iconic stars + clean typography */
                <div className="flex items-center gap-2.5">
                  <Image
                    src={logo.whiteSrc}
                    alt={logo.alt}
                    width={36}
                    height={32}
                    className="h-6 sm:h-7 w-auto object-contain"
                  />
                  <span className="text-white font-bold tracking-tight text-base sm:text-lg">
                    BMCI
                  </span>
                </div>
              ) : (
                <Image
                  src={logo.whiteSrc}
                  alt={logo.alt}
                  width={logo.width}
                  height={logo.height}
                  className={`${logo.className} object-contain`}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
