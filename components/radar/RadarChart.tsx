"use client";

import { motion, useReducedMotion } from "framer-motion";

export interface RadarDatum {
  label: string;
  /** Score sur 100. */
  score: number;
}

/** Repère de comparaison tracé en contour, sans remplissage. */
export interface RadarOverlay {
  id: string;
  label: string;
  /** Un score sur 100 par axe, dans l'ordre de `data`. */
  scores: number[];
  /** "primary" : tirets longs, couleur encre ; "secondary" : pointillés, couleur atténuée. */
  variant: "primary" | "secondary";
}

export const OVERLAY_DASH: Record<RadarOverlay["variant"], string> = { primary: "7 5", secondary: "1.5 4.5" };

/** Couleur d'un repère selon le fond, reprise de la palette du radar. */
export function overlayColor(variant: RadarOverlay["variant"], tone: "dark" | "light"): string {
  if (variant === "primary") return tone === "dark" ? "#F5F3EE" : "#16171A";
  return tone === "dark" ? "rgba(245,243,238,0.6)" : "#6B6E76";
}

interface Props {
  data: RadarDatum[];
  /** Repères de comparaison (Maroc, UE…), tracés en contour sous les libellés. */
  overlays?: RadarOverlay[];
  size?: number;
  /** "dark" : sur fond nuit (cockpit) ; "light" : sur fond ivoire. */
  tone?: "dark" | "light";
  /** Affiche les valeurs à côté des libellés. */
  showValues?: boolean;
  /** Anime le tracé à l'apparition. */
  animate?: boolean;
  className?: string;
  title?: string;
}

const RINGS = [20, 40, 60, 80, 100];
const RING_LABELS = ["Initial", "Géré", "Défini", "Mesuré", "Optimisé"];

/**
 * Graphique radar en SVG pur : pas de librairie de graphiques, rendu net à toutes les tailles,
 * et lisible par les lecteurs d'écran grâce au tableau de données caché.
 */
export default function RadarChart({
  data,
  overlays = [],
  size = 420,
  tone = "dark",
  showValues = true,
  animate = true,
  className,
  title = "Radar de maturité digitale",
}: Props) {
  const reduce = useReducedMotion();
  const pad = 86;
  const c = size / 2;
  const r = c - pad;
  const n = data.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const point = (i: number, value: number) => {
    const a = angle(i);
    const d = (Math.max(0, Math.min(100, value)) / 100) * r;
    return [c + d * Math.cos(a), c + d * Math.sin(a)] as const;
  };

  const ink = tone === "dark" ? "#F5F3EE" : "#16171A";
  const muted = tone === "dark" ? "rgba(245,243,238,0.55)" : "#6B6E76";
  const grid = tone === "dark" ? "rgba(245,243,238,0.12)" : "rgba(22,23,26,0.12)";
  const gold = "#EFBF04";

  // Un plancher visuel de 4 évite qu'un axe à 0 réduise le polygone à une ligne invisible.
  const polygon = data.map((d, i) => point(i, Math.max(d.score, 4)).join(",")).join(" ");
  const ringPolygon = (v: number) => data.map((_, i) => point(i, v).join(",")).join(" ");
  const play = animate && !reduce;

  return (
    <figure className={className} style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" role="img" aria-label={title} style={{ display: "block", overflow: "visible" }}>
        {/* Anneaux de maturité */}
        {RINGS.map((v, idx) => (
          <polygon key={v} points={ringPolygon(v)} fill="none" stroke={grid} strokeWidth={idx === RINGS.length - 1 ? 1.4 : 1} />
        ))}
        {/* Rayons */}
        {data.map((_, i) => {
          const [x, y] = point(i, 100);
          return <line key={`a${i}`} x1={c} y1={c} x2={x} y2={y} stroke={grid} strokeWidth={1} />;
        })}

        {/* Zone mesurée */}
        <motion.g
          initial={play ? { scale: 0.2, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          style={{ transformOrigin: `${c}px ${c}px` }}
        >
          <polygon points={polygon} fill={gold} fillOpacity={tone === "dark" ? 0.2 : 0.28} stroke={gold} strokeWidth={2.2} strokeLinejoin="round" />
          {data.map((d, i) => {
            const [x, y] = point(i, Math.max(d.score, 4));
            return <circle key={`p${i}`} cx={x} cy={y} r={4.5} fill={gold} stroke={tone === "dark" ? "#0B0C0E" : "#FFFFFF"} strokeWidth={2} />;
          })}
        </motion.g>

        {/* Repères de comparaison : contour seul, pour laisser le tracé du répondant au premier plan */}
        {overlays.map((o) => (
          <polygon
            key={o.id}
            data-overlay={o.id}
            points={o.scores.map((v, i) => point(i, Math.max(v, 4)).join(",")).join(" ")}
            fill="none"
            stroke={overlayColor(o.variant, tone)}
            strokeWidth={1.6}
            strokeDasharray={OVERLAY_DASH[o.variant]}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Libellés des anneaux, le long du premier rayon */}
        {RINGS.map((v, idx) => {
          const [x, y] = point(0, v - 10);
          return (
            <text
              key={`l${v}`}
              x={x + 6}
              y={y + 3}
              fontSize={9.5}
              fill={muted}
              stroke={tone === "dark" ? "#0B0C0E" : "#F7F5F0"}
              strokeWidth={3}
              paintOrder="stroke"
              style={{ letterSpacing: "0.04em" }}
            >
              {RING_LABELS[idx]}
            </text>
          );
        })}
        {/* Libellés des axes */}
        {data.map((d, i) => {
          const a = angle(i);
          const [x, y] = point(i, 100);
          const cos = Math.cos(a);
          const sin = Math.sin(a);
          const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
          const lx = x + cos * 14;
          const ly = y + sin * 16 + (sin > 0.2 ? 10 : sin < -0.2 ? -14 : -4);
          return (
            <g key={`t${i}`}>
              <text x={lx} y={ly} textAnchor={anchor} fontSize={13} fontWeight={600} fill={ink}>
                {d.label}
              </text>
              {showValues && (
                <text x={lx} y={ly + 17} textAnchor={anchor} fontSize={12.5} fill={gold} fontWeight={700} style={{ fontVariantNumeric: "tabular-nums" }}>
                  {Math.round(d.score)}/100
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        {overlays.length > 0 && (
          <thead>
            <tr>
              <th scope="col">Axe</th>
              <th scope="col">Score</th>
              {overlays.map((o) => (
                <th key={o.id} scope="col">
                  Repère {o.label}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {data.map((d, i) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{Math.round(d.score)} sur 100</td>
              {overlays.map((o) => (
                <td key={o.id}>{Math.round(o.scores[i])} sur 100</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
