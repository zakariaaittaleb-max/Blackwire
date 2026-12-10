"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { C } from "@/lib/theme";

/**
 * Radar animé en 3D légère : uniquement des transformations CSS (composées par le GPU),
 * sans WebGL ni modèle 3D à télécharger. Le plan est incliné en perspective, réagit au
 * pointeur, et le tracé passe d'un profil à l'autre pour montrer ce que mesure le radar.
 */

const AXES = ["Stratégie", "Infra", "Data", "Auto & IA", "Compétences"];
const PROFILES = [
  [62, 45, 38, 24, 51],
  [78, 70, 64, 46, 58],
  [44, 33, 71, 58, 36],
];
const SIZE = 400;
const CENTER = SIZE / 2;
const RADIUS = 150;
const TILT = 52;

function vertex(i: number, value: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
  const d = (value / 100) * RADIUS;
  return [CENTER + d * Math.cos(a), CENTER + d * Math.sin(a)];
}

const ring = (v: number) => AXES.map((_, i) => vertex(i, v).join(",")).join(" ");

function AxisChip({ index, value }: { index: number; value: MotionValue<number> }) {
  const label = useTransform(value, (v) => `${Math.round(v)}`);
  const [x, y] = vertex(index, 118);
  return (
    <div
      className="absolute"
      style={{
        left: `${(x / SIZE) * 100}%`,
        top: `${(y / SIZE) * 100}%`,
        // Le libellé reste face à l'écran malgré l'inclinaison du plan (« billboard »).
        transform: `translate(-50%, -50%) translateZ(36px) rotateX(-${TILT}deg)`,
      }}
    >
      <div
        className="rounded-xl px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm"
        style={{ background: "rgba(11,12,14,0.72)", border: "1px solid rgba(239,191,4,0.28)", boxShadow: "0 8px 24px rgba(0,0,0,0.45)" }}
      >
        <p className="text-[11px] font-medium tracking-wide" style={{ color: C.onNightMuted }}>
          {AXES[index]}
        </p>
        <p className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: C.gold }}>
          <motion.span>{label}</motion.span>
          <span className="text-[11px] font-medium opacity-60">/100</span>
        </p>
      </div>
    </div>
  );
}

export default function Radar3D() {
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState(0);
  const [visible, setVisible] = useState(true);

  // Une valeur animée par axe, avec un ressort pour des transitions organiques.
  const spring = { stiffness: 60, damping: 16, mass: 1 };
  const v0 = useSpring(PROFILES[0][0], spring);
  const v1 = useSpring(PROFILES[0][1], spring);
  const v2 = useSpring(PROFILES[0][2], spring);
  const v3 = useSpring(PROFILES[0][3], spring);
  const v4 = useSpring(PROFILES[0][4], spring);
  const values = [v0, v1, v2, v3, v4];
  const points = useTransform([v0, v1, v2, v3, v4], (vs: number[]) => vs.map((v, i) => vertex(i, v).join(",")).join(" "));

  // Inclinaison qui suit le pointeur.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-1, 1], [TILT + 7, TILT - 7]), { stiffness: 80, damping: 20 });
  const rz = useSpring(useTransform(px, [-1, 1], [-8, 8]), { stiffness: 80, damping: 20 });

  // N'anime que lorsque le radar est visible à l'écran.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !visible) return;
    const id = window.setInterval(() => setProfile((p) => (p + 1) % PROFILES.length), 3600);
    return () => window.clearInterval(id);
  }, [reduce, visible]);

  useEffect(() => {
    PROFILES[profile].forEach((v, i) => values[i].set(v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth) * 2 - 1);
      py.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  const global = useTransform([v0, v1, v2, v3, v4], (vs: number[]) => Math.round(vs.reduce((a, b) => a + b, 0) / vs.length));

  return (
    <div ref={wrap} className="relative w-full aspect-square select-none" style={{ perspective: 1100 }} aria-hidden>
      {/* Halo */}
      <div className="absolute inset-[8%] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(239,191,4,0.16), transparent 70%)" }} />

      <motion.div
        className="absolute inset-0"
        style={{ transformStyle: "preserve-3d", rotateX: reduce ? TILT : rx, rotateZ: reduce ? 0 : rz }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Socle : anneaux de maturité et rayons */}
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 w-full h-full" style={{ overflow: "visible" }}>
          <circle cx={CENTER} cy={CENTER} r={RADIUS + 34} fill="rgba(239,191,4,0.025)" stroke="rgba(245,243,238,0.08)" />
          {[20, 40, 60, 80, 100].map((v) => (
            <polygon key={v} points={ring(v)} fill="none" stroke="rgba(245,243,238,0.14)" strokeWidth={v === 100 ? 1.4 : 1} />
          ))}
          {AXES.map((_, i) => {
            const [x, y] = vertex(i, 100);
            return <line key={i} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgba(245,243,238,0.14)" />;
          })}
        </svg>

        {/* Balayage du radar */}
        <div
          className="absolute rounded-full"
          style={{
            inset: `${((CENTER - RADIUS - 34) / SIZE) * 100}%`,
            background: "conic-gradient(from 0deg, rgba(239,191,4,0.22), rgba(239,191,4,0) 22%, transparent 100%)",
            animation: reduce ? undefined : "bwGpuRadar 6s linear infinite",
            WebkitMaskImage: "radial-gradient(closest-side, black 98%, transparent 100%)",
            maskImage: "radial-gradient(closest-side, black 98%, transparent 100%)",
          }}
        />

        {/* Ombre portée du tracé sur le socle */}
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 w-full h-full" style={{ overflow: "visible", filter: "blur(6px)" }}>
          <motion.polygon points={points} fill="rgba(0,0,0,0.55)" />
        </svg>

        {/* Tracé, surélevé au-dessus du socle */}
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 w-full h-full" style={{ overflow: "visible", transform: "translateZ(28px)" }}>
          <defs>
            <linearGradient id="bw-radar-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFD84D" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#EFBF04" stopOpacity={0.18} />
            </linearGradient>
          </defs>
          <motion.polygon points={points} fill="url(#bw-radar-fill)" stroke={C.gold} strokeWidth={2.4} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 10px rgba(239,191,4,0.55))" }} />
        </svg>

        {AXES.map((_, i) => (
          <AxisChip key={i} index={i} value={values[i]} />
        ))}
      </motion.div>

      {/* Score global, au premier plan */}
      <div className="absolute left-1/2 bottom-[4%] -translate-x-1/2 rounded-full px-4 py-2 flex items-center gap-2.5 whitespace-nowrap backdrop-blur-md" style={{ background: "rgba(21,22,26,0.8)", border: "1px solid rgba(245,243,238,0.1)" }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: C.gold, boxShadow: `0 0 8px ${C.gold}` }} />
        <span className="text-[12.5px]" style={{ color: C.onNightMuted }}>
          Score global
        </span>
        <span className="text-[14px] font-bold tabular-nums" style={{ color: C.onNight }}>
          <motion.span>{global}</motion.span>/100
        </span>
      </div>
    </div>
  );
}
