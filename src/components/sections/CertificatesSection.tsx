"use client";

import { useState, useMemo } from "react";
import { m } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import {
  Award,
  Calendar,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface Certificate {
  id: string;
  name: string;
  issuer: string;
  issue_date: string | Date;
  credential_id?: string | null;
  link?: string | null;
  file_url?: string | null;
  published: boolean;
  order: number;
}

function CertificateCard({
  cert,
  index,
}: {
  cert: Certificate;
  index: number;
}) {
  const { lang, t } = useLang();
  const formattedDate = cert.issue_date
    ? new Date(cert.issue_date).toLocaleDateString(
        lang === "id" ? "id-ID" : "en-US",
        { year: "numeric", month: "short" }
      )
    : "";

  return (
    <m.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{
        duration: 0.45,
        delay: (index % 3) * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="foil-card-3d"
      style={{
        padding: 26,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 18,
      }}
    >
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <span
            className="font-mono-tech"
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--accent)",
            }}
          >
            {cert.issuer}
          </span>

          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Award size={17} />
          </div>
        </div>

        <h3
          className="font-serif-editorial"
          style={{
            fontSize: 20,
            fontWeight: 700,
            lineHeight: 1.3,
            color: "var(--text-primary)",
            marginBottom: 14,
          }}
        >
          {cert.name}
        </h3>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            paddingTop: 12,
            borderTop: "1px solid var(--border)",
          }}
        >
          {formattedDate && (
            <div
              className="font-mono-tech"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                fontSize: 11.5,
                color: "var(--text-muted)",
              }}
            >
              <Calendar size={12} />
              <span>
                {t.certificates.date}:{" "}
                <strong style={{ color: "var(--text-secondary)" }}>
                  {formattedDate}
                </strong>
              </span>
            </div>
          )}
          {cert.credential_id && (
            <span
              className="font-mono-tech"
              style={{
                fontSize: 10.5,
                color: "var(--text-muted)",
                background: "var(--surface-2)",
                padding: "4px 9px",
                borderRadius: 8,
                alignSelf: "flex-start",
                border: "1px solid var(--border)",
              }}
            >
              ID: {cert.credential_id}
            </span>
          )}
        </div>
      </div>

      {(cert.link || cert.file_url) && (
        <div>
          <a
            href={cert.file_url || cert.link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ width: "100%", fontSize: 13, padding: "9px 14px" }}
          >
            <ExternalLink size={13} />
            <span>{t.certificates.view_pdf}</span>
          </a>
        </div>
      )}
    </m.article>
  );
}

export function CertificatesSection({ data }: { data?: Certificate[] | null }) {
  const { lang, t } = useLang();
  const [showAll, setShowAll] = useState(false);

  const publishedCerts = useMemo(
    () => (data ? data.filter((c) => c.published) : []),
    [data]
  );
  const visibleCerts = useMemo(
    () => (showAll ? publishedCerts : publishedCerts.slice(0, 3)),
    [publishedCerts, showAll]
  );

  if (!publishedCerts.length) return null;

  return (
    <section id="certificates" className="section">
      <div className="container">
        <div className="chapter-bar">
          <div className="chapter-kicker">
            <span className="chapter-dot" />
            <span>{t.certificates.kicker}</span>
          </div>
          <span className="chapter-index">{t.certificates.chapter}</span>
        </div>

        <m.h2
          className="editorial-heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ marginBottom: "clamp(32px, 4.5vw, 48px)" }}
        >
          {t.certificates.title}
          <span className="editorial-heading-muted">
            {t.certificates.title_muted}
          </span>
        </m.h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
            gap: 22,
          }}
        >
          {visibleCerts.map((cert, index) => (
            <CertificateCard key={cert.id} cert={cert} index={index} />
          ))}
        </div>

        {publishedCerts.length > 3 && (
          <div style={{ display: "flex", justifyContent: "center", marginTop: 36 }}>
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="btn-secondary"
              style={{ fontSize: 13 }}
            >
              {showAll ? (
                <>
                  <ChevronUp size={15} />
                  {lang === "en" ? "Show Less" : "Sembunyikan"}
                </>
              ) : (
                <>
                  <ChevronDown size={15} />
                  {lang === "en"
                    ? `View All Certificates (${publishedCerts.length})`
                    : `Lihat Semua Sertifikat (${publishedCerts.length})`}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
