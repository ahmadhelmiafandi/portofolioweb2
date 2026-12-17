"use client";

import { useRef, useEffect } from "react";
import { m } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import { formatDate } from "@/lib/utils";
import { Briefcase, MapPin, Calendar } from "lucide-react";

interface Experience {
  id: string;
  title_en: string;
  title_id: string;
  company: string;
  location?: string | null;
  start_date: string | Date;
  end_date?: string | Date | null;
  description_en: string;
  description_id: string;
}

const DEFAULT_EXPERIENCES: Experience[] = [
  {
    id: "1",
    title_en: "Full-Stack Developer",
    title_id: "Pengembang Full-Stack",
    company: "Freelance",
    location: "Remote",
    start_date: "2023-01-01",
    end_date: null,
    description_en:
      "Building custom web applications, PWAs, and POS systems for clients across Indonesia. Specialized in Next.js, PostgreSQL, and modern UI engineering.",
    description_id:
      "Membangun aplikasi web custom, PWA, dan sistem POS untuk klien di seluruh Indonesia menggunakan Next.js, PostgreSQL, dan antarmuka modern.",
  },
  {
    id: "2",
    title_en: "Frontend Developer",
    title_id: "Pengembang Frontend",
    company: "Duta Solusi",
    location: "Jakarta, Indonesia",
    start_date: "2021-06-01",
    end_date: "2022-12-01",
    description_en:
      "Developed and maintained frontend architectures for company products using React and Vue.js.",
    description_id:
      "Mengembangkan dan memelihara arsitektur frontend produk perusahaan menggunakan React dan Vue.js.",
  },
  {
    id: "3",
    title_en: "Junior Web Developer",
    title_id: "Pengembang Web Junior",
    company: "Startup Digital",
    location: "Bandung, Indonesia",
    start_date: "2020-01-01",
    end_date: "2021-05-01",
    description_en:
      "Started career building responsive company portals and custom PHP/JavaScript web solutions.",
    description_id:
      "Memulai karir membangun portal perusahaan responsif serta solusi web berbasis PHP dan JavaScript.",
  },
];

export function ExperienceSection({ data }: { data?: Experience[] | null }) {
  const { lang, t } = useLang();
  const spineRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const experiences = data && data.length > 0 ? data : DEFAULT_EXPERIENCES;

  useEffect(() => {
    let rafId = 0;
    const updateBeam = () => {
      rafId = 0;
      const spine = spineRef.current;
      const beam = beamRef.current;
      if (!spine || !beam) return;
      const rect = spine.getBoundingClientRect();
      const vh = Math.max(window.innerHeight, 1);
      const start = vh * 0.78;
      const end = vh * 0.65;
      const total = Math.max(rect.height + (start - end), 1);
      const progress = Math.min(1, Math.max(0, (start - rect.top) / total));
      beam.style.transform = `scaleY(${progress})`;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateBeam);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateBeam();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section id="experience" className="section">
      <div className="container">
        {/* Chapter Header Bar */}
        <div className="chapter-bar">
          <div className="chapter-kicker">
            <span className="chapter-dot" />
            <span>{t.experience.kicker}</span>
          </div>
          <span className="chapter-index">{t.experience.chapter}</span>
        </div>

        {/* Heading */}
        <m.h2
          className="editorial-heading"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          style={{ marginBottom: "clamp(36px, 5vw, 56px)" }}
        >
          {t.experience.title}
          <span className="editorial-heading-muted">
            {t.experience.title_muted}
          </span>
        </m.h2>

        {/* 3D Depth Career Spine */}
        <div
          ref={spineRef}
          className="perspective-stage"
          style={{ maxWidth: 880, margin: "0 auto", position: "relative" }}
        >
          {/* Base rail */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 19,
              top: 12,
              bottom: 12,
              width: 2,
              background: "var(--border)",
              borderRadius: 999,
            }}
          />

          {/* Clean hairline progress line */}
          <div
            ref={beamRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 19,
              top: 12,
              bottom: 12,
              width: 2,
              transformOrigin: "top center",
              transform: "scaleY(0)",
              background: "var(--accent)",
              borderRadius: 999,
              willChange: "transform",
            }}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {experiences.map((exp, idx) => {
              const title = lang === "en" ? exp.title_en : exp.title_id;
              const desc = lang === "en" ? exp.description_en : exp.description_id;
              const start = formatDate(exp.start_date);
              const end = exp.end_date
                ? formatDate(exp.end_date)
                : t.experience.present;
              const isCurrent = !exp.end_date;

              return (
                <m.div
                  key={exp.id}
                  initial={{ opacity: 0, y: 26, rotateX: 8 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{
                    duration: 0.65,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    display: "flex",
                    gap: "clamp(12px, 3vw, 28px)",
                    alignItems: "flex-start",
                  }}
                >
                  {/* Node Marker */}
                  <div style={{ flexShrink: 0, paddingTop: 20, position: "relative", zIndex: 2 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: isCurrent ? "var(--accent)" : "var(--surface)",
                        border: `1.5px solid ${
                          isCurrent ? "var(--accent)" : "var(--border-hover)"
                        }`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "var(--shadow-sm)",
                      }}
                    >
                      <Briefcase
                        size={16}
                        color={isCurrent ? "#06131c" : "var(--text-secondary)"}
                      />
                    </div>
                  </div>

                  {/* 3D Layered Depth Card */}
                  <m.article
                    whileHover={{ y: -4, rotateX: 1.5 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    style={{
                      flex: 1,
                      background: "var(--surface)",
                      border: `1px solid ${
                        isCurrent
                          ? "color-mix(in srgb, var(--accent) 34%, var(--border))"
                          : "var(--border)"
                      }`,
                      borderRadius: 22,
                      padding: "clamp(16px, 4vw, 28px)",
                      boxShadow: "var(--shadow-sm)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 12,
                        flexWrap: "wrap",
                        marginBottom: 10,
                      }}
                    >
                      <div>
                        <h3
                          className="font-serif-editorial"
                          style={{
                            fontSize: "clamp(19px, 2vw, 23px)",
                            fontWeight: 700,
                            color: "var(--text-primary)",
                            marginBottom: 6,
                          }}
                        >
                          {title}
                        </h3>
                        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              fontSize: 13.5,
                              fontWeight: 600,
                              color: "var(--accent)",
                            }}
                          >
                            {exp.company}
                          </span>
                          {exp.location && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                fontSize: 13,
                                color: "var(--text-muted)",
                              }}
                            >
                              <MapPin size={12} />
                              {exp.location}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className="font-mono-tech"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "5px 12px",
                          borderRadius: 9999,
                          background: isCurrent
                            ? "var(--accent-light)"
                            : "var(--surface-2)",
                          color: isCurrent ? "var(--accent)" : "var(--text-secondary)",
                          border: `1px solid ${
                            isCurrent
                              ? "color-mix(in srgb, var(--accent) 35%, transparent)"
                              : "var(--border)"
                          }`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <Calendar size={11} />
                        {start} — {end}
                      </span>
                    </div>

                    <p
                      style={{
                        fontSize: 14.5,
                        color: "var(--text-secondary)",
                        lineHeight: 1.72,
                        margin: 0,
                      }}
                    >
                      {desc}
                    </p>
                  </m.article>
                </m.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
