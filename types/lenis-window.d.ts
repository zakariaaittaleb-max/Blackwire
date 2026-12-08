import type Lenis from "lenis";

declare global {
  interface Window {
    /** Instance Lenis exposée par SmoothScroll, pour le défilement vers les ancres. */
    bwLenis?: Lenis;
  }
}

export {};
