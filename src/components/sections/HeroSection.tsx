"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { m, AnimatePresence } from "framer-motion";
import { useTheme } from "@/components/Providers";
import { useLang } from "@/contexts/LangContext";
import { ArrowDown, Download } from "lucide-react";

const HeroAtmosphereCanvas = dynamic(
  () =>
    import("@/components/three/HeroAtmosphereCanvas").then(
      (mod) => mod.HeroAtmosphereCanvas
    ),
  { ssr: false }
);

const BuilderDeck3D = dynamic(
  () =>
    import("@/components/three/BuilderDeck3D").then(
      (mod) => mod.BuilderDeck3D
    ),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: 185,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 300,
            height: 82,
            borderRadius: 999,
            background: "rgba(250, 247, 239, 0.16)",
            border: "1px solid rgba(255,255,255,0.22)",
          }}
        />
      </div>
    ),
  }
);

interface HeroData {
  title_en: string;
  title_id: string;
  subtitle_en: string;
  subtitle_id: string;
  cta_en: string;
  cta_id: string;
  badge_en: string;
  badge_id: string;
  image?: string | null;
  cv_url?: string | null;
}

interface Social {
  id: string;
  name: string;
  link: string;
  icon?: string | null;
}

const DEFAULT_HERO: HeroData = {
  title_en: "Ahmad Helmi Afandi",
  title_id: "Ahmad Helmi Afandi",
  subtitle_en: "Full-Stack Web Developer · Next.js, PWA & POS Systems",
  subtitle_id: "Full-Stack Web Developer · Next.js, PWA & Sistem POS",
  cta_en: "Explore Work",
  cta_id: "Lihat Karya",
  badge_en: "Available for work",
  badge_id: "Tersedia untuk proyek",
};

function KineticWord({
  text,
  accentOnHover = true,
}: {
  text: string;
  accentOnHover?: boolean;
}) {
  return (
    <span className="kinetic-word" aria-label={text}>
      {text.split("").map((char, idx) => {
        if (char === " ") {
          return (
            <span key={idx} style={{ display: "inline-block", width: "0.28em" }}>
              &nbsp;
            </span>
          );
        }
        const tilt = idx % 2 === 0 ? -9 : 9;
        return (
          <m.span
            key={`${char}-${idx}`}
            aria-hidden="true"
            className="kinetic-letter"
            whileHover={
              accentOnHover
                ? {
                    y: -9,
                    rotateZ: tilt,
                    scale: 1.08,
                    color: "var(--celestial-accent)",
                  }
                : undefined
            }
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
          >
            {char}
          </m.span>
        );
      })}
    </span>
  );
}

export function HeroSection({
  data,
}: {
  data?: HeroData | null;
  socials?: Social[] | null;
}) {
  const { theme } = useTheme();
  const { lang, t } = useLang();
  const hero = data || DEFAULT_HERO;

  const contentRef = useRef<HTMLDivElement>(null);
  const [verbIdx, setVerbIdx] = useState(0);
  // CRITICAL PERF FIX: sticky Hero inside <main> never leaves IntersectionObserver!
  // Track actual scrollY against viewport height so Hero WebGL pauses at 0% GPU the instant the curtain covers it!
  const [isHeroVisible, setIsHeroVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(true);

  const verbs = t.hero.verbs;

  useEffect(() => {
    if (!isHeroVisible || !isTabActive) return;
    const interval = window.setInterval(() => {
      setVerbIdx((prev) => (prev + 1) % verbs.length);
    }, 3200);
    return () => window.clearInterval(interval);
  }, [verbs.length, isHeroVisible, isTabActive]);

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const vh = Math.max(window.innerHeight, 1);
      const y = window.scrollY;
      const visible = y < vh * 1.08;
      setIsHeroVisible((prev) => (prev === visible ? prev : visible));

      // Zero-React-render GPU transform for smooth sticky depth recede
      const content = contentRef.current;
      if (content && visible) {
        const p = Math.min(1, Math.max(0, y / vh));
        const sc = 1 - p * 0.07;
        const ty = -p * 42;
        const op = 1 - p * 0.6;
        content.style.transform = `translate3d(0, ${ty}px, 0) scale(${sc})`;
        content.style.opacity = String(op);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    syncScroll();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const ownerName = useMemo(() => {
    const raw = lang === "en" ? hero.title_en : hero.title_id;
    return (raw || "AHMAD HELMI AFANDI").toUpperCase();
  }, [hero.title_en, hero.title_id, lang]);

  const active3D = isHeroVisible && isTabActive;
  const activeVerb = verbs[verbIdx] || verbs[0];

  return (
    <section
      id="home"
      aria-label="Hero"
      className="hero-atmosphere-stage"
      style={{
        // Hide compositing completely once fully buried behind curtain-sheet -> massive GPU win!
        visibility: isHeroVisible ? "visible" : "hidden",
      }}
    >
      {/* Living 3D Tropical Beach Horizon + Sun/Moon Arc */}
      <HeroAtmosphereCanvas theme={theme} active={active3D} variant="hero" />

      {/* Subtle atmospheric vignette for headline legibility */}
      <div className="hero-atmosphere-vignette" aria-hidden="true" />

      {/* Centered Editorial Composition */}
      <div ref={contentRef} className="hero-stage-content">
        {/* Micro-Mono Kicker */}
        <m.div
          className="hero-eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="hero-eyebrow-dot" />
          <span>
            {t.hero.kicker} {ownerName}
          </span>
        </m.div>

        {/* Giant Editorial Kinetic Serif Headline */}
        <m.h1
          className="hero-editorial-headline"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="hero-headline-line">
            <KineticWord text={t.hero.prefix} />
          </span>

          <span className="hero-headline-line hero-verb-slot">
            <AnimatePresence mode="wait">
              <m.span
                key={`${lang}-${activeVerb}`}
                initial={{ opacity: 0, y: 22, rotateX: -30 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: -20, rotateX: 30 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  display: "inline-block",
                  transformOrigin: "center bottom",
                }}
              >
                <KineticWord text={activeVerb} />
              </m.span>
            </AnimatePresence>
          </span>
        </m.h1>

        {/* Unified 3D Interactive Studio Radio (Fake Plastic Trees — Radiohead) */}
        <m.div
          className="hero-deck-wrap"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          <BuilderDeck3D theme={theme} lang={lang} active={active3D} />
          <p className="hero-deck-caption">{t.hero.deck_caption}</p>
        </m.div>

        {/* Subtle Secondary Quick Links */}
        <m.div
          className="hero-bottom-links"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <a href="#projects" className="hero-ghost-link">
            <span>
              {lang === "en"
                ? hero.cta_en || t.hero.cta_primary
                : hero.cta_id || t.hero.cta_primary}
            </span>
            <ArrowDown size={13} />
          </a>

          {hero.cv_url && (
            <a
              href={hero.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-ghost-link"
            >
              <Download size={13} />
              <span>{t.hero.cta_secondary}</span>
            </a>
          )}
        </m.div>
      </div>
    </section>
  );
}
