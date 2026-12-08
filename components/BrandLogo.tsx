/**
 * Logo Blackwire : le symbole à quatre quadrants (dont un jaune) suivi du nom.
 * Le symbole est posé sur un disque noir, il reste donc lisible sur fond clair comme sur fond sombre.
 */
export function BrandMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 192" className={className} aria-hidden focusable="false">
      <circle cx="96" cy="96" r="94" fill="#000000" stroke="#262626" strokeWidth="4" />
      <g transform="translate(16.5, 169.5) scale(0.08, -0.08)">
        <path fill="#FFFFFF" d="M700 1731 c-56 -17 -117 -56 -165 -105 -99 -102 -179 -316 -192 -513 -6 -91 -6 -92 18 -98 13 -3 105 -4 204 -3 l180 3 0 359 c0 231 -4 360 -10 362 -5 1 -21 -1 -35 -5z" />
        <path fill="#FFFFFF" d="M803 1734 c-8 -21 2 -699 11 -713 12 -18 487 -15 561 4 107 28 199 107 248 212 18 39 22 66 22 143 0 85 -3 101 -29 155 -54 109 -149 183 -265 205 -30 5 -164 10 -298 10 -214 0 -244 -2 -250 -16z" />
        <path fill="#EFBF04" d="M336 929 c-8 -40 -8 -782 0 -803 5 -14 33 -16 210 -16 l204 0 0 425 0 425 -204 0 -203 0 -7 -31z" />
        <path fill="#FFFFFF" d="M853 953 c-18 -2 -37 -12 -42 -21 -5 -9 -8 -197 -7 -417 l1 -400 230 -3 c335 -4 400 11 495 115 176 193 154 508 -47 662 -76 59 -103 64 -363 66 -129 2 -250 1 -267 -2z" />
      </g>
    </svg>
  );
}

export default function BrandLogo({ markClassName = "w-8 h-8", textClassName = "text-lg" }: { markClassName?: string; textClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark className={markClassName} />
      <span className={`font-bold tracking-[-0.03em] ${textClassName}`}>Blackwire</span>
    </span>
  );
}
