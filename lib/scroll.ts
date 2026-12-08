/**
 * Shared scroll-to-section utility used by Header and SiteFooter.
 * Uses Lenis smooth scroll when available, falls back to native.
 */
export function scrollToSection(id: string) {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/") {
    const el = document.getElementById(id);
    if (el) {
      const lenis = (window as any).lenis;
      if (lenis) {
        lenis.scrollTo(el, {
          duration: 1.4,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
      } else {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  } else {
    window.location.href = `/#${id}`;
  }
}
