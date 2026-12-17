"use client";

import { useEffect, useState } from "react";

/**
 * Non-blocking Atmospheric First-Visit Reveal (<= 380ms)
 * Replaces the previous 1400ms full-screen blocker so LCP & perceived speed stay crisp.
 */
export function LoadingScreen() {
  const [revealing, setRevealing] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (sessionStorage.getItem("helmi-studio-revealed")) {
      return;
    }

    sessionStorage.setItem("helmi-studio-revealed", "1");
    const rafId = window.requestAnimationFrame(() => setRevealing(true));
    const timer = window.setTimeout(() => setRevealing(false), 380);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, []);

  if (!revealing) return null;

  return (
    <div
      aria-hidden="true"
      className="atmospheric-veil"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
      }}
    />
  );
}
