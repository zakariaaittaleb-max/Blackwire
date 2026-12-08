import React from "react";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="w-full flex-1 flex flex-col items-center justify-center px-6 sm:px-8 py-6 sm:py-8 lg:py-10 text-center relative">
      {/* Headline & Subtitle container (under 3D model, z-10) */}
      <div className="max-w-4xl mx-auto flex flex-col items-center -translate-y-[35%] relative z-10">
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-[78px] xl:text-[84px] font-bold text-white tracking-[-0.035em] leading-[1.06] sm:leading-[1.05] max-w-3xl lg:max-w-4xl text-balance">
          Vos opérations sur un seul système. Enfin.
        </h1>

        <p className="mt-6 sm:mt-7 text-sm sm:text-base md:text-[17px] text-[#D4D4D8] max-w-2xl leading-relaxed sm:leading-[1.65] font-normal tracking-[-0.01em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          De l&apos;intégration ERP à l&apos;infrastructure robuste, nous concevons des solutions techniques qui s&apos;adaptent à vos opérations, et non l&apos;inverse.
        </p>
      </div>

      {/* CTA Button: Independent stacking layer at z-index 9999 (above 3D model, hover reveal circle, and everything) */}
      <div
        className="mt-8 sm:mt-10 flex items-center justify-center -translate-y-[195%] relative pointer-events-auto"
        style={{ zIndex: 9999 }}
      >
        <Link
          href="/contact"
          className="group inline-flex items-center justify-center gap-2.5 bg-[#EFBF04] text-[#000000] font-semibold text-sm sm:text-[15px] px-8 py-3.5 sm:px-9 sm:py-4 rounded-full hover:brightness-105 active:scale-[0.98] transition-all duration-200 shadow-[0_0_30px_rgba(239,191,4,0.25)] pointer-events-auto"
        >
          <span>Prendre contact</span>
          <svg
            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2.2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7 17L17 7H9M17 7V15"
            />
          </svg>
        </Link>
      </div>
    </section>
  );
}
