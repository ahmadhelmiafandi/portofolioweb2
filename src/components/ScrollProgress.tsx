"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { m, useScroll, useSpring, AnimatePresence } from "framer-motion";
import { useLang } from "@/contexts/LangContext";

const CHAPTERS = [
  { id: "home", num: "00", en: "Home", idLabel: "Beranda" },
  { id: "projects", num: "01", en: "Projects", idLabel: "Proyek" },
  { id: "about", num: "02", en: "About", idLabel: "Tentang" },
  { id: "skills", num: "03", en: "Skills", idLabel: "Keahlian" },
  { id: "experience", num: "04", en: "Experience", idLabel: "Pengalaman" },
  { id: "certificates", num: "05", en: "Certificates", idLabel: "Sertifikat" },
  { id: "contact", num: "06", en: "Contact", idLabel: "Kontak" },
] as const;

export function ScrollProgress() {
  const pathname = usePathname();
  const { lang } = useLang();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    restDelta: 0.001,
  });

  const [activeId, setActiveId] = useState<string>("home");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [availableIds, setAvailableIds] = useState<string[]>(
    CHAPTERS.map((c) => c.id)
  );

  const isHome = pathname === "/";
  const isHiddenRoute =
    pathname?.startsWith("/admin") || pathname === "/portfolio";

  useEffect(() => {
    if (!isHome) return;

    const existing: string[] = [];
    const observers: IntersectionObserver[] = [];

    CHAPTERS.forEach((chapter) => {
      const el = document.getElementById(chapter.id);
      if (!el) return;
      existing.push(chapter.id);
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveId(chapter.id);
          }
        },
        { rootMargin: "-38% 0px -48% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    });

    const rafId = window.requestAnimationFrame(() => {
      if (existing.length > 0) setAvailableIds(existing);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      observers.forEach((o) => o.disconnect());
    };
  }, [isHome]);

  if (!mounted || isHiddenRoute) return null;

  const visibleChapters = CHAPTERS.filter((c) => availableIds.includes(c.id));

  const scrollToChapter = (id: string) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      if (id === "home") {
        window.scrollTo({ top: 0, behavior: "auto" });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
      }
      return;
    }
    if (id === "home") {
      window.dispatchEvent(
        new CustomEvent("studio-scroll-to", { detail: { target: 0 } })
      );
      return;
    }
    window.dispatchEvent(
      new CustomEvent("studio-scroll-to", { detail: { target: `#${id}` } })
    );
  };

  return (
    <>
      {/* 1. Clean Hairline Top Scroll Bar (No neon rainbow glow) */}
      <m.div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: "var(--accent)",
          transformOrigin: "0% 50%",
          scaleX: smoothProgress,
          zIndex: 9990,
          pointerEvents: "none",
        }}
      />

      {/* 2. Right-Edge Spatial Chapter Telemetry Rail (Desktop Home Only) */}
      {isHome && (
        <aside
          aria-label="Page chapters"
          className="chapter-scroll-rail"
          style={{
            position: "fixed",
            right: 18,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 75,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 14,
            padding: "14px 8px",
            borderRadius: 9999,
            background: "color-mix(in srgb, var(--glass-bg) 52%, transparent)",
            border: "1px solid var(--glass-border)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
          }}
        >
          {/* Vertical Progress Spine behind chapter nodes */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              right: 15,
              top: 20,
              bottom: 20,
              width: 1.5,
              background: "var(--border)",
              borderRadius: 999,
              overflow: "hidden",
              pointerEvents: "none",
            }}
          >
            <m.div
              style={{
                width: "100%",
                height: "100%",
                transformOrigin: "top center",
                scaleY: smoothProgress,
                background: "var(--accent)",
              }}
            />
          </div>

          {visibleChapters.map((ch) => {
            const isActive = activeId === ch.id;
            const isHovered = hoveredId === ch.id;
            const label = lang === "en" ? ch.en : ch.idLabel;

            return (
              <div
                key={ch.id}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {/* Floating Monospace Chapter Tooltip */}
                <AnimatePresence>
                  {isHovered && (
                    <m.span
                      initial={{ opacity: 0, x: 8, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="font-mono-tech"
                      style={{
                        position: "absolute",
                        right: 26,
                        whiteSpace: "nowrap",
                        padding: "5px 11px",
                        borderRadius: 9999,
                        fontSize: 10.5,
                        fontWeight: 600,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        background: "var(--glass-strong)",
                        border: "1px solid var(--glass-border)",
                        color: "var(--text-primary)",
                        boxShadow: "var(--shadow-sm)",
                        backdropFilter: "blur(14px)",
                        pointerEvents: "none",
                      }}
                    >
                      <span style={{ color: "var(--accent)", marginRight: 6 }}>
                        {ch.num}
                      </span>
                      {label}
                    </m.span>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  aria-label={`${ch.num} ${label}`}
                  onClick={() => scrollToChapter(ch.id)}
                  onMouseEnter={() => setHoveredId(ch.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{
                    position: "relative",
                    zIndex: 2,
                    width: 16,
                    height: 16,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      width: isActive ? 8 : isHovered ? 7 : 5,
                      height: isActive ? 8 : isHovered ? 7 : 5,
                      borderRadius: "50%",
                      background: isActive
                        ? "var(--accent)"
                        : isHovered
                          ? "var(--text-primary)"
                          : "var(--text-muted)",
                      transition: "all 0.2s ease",
                    }}
                  />
                </button>
              </div>
            );
          })}
        </aside>
      )}
    </>
  );
}
