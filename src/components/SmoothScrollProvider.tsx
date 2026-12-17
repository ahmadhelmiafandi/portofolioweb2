"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

interface ScrollEventDetail {
  target: number | string;
}

/**
 * Atmospheric Smooth Inertia Scroll Engine (Lenis).
 * - Velvet damped inertia physics (lerp: 0.085) tailored to 3D parallax & sticky curtain reveal.
 * - Automatically disabled on /admin/*, /portfolio (print CV), and prefers-reduced-motion.
 * - Intercepts in-page anchor links and "studio-scroll-to" events for seamless easing.
 */
export function SmoothScrollProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isExcludedRoute =
      pathname?.startsWith("/admin") || pathname === "/portfolio";
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (isExcludedRoute || reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.16,
      wheelMultiplier: 1.15,
      smoothWheel: true,
      autoRaf: true,
      anchors: false,
    });

    const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const handleStudioScroll = (e: Event) => {
      const custom = e as CustomEvent<ScrollEventDetail>;
      const target = custom.detail?.target;
      if (target === undefined) return;
      lenis.scrollTo(target, {
        duration: 1.25,
        easing: easeOutExpo,
        offset: typeof target === "string" ? -16 : 0,
      });
    };

    const handleAnchorClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const anchor = e.target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;

      // Only intercept same-page hash navigation (#section or /#section when already on /)
      let hash = "";
      if (href.startsWith("#") && href.length > 1) {
        hash = href;
      } else if (href.startsWith("/#") && pathname === "/") {
        hash = href.slice(1);
      }
      if (!hash) return;

      if (hash === "#home") {
        e.preventDefault();
        lenis.scrollTo(0, { duration: 1.25, easing: easeOutExpo });
        window.history.replaceState(null, "", "/");
        return;
      }

      const targetEl = document.querySelector(hash);
      if (targetEl instanceof HTMLElement) {
        e.preventDefault();
        lenis.scrollTo(targetEl, {
          duration: 1.2,
          easing: easeOutExpo,
          offset: -16,
        });
        window.history.replaceState(null, "", hash);
      }
    };

    window.addEventListener("studio-scroll-to", handleStudioScroll);
    document.addEventListener("click", handleAnchorClick);

    return () => {
      window.removeEventListener("studio-scroll-to", handleStudioScroll);
      document.removeEventListener("click", handleAnchorClick);
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
