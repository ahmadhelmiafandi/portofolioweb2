"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { m } from "framer-motion";
import { ArrowLeft, ExternalLink, GitBranch, Loader2, Layers } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useLang } from "@/contexts/LangContext";

interface ProjectDetail {
  id: string;
  title_en: string;
  title_id: string;
  description_en: string;
  description_id: string;
  image?: string | null;
  tech_stack?: string[];
  link?: string | null;
  github?: string | null;
  category?: string;
  featured?: boolean;
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { lang } = useLang();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/projects/${id}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        setProject(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const formatLink = (url: string | null | undefined) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")) {
      return url;
    }
    return `https://${url}`;
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "100vh",
            background: "var(--bg)",
          }}
        >
          <Loader2 className="animate-spin" size={36} color="var(--accent)" />
        </div>
      </>
    );
  }

  if (!project) {
    return (
      <>
        <Navbar />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "100vh",
            flexDirection: "column",
            gap: 20,
            background: "var(--bg)",
          }}
        >
          <h2 className="font-serif-editorial" style={{ fontSize: 32 }}>
            {lang === "en" ? "Project Not Found" : "Proyek Tidak Ditemukan"}
          </h2>
          <Link href="/#projects" className="btn-primary">
            <ArrowLeft size={15} />
            {lang === "en" ? "Back to Projects" : "Kembali ke Proyek"}
          </Link>
        </div>
      </>
    );
  }

  const title = lang === "en" ? project.title_en : project.title_id;
  const description = lang === "en" ? project.description_en : project.description_id;
  const techList = Array.isArray(project.tech_stack)
    ? project.tech_stack
        .flatMap((item) => String(item).split(","))
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <>
      <Navbar />
      <main
        style={{
          paddingTop: "calc(var(--navbar-height) + 32px)",
          paddingBottom: 96,
          minHeight: "100vh",
          background: "var(--bg)",
        }}
      >
        <div className="container" style={{ maxWidth: 980 }}>
          {/* Back pill */}
          <Link
            href="/#projects"
            className="btn-secondary"
            style={{ marginBottom: 36, fontSize: 13, padding: "8px 16px" }}
          >
            <ArrowLeft size={15} />
            <span>{lang === "en" ? "Back to Projects" : "Kembali ke Proyek"}</span>
          </Link>

          {/* Header */}
          <m.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            style={{ marginBottom: 36 }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 16,
                flexWrap: "wrap",
              }}
            >
              <span className="badge font-mono-tech">
                <Layers size={12} />
                {project.category || "Web Application"}
              </span>
              {project.featured && (
                <span className="badge font-mono-tech">
                  {lang === "en" ? "Featured" : "Unggulan"}
                </span>
              )}
            </div>

            <h1
              className="font-serif-editorial"
              style={{
                fontSize: "clamp(36px, 5.5vw, 62px)",
                fontWeight: 700,
                color: "var(--text-primary)",
                letterSpacing: "-0.03em",
                marginBottom: 18,
              }}
            >
              {title}
            </h1>

            <p
              style={{
                fontSize: "clamp(16px, 1.6vw, 18px)",
                color: "var(--text-secondary)",
                lineHeight: 1.75,
                maxWidth: 720,
                whiteSpace: "pre-wrap",
              }}
            >
              {description}
            </p>
          </m.div>

          {/* 3D Framed Hero Preview */}
          {project.image && (
            <m.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="perspective-stage"
              style={{ marginBottom: 40 }}
            >
              <div
                style={{
                  borderRadius: 28,
                  padding: "clamp(14px, 2.5vw, 24px)",
                  background: "var(--showcase-1)",
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow-lg)",
                }}
              >
                <div
                  style={{
                    borderRadius: 18,
                    overflow: "hidden",
                    aspectRatio: "16 / 9.5",
                    position: "relative",
                    border: "1px solid var(--glass-border)",
                    background: "var(--surface)",
                  }}
                >
                  <Image
                    src={project.image}
                    alt={title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 960px"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              </div>
            </m.div>
          )}

          {/* Metadata & Links Bento */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            <div className="card">
              <h2
                className="font-mono-tech"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  marginBottom: 14,
                }}
              >
                {lang === "en" ? "Tech Stack" : "Teknologi"}
              </h2>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {techList.map((tech) => (
                  <span key={tech} className="tech-tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="card">
              <h2
                className="font-mono-tech"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  marginBottom: 14,
                }}
              >
                {lang === "en" ? "Links" : "Tautan"}
              </h2>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {project.link && (
                  <a
                    href={formatLink(project.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    style={{ fontSize: 13 }}
                  >
                    <ExternalLink size={14} />
                    <span>{lang === "en" ? "Visit Live Site" : "Buka Live Demo"}</span>
                  </a>
                )}
                {project.github && (
                  <a
                    href={formatLink(project.github)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ fontSize: 13 }}
                  >
                    <GitBranch size={14} />
                    <span>{lang === "en" ? "Source Code" : "Kode Sumber"}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
