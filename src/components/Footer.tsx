"use client";

import { useLang } from "@/contexts/LangContext";
import { useTheme } from "@/components/Providers";
import { ArrowUp } from "lucide-react";

interface FooterProps {
  contact?: {
    site_name?: string | null;
    location?: string | null;
    footer_copy?: string | null;
    footer_made?: string | null;
  } | null;
  hero?: { title_id?: string | null; title_en?: string | null } | null;
}

export function Footer({ contact, hero }: FooterProps) {
  const { lang, t } = useLang();
  const { theme } = useTheme();
  const year = new Date().getFullYear();

  const rawCopy = lang === "id" ? contact?.footer_copy : contact?.footer_made;
  const isLegacyDefault =
    !rawCopy ||
    rawCopy.includes("Hak cipta dilindungi") ||
    rawCopy.includes("All rights reserved");
  const copyText = isLegacyDefault
    ? `© ${year} Helmi. Dibuat sambil Push Immo.`
    : rawCopy;

  const displayName =
    contact?.site_name ||
    hero?.title_id ||
    hero?.title_en ||
    "Ahmad Helmi Afandi";

  const locationShort = (contact?.location || "Jepara, ID").toUpperCase();

  const scrollToTop = () => {
    window.dispatchEvent(
      new CustomEvent("studio-scroll-to", { detail: { target: 0 } })
    );
    // Native fallback if Lenis is disabled (e.g., reduced-motion or non-home)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <footer
      style={{
        position: "relative",
        zIndex: 20,
        background: theme === "light" ? "#265985" : "#071224",
        color: "#faf7ef",
        padding: "0 0 36px",
        transition: "background 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div className="container">
        <div
          className="footer-grid"
          style={{
            borderTop: "1px solid rgba(250, 247, 239, 0.2)",
            paddingTop: 28,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
            gap: 20,
            alignItems: "center",
          }}
        >
          {/* Left: Serif Wordmark + Role */}
          <div className="footer-brand-col">
            <div
              className="font-serif-editorial"
              style={{
                fontSize: 21,
                fontWeight: 700,
                color: "#faf7ef",
                letterSpacing: "-0.02em",
              }}
            >
              {displayName}
            </div>
            <div
              className="font-mono-tech"
              style={{
                fontSize: 10,
                letterSpacing: "0.14em",
                color: "rgba(250, 247, 239, 0.68)",
                marginTop: 4,
                textTransform: "uppercase",
              }}
            >
              {t.footer.role_tag} · {locationShort}
            </div>
          </div>

          {/* Center: Copyright */}
          <div
            style={{
              textAlign: "center",
              fontSize: 12.5,
              color: "rgba(250, 247, 239, 0.72)",
            }}
          >
            {copyText}
          </div>

          {/* Right: Back to the horizon ↑ */}
          <div className="footer-back-col" style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={scrollToTop}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                background: "transparent",
                border: "none",
                color: "rgba(250, 247, 239, 0.9)",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                padding: "6px 0",
                transition: "transform 0.2s ease, opacity 0.2s ease",
              }}
            >
              <span>{t.footer.back_top}</span>
              <ArrowUp size={14} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
