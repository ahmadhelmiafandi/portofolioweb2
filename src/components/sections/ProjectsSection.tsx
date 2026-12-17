"use client";

import { useState, useMemo, memo } from "react";
import Link from "next/link";
import Image from "next/image";
import { m } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import { ExternalLink, GitBranch, ArrowUpRight, Star } from "lucide-react";

interface Project {
  id: string;
  title_en: string;
  title_id: string;
  description_en: string;
  description_id: string;
  image?: string | null;
  tech_stack: string[];
  link?: string | null;
  github?: string | null;
  category: string;
  featured: boolean;
}

const DEFAULT_PROJECTS: Project[] = [
  {
    id: "1",
    title_en: "E-Commerce Platform",
    title_id: "Platform E-Commerce",
    description_en:
      "A full-featured e-commerce platform built with Next.js, PostgreSQL, and Stripe integration.",
    description_id:
      "Platform e-commerce lengkap yang dibangun dengan Next.js, PostgreSQL, dan integrasi Stripe.",
    image:
      "https://images.unsplash.com/photo-1563062634-1ce34d6c76dc?w=1200&q=85",
    tech_stack: ["Next.js", "PostgreSQL", "Stripe", "Tailwind"],
    category: "Web",
    featured: true,
  },
  {
    id: "2",
    title_en: "Interior Design CMS",
    title_id: "CMS Desain Interior",
    description_en:
      "A complete content management system for an interior design studio with interactive configurator.",
    description_id:
      "Sistem manajemen konten lengkap untuk studio desain interior dengan konfigurator interaktif.",
    image:
      "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85",
    tech_stack: ["Next.js", "Prisma", "PostgreSQL", "Framer Motion"],
    category: "Web",
    featured: true,
  },
  {
    id: "3",
    title_en: "Honda Self-Service App",
    title_id: "Aplikasi Layanan Mandiri Honda",
    description_en:
      "A self-service booking and management application tailored for Honda dealerships.",
    description_id:
      "Aplikasi pemesanan dan manajemen layanan mandiri khusus untuk dealer Honda.",
    image:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&q=85",
    tech_stack: ["React", "Node.js", "MySQL", "REST API"],
    category: "Web",
    featured: false,
  },
];

const SHOWCASE_TONES = [
  "var(--showcase-1)",
  "var(--showcase-2)",
  "var(--showcase-3)",
  "var(--showcase-4)",
];

const formatLink = (url: string | null | undefined) => {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("/")
  ) {
    return url;
  }
  return `https://${url}`;
};

const SpatialProjectCard = memo(function SpatialProjectCard({
  project,
  index,
  isWide,
}: {
  project: Project;
  index: number;
  isWide: boolean;
}) {
  const { lang, t } = useLang();
  const [imgError, setImgError] = useState(false);

  const title = lang === "en" ? project.title_en : project.title_id;
  const desc = lang === "en" ? project.description_en : project.description_id;
  const indexLabel = String(index + 1).padStart(2, "0");
  const bgTone = SHOWCASE_TONES[index % SHOWCASE_TONES.length];

  const cleanedTechStack = useMemo(() => {
    if (!project.tech_stack) return [];
    const rawList = Array.isArray(project.tech_stack)
      ? project.tech_stack
      : [project.tech_stack];
    return Array.from(
      new Set(
        rawList
          .flatMap((item) => String(item).split(","))
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
  }, [project.tech_stack]);

  return (
    <m.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{
        gridColumn: isWide ? "1 / -1" : undefined,
        height: "100%",
      }}
    >
      <div
        className="project-spatial-card"
        style={{
          background: bgTone,
          borderRadius: "clamp(24px, 3vw, 32px)",
          border: "1px solid var(--border)",
          padding: "clamp(22px, 3.2vw, 36px)",
          position: "relative",
          overflow: "hidden",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "clamp(18px, 2.8vw, 26px)",
        }}
      >
        {/* Top Card Index & Category Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span
            className="font-mono-tech"
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--text-secondary)",
            }}
          >
            {indexLabel} / {title.slice(0, 32)}
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {project.featured && (
              <span
                className="font-mono-tech"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 11px",
                  borderRadius: 9999,
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  background:
                    "color-mix(in srgb, var(--celestial-accent) 18%, transparent)",
                  border:
                    "1px solid color-mix(in srgb, var(--celestial-accent) 42%, transparent)",
                  color: "var(--text-primary)",
                }}
              >
                <Star
                  size={11}
                  style={{
                    color: "var(--celestial-accent)",
                    fill: "var(--celestial-accent)",
                  }}
                />
                {t.projects.featured}
              </span>
            )}
            <span
              className="font-mono-tech"
              style={{
                padding: "5px 12px",
                borderRadius: 9999,
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
                background: "color-mix(in srgb, var(--surface) 60%, transparent)",
              }}
            >
              {project.category || "Web"}
            </span>
          </div>
        </div>

        {/* Clean Framed Project Preview (No fake macOS traffic-light chrome) */}
        <Link
          href={`/projects/${project.id}`}
          aria-label={`View case study for ${title}`}
          className="project-mockup-link"
          style={{
            display: "block",
            textDecoration: "none",
          }}
        >
          <div
            className="project-mockup-frame"
            style={{
              borderRadius: 18,
              overflow: "hidden",
              background: "var(--surface)",
              border: "1px solid var(--glass-border)",
              boxShadow:
                "0 20px 44px rgba(4, 10, 24, 0.2), 0 4px 12px rgba(4, 10, 24, 0.12)",
            }}
          >
            {/* Project Preview Image */}
            <div
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: isWide ? "16 / 8.2" : "16 / 10",
                background: "var(--surface-2)",
                overflow: "hidden",
              }}
            >
              {project.image && !imgError ? (
                <Image
                  src={project.image}
                  alt={title}
                  fill
                  unoptimized
                  loading="lazy"
                  onError={() => setImgError(true)}
                  sizes={
                    isWide
                      ? "(max-width: 768px) 100vw, 1100px"
                      : "(max-width: 768px) 100vw, 540px"
                  }
                  className="project-mockup-img"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      "radial-gradient(circle at 30% 30%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 65%)",
                  }}
                >
                  <span
                    className="font-serif-editorial"
                    style={{
                      fontSize: "clamp(36px, 5vw, 60px)",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                      opacity: 0.85,
                    }}
                  >
                    {title.slice(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </Link>

        {/* Bottom Editorial Details & Actions — flex: 1 so paired cards match height evenly */}
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: isWide
              ? "repeat(auto-fit, minmax(min(100%, 280px), 1fr))"
              : "1fr",
            gap: 18,
            alignItems: "end",
          }}
        >
          <div>
            <Link
              href={`/projects/${project.id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <h3
                className="font-serif-editorial"
                style={{
                  fontSize: isWide
                    ? "clamp(24px, 3vw, 34px)"
                    : "clamp(20px, 2.2vw, 25px)",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  marginBottom: 8,
                  letterSpacing: "-0.02em",
                }}
              >
                {title}
              </h3>
            </Link>
            <p
              style={{
                fontSize: 14.5,
                color: "var(--text-secondary)",
                lineHeight: 1.65,
                margin: 0,
                display: "-webkit-box",
                WebkitLineClamp: isWide ? 3 : 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {desc}
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: isWide ? "flex-end" : "flex-start",
              justifyContent: "flex-end",
              gap: 14,
              marginTop: "auto",
            }}
          >
            {/* Tech stack pills */}
            <div
              style={{
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
                justifyContent: isWide ? "flex-end" : "flex-start",
              }}
            >
              {cleanedTechStack.slice(0, 4).map((tech) => (
                <span key={tech} className="tech-tag">
                  {tech}
                </span>
              ))}
              {cleanedTechStack.length > 4 && (
                <span className="tech-tag">+{cleanedTechStack.length - 4}</span>
              )}
            </div>

            {/* Action links: Case Study (/projects/[id]) + Live Demo + GitHub */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <Link
                href={`/projects/${project.id}`}
                className="btn-primary"
                style={{ padding: "9px 18px", fontSize: 13 }}
              >
                <span>{t.projects.view_project}</span>
                <ArrowUpRight size={14} />
              </Link>

              {project.link && (
                <a
                  href={formatLink(project.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                  style={{ padding: "8px 16px", fontSize: 13 }}
                >
                  <ExternalLink size={13} />
                  <span>{t.projects.visit_project}</span>
                </a>
              )}

              {project.github && (
                <a
                  href={formatLink(project.github)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub Repository"
                  className="btn-secondary"
                  style={{ padding: "8px 12px" }}
                >
                  <GitBranch size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </m.article>
  );
});

export function ProjectsSection({ data }: { data?: Project[] | null }) {
  const { lang, t } = useLang();
  const projects = data && data.length > 0 ? data : DEFAULT_PROJECTS;

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(new Set(projects.map((p) => p.category || "Web"))),
    ],
    [projects]
  );
  const [activeCategory, setActiveCategory] = useState("All");

  const filtered = useMemo(
    () =>
      activeCategory === "All"
        ? projects
        : projects.filter((p) => (p.category || "Web") === activeCategory),
    [projects, activeCategory]
  );

  // Exact zero-orphan span rule:
  // Item 0 is always full-width; remaining items count = (filtered.length - 1).
  // Whenever remaining count is ODD (e.g., total 2, 4, 6...), make the LAST item full-width too!
  const lastShouldSpanFull =
    filtered.length > 1 && (filtered.length - 1) % 2 === 1;

  return (
    <section id="projects" className="section">
      <div className="container">
        {/* Editorial Chapter Bar (01 / SELECTED WORK) */}
        <div className="chapter-bar">
          <div className="chapter-kicker">
            <span className="chapter-dot chapter-dot-warm" />
            <span>{t.projects.kicker}</span>
          </div>
          <span className="chapter-index">{t.projects.chapter}</span>
        </div>

        {/* Asymmetric 2-Column Editorial Header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
            gap: "clamp(24px, 4vw, 56px)",
            alignItems: "end",
            marginBottom: "clamp(36px, 5vw, 56px)",
          }}
        >
          <m.h2
            className="editorial-heading"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.projects.title}
            <span className="editorial-heading-muted">
              {t.projects.title_muted}
            </span>
          </m.h2>

          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.6,
              delay: 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              maxWidth: 440,
              justifySelf: "start",
            }}
          >
            <p
              style={{
                fontSize: 15.5,
                color: "var(--text-secondary)",
                lineHeight: 1.7,
                margin: 0,
              }}
            >
              {t.projects.blurb}
            </p>
            <span
              className="font-mono-tech"
              style={{
                fontSize: 10.5,
                letterSpacing: "0.14em",
                color: "var(--text-muted)",
              }}
            >
              {t.projects.meta_tags}
            </span>
          </m.div>
        </div>

        {/* Minimal Category Filters */}
        {categories.length > 2 && (
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 32,
            }}
          >
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className="font-mono-tech"
                  style={{
                    padding: "7px 16px",
                    borderRadius: 9999,
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    border: "1px solid",
                    borderColor: active ? "var(--accent)" : "var(--border)",
                    background: active
                      ? "var(--accent-light)"
                      : "var(--surface)",
                    color: active ? "var(--accent)" : "var(--text-secondary)",
                    transition: "var(--transition)",
                  }}
                >
                  {cat === "All" && lang === "id" ? "Semua" : cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Large-Format 3D Spatial Showcase Grid — Zero Empty Gaps! */}
        {filtered.length === 0 ? (
          <div
            className="card"
            style={{
              textAlign: "center",
              padding: "48px 24px",
              color: "var(--text-secondary)",
            }}
          >
            {lang === "en"
              ? "No projects found in this category."
              : "Tidak ada proyek dalam kategori ini."}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 440px), 1fr))",
              gap: "clamp(22px, 3vw, 32px)",
              alignItems: "stretch",
            }}
          >
            {filtered.map((project, idx) => (
              <SpatialProjectCard
                key={project.id}
                project={project}
                index={idx}
                isWide={
                  idx === 0 ||
                  (lastShouldSpanFull && idx === filtered.length - 1)
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
