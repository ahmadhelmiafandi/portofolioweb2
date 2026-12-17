"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { m } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import { useTheme } from "@/components/Providers";
import { containerVariants, itemRevealUp } from "@/lib/motion";
import { Download, ArrowUpRight } from "lucide-react";

const Lanyard3DCanvas = dynamic(
  () =>
    import("@/components/three/Lanyard3DCanvas").then(
      (mod) => mod.Lanyard3DCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          width: "100%",
          maxWidth: 360,
          height: 390,
          borderRadius: 24,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          margin: "0 auto",
        }}
      />
    ),
  }
);

interface AboutData {
  description_en: string;
  description_id: string;
  image?: string | null;
}

interface DynamicStats {
  yearsExp: number;
  projectsCount: number;
  certsCount: number;
}

const DEFAULT_ABOUT: AboutData = {
  description_en:
    "I'm a Full-Stack Web Developer building web applications, offline-capable PWAs, and custom POS systems.\n\nI work across the stack—from database schemas and backend APIs to responsive frontends—focusing on fast load times, clear code, and reliable daily operations.",
  description_id:
    "Saya Full-Stack Web Developer yang membangun aplikasi web, PWA, dan sistem kasir (POS) custom.\n\nSaya mengerjakan sisi backend hingga frontend—mulai dari perancangan database dan API sampai antarmuka yang cepat dan mudah dipakai sehari-hari.",
};

export function AboutSection({
  data,
  ownerName = "Ahmad Helmi Afandi",
  location = "Jepara, ID",
  badgeText,
  cvUrl,
  stats,
}: {
  data?: AboutData | null;
  ownerName?: string;
  location?: string;
  badgeText?: string;
  cvUrl?: string | null;
  stats?: DynamicStats;
}) {
  const { lang, t } = useLang();
  const { theme } = useTheme();
  const about = data || DEFAULT_ABOUT;
  const desc = lang === "en" ? about.description_en : about.description_id;
  const paragraphs = useMemo(
    () => desc.split(/\n\n+/).filter(Boolean),
    [desc]
  );

  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obsActive = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.02 }
    );
    const obsNear = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          obsNear.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    obsActive.observe(el);
    obsNear.observe(el);
    return () => {
      obsActive.disconnect();
      obsNear.disconnect();
    };
  }, []);

  const metricItems = useMemo(
    () => [
      {
        value: `${Math.max(stats?.yearsExp || 3, 1)}+`,
        label: lang === "en" ? "Years Exp" : "Tahun Pengalaman",
      },
      {
        value: `${Math.max(stats?.projectsCount || 6, 1)}+`,
        label: lang === "en" ? "Projects" : "Proyek",
      },
      {
        value: `${Math.max(stats?.certsCount || 3, 1)}+`,
        label: lang === "en" ? "Certificates" : "Sertifikat",
      },
    ],
    [lang, stats]
  );

  return (
    <section id="about" ref={sectionRef} className="section">
      <div className="container">
        {/* Chapter Header Bar */}
        <div className="chapter-bar">
          <div className="chapter-kicker">
            <span className="chapter-dot" />
            <span>{t.about.kicker}</span>
          </div>
          <span className="chapter-index">{t.about.chapter}</span>
        </div>

        {/* 2-Column Editorial Split */}
        <m.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
            gap: "clamp(32px, 5vw, 72px)",
            alignItems: "center",
          }}
        >
          {/* Left: True 3D Interactive Flippable Lanyard Pass */}
          <m.div
            variants={itemRevealUp}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {nearViewport ? (
              <Lanyard3DCanvas
                image={about.image || "/uploads/hero-cutout.png"}
                name={ownerName}
                location={location}
                badgeText={badgeText || t.nav.available}
                theme={theme}
                active={inView}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  maxWidth: 460,
                  height: 440,
                  borderRadius: 24,
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                }}
              />
            )}

            <p
              className="font-mono-tech"
              style={{
                marginTop: 12,
                fontSize: 11,
                letterSpacing: "0.08em",
                color: "var(--text-muted)",
                textAlign: "center",
              }}
            >
              {t.about.badge_caption}
            </p>
          </m.div>

          {/* Right: Editorial Bio & Live Metrics */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <m.span
              variants={itemRevealUp}
              className="font-mono-tech"
              style={{
                fontSize: 12,
                letterSpacing: "0.06em",
                color: "var(--text-muted)",
              }}
            >
              {t.about.eyebrow}
            </m.span>

            <m.h2 variants={itemRevealUp} className="editorial-heading">
              {t.about.title}
              <span className="editorial-heading-muted">{t.about.title_muted}</span>
            </m.h2>

            {/* Lead & Secondary Bio Hierarchy */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {paragraphs.map((para, i) => (
                <m.p
                  key={i}
                  variants={itemRevealUp}
                  style={{
                    color: i === 0 ? "var(--text-primary)" : "var(--text-secondary)",
                    fontSize: i === 0 ? "clamp(16px, 1.5vw, 18.5px)" : 15,
                    fontWeight: i === 0 ? 500 : 400,
                    lineHeight: i === 0 ? 1.65 : 1.75,
                    margin: 0,
                  }}
                >
                  {para}
                </m.p>
              ))}
            </div>

            {/* Dynamic Database Stats Row */}
            <m.div
              variants={itemRevealUp}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: "clamp(8px, 2vw, 12px)",
                marginTop: 4,
              }}
            >
              {metricItems.map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: "clamp(11px, 3vw, 16px) clamp(8px, 2.2vw, 14px)",
                    borderRadius: 16,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    boxShadow: "var(--shadow-sm)",
                    minWidth: 0,
                  }}
                >
                  <div
                    className="font-serif-editorial"
                    style={{
                      fontSize: "clamp(21px, 3vw, 32px)",
                      fontWeight: 700,
                      color: "var(--accent)",
                      lineHeight: 1.1,
                    }}
                  >
                    {item.value}
                  </div>
                  <div
                    className="font-mono-tech"
                    style={{
                      fontSize: "clamp(9px, 2.1vw, 10.5px)",
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginTop: 6,
                      lineHeight: 1.35,
                      wordBreak: "break-word",
                    }}
                  >
                    {item.label}
                  </div>
                </div>
              ))}
            </m.div>

            {/* Actions */}
            <m.div
              variants={itemRevealUp}
              style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}
            >
              <a
                href={cvUrl || "/api/cv/download"}
                download={!cvUrl}
                target={cvUrl ? "_blank" : undefined}
                rel={cvUrl ? "noopener noreferrer" : undefined}
                className="btn-primary"
              >
                <Download size={15} />
                <span>{lang === "en" ? "Download CV" : "Unduh CV"}</span>
              </a>
              <Link href="/portfolio" className="btn-secondary">
                <span>{lang === "en" ? "Printable CV" : "Versi CV Cetak"}</span>
                <ArrowUpRight size={15} />
              </Link>
            </m.div>
          </div>
        </m.div>
      </div>
    </section>
  );
}
