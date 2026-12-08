"use client";

import React, { useEffect } from "react";
import Lenis from "lenis";

/**
 * Momentum Coasting / Inertia Smooth Scroll Configuration
 */
const SMOOTH_SCROLL_CONFIG = {
  LERP: 0.07,
  WHEEL_MULTIPLIER: 1.6,
  TOUCH_MULTIPLIER: 1.0,
  SMOOTH_WHEEL: true,
  SYNC_TOUCH: false,
};

interface SmoothScrollProps {
  children: React.ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
  useEffect(() => {
    // Direct Lenis instance
    const lenis = new Lenis({
      lerp: SMOOTH_SCROLL_CONFIG.LERP,
      wheelMultiplier: SMOOTH_SCROLL_CONFIG.WHEEL_MULTIPLIER,
      touchMultiplier: SMOOTH_SCROLL_CONFIG.TOUCH_MULTIPLIER,
      smoothWheel: SMOOTH_SCROLL_CONFIG.SMOOTH_WHEEL,
      syncTouch: SMOOTH_SCROLL_CONFIG.SYNC_TOUCH,
      respectReducedMotion: true,
      autoRaf: false,
    });

    (window as any).lenis = lenis;

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Handle initial hash navigation (e.g. returning from /contact to /#expertises)
    if (window.location.hash) {
      const hashId = window.location.hash.substring(1);
      
      // We use a small timeout to let the DOM fully render before scrolling
      setTimeout(() => {
        const targetElement = document.getElementById(hashId);
        if (targetElement) {
          // Instantly snap to the position without animation, acting like native hash nav
          lenis.scrollTo(targetElement, { immediate: true });
        }
        
        // Strip the annoying hash from the URL without reloading the page
        window.history.replaceState(null, "", window.location.pathname);
      }, 150);
    }

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      delete (window as any).lenis;
    };
  }, []);

  return <>{children}</>;
}