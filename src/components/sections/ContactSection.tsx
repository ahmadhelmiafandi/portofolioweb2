"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { m, AnimatePresence } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import { useTheme } from "@/components/Providers";
import {
  ArrowUpRight,
  Send,
  CheckCircle2,
  Mail,
  MessageCircle,
  X,
} from "lucide-react";

const FooterAtmosphereCanvas = dynamic(
  () =>
    import("@/components/three/HeroAtmosphereCanvas").then(
      (mod) => mod.HeroAtmosphereCanvas
    ),
  { ssr: false }
);

interface ContactData {
  email: string;
  phone?: string | null;
  location?: string | null;
  title_en?: string | null;
  title_id?: string | null;
  desc_en?: string | null;
  desc_id?: string | null;
}

interface Social {
  id: string;
  name: string;
  link: string;
  icon?: string | null;
}

const DEFAULT_CONTACT: ContactData = {
  email: "helmi@example.com",
  phone: "+62 823 2360 9362",
  location: "Jepara, Indonesia",
};

const formatLink = (url: string | null | undefined) => {
  if (!url) return "#";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("/")
  ) {
    return url;
  }
  return `https://${url}`;
};

const getWaLink = (phone: string | null | undefined, lang: "en" | "id") => {
  const cleanPhone = (phone || "6282323609362").replace(/\D/g, "");
  const waNumber = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone;
  const msg =
    lang === "en"
      ? "Hi Helmi! I visited your portfolio and have a project in mind."
      : "Halo Helmi! Saya melihat portofolio kamu dan ingin mendiskusikan proyek.";
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
};

export function ContactSection({
  contact,
  socials,
  cvUrl,
}: {
  contact?: ContactData | null;
  socials?: Social[] | null;
  cvUrl?: string | null;
}) {
  const { lang, t } = useLang();
  const { theme } = useTheme();
  const cd = contact || DEFAULT_CONTACT;

  const sectionRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleOpenComposer = () => {
    setComposerOpen((prev) => !prev);
    if (!composerOpen) {
      window.setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);
    }
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setStatus("sending");
      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (res.ok) {
          setStatus("sent");
          setForm({ name: "", email: "", message: "" });
        } else {
          setStatus("error");
        }
      } catch {
        setStatus("error");
      }
      window.setTimeout(() => setStatus("idle"), 4500);
    },
    [form]
  );

  const subCopy =
    lang === "en"
      ? cd.desc_en || t.contact.subtext
      : cd.desc_id || t.contact.subtext;

  return (
    <section
      id="contact"
      ref={sectionRef}
      style={{
        position: "relative",
        zIndex: 20,
        overflow: "hidden",
        padding: "clamp(96px, 12vw, 150px) 0 clamp(56px, 8vw, 96px)",
        background:
          theme === "light"
            ? "linear-gradient(180deg, var(--sheet-bg) 0%, #6ba6d6 26%, #4181bc 100%)"
            : "linear-gradient(180deg, var(--sheet-bg) 0%, #0d213d 28%, #071224 100%)",
        transition: "background 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Returning 3D WebGL Atmospheric Clouds & Stars Bookend */}
      <FooterAtmosphereCanvas theme={theme} active={inView} variant="footer" />

      <div
        className="container"
        style={{
          position: "relative",
          zIndex: 5,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        {/* Micro Chapter Tag */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="font-mono-tech"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "var(--hero-text-muted)",
            marginBottom: 22,
          }}
        >
          <span className="chapter-dot chapter-dot-gold" />
          <span>{t.contact.chapter}</span>
        </m.div>

        {/* Clean Editorial Closing Headline (No spinning decorative asterisk) */}
        <m.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif-editorial"
          style={{
            fontSize: "clamp(46px, 8vw, 98px)",
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: "-0.035em",
            color: "#faf7ef",
            marginBottom: 24,
            textShadow: "0 10px 32px rgba(6, 15, 32, 0.28)",
          }}
        >
          <span style={{ display: "block" }}>{t.contact.headline_top}</span>
          <span style={{ display: "block" }}>{t.contact.headline_bottom}</span>
        </m.h2>

        {/* Subtext */}
        <m.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.08 }}
          style={{
            maxWidth: 500,
            fontSize: "clamp(14.5px, 1.4vw, 16.5px)",
            color: "rgba(250, 247, 239, 0.85)",
            lineHeight: 1.7,
            marginBottom: 32,
          }}
        >
          {subCopy}
        </m.p>

        {/* Tactile Primary Pill CTAs */}
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.14 }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 28,
          }}
        >
          <button
            type="button"
            onClick={handleOpenComposer}
            className="btn-pill-light"
          >
            <span>{t.contact.cta_pill}</span>
            <ArrowUpRight size={17} />
          </button>

          <a
            href={getWaLink(cd.phone, lang)}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "14px 26px",
              borderRadius: 9999,
              background: "rgba(10, 22, 40, 0.42)",
              border: "1px solid rgba(255, 255, 255, 0.3)",
              backdropFilter: "blur(14px)",
              color: "#faf7ef",
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
              transition: "transform 0.22s ease, background 0.22s ease",
            }}
          >
            <MessageCircle size={15} />
            <span>WhatsApp</span>
          </a>
        </m.div>

        {/* Clean Inline Editorial Quick Links */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px 24px",
            flexWrap: "wrap",
            marginBottom: 28,
          }}
        >
          <a
            href={`mailto:${cd.email}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 13.5,
              fontWeight: 500,
              color: "rgba(250, 247, 239, 0.9)",
              textDecoration: "none",
              borderBottom: "1px solid rgba(250, 247, 239, 0.3)",
              paddingBottom: 2,
            }}
          >
            <Mail size={12} />
            <span>{cd.email}</span>
          </a>

          {socials?.slice(0, 4).map((s) => (
            <a
              key={s.id}
              href={formatLink(s.link)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 13.5,
                fontWeight: 500,
                color: "rgba(250, 247, 239, 0.88)",
                textDecoration: "none",
                borderBottom: "1px solid rgba(250, 247, 239, 0.28)",
                paddingBottom: 2,
              }}
            >
              <span>{s.name}</span>
              <ArrowUpRight size={12} />
            </a>
          ))}

          <a
            href={cvUrl || "/portfolio"}
            target={cvUrl ? "_blank" : undefined}
            rel={cvUrl ? "noopener noreferrer" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 13.5,
              fontWeight: 500,
              color: "rgba(250, 247, 239, 0.88)",
              textDecoration: "none",
              borderBottom: "1px solid rgba(250, 247, 239, 0.28)",
              paddingBottom: 2,
            }}
          >
            <span>{lang === "en" ? "Résumé" : "CV / Résumé"}</span>
            <ArrowUpRight size={12} />
          </a>

          <a
            href="#projects"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 13.5,
              fontWeight: 500,
              color: "rgba(250, 247, 239, 0.88)",
              textDecoration: "none",
              borderBottom: "1px solid rgba(250, 247, 239, 0.28)",
              paddingBottom: 2,
            }}
          >
            <span>
              {lang === "en"
                ? "Take another look at my work"
                : "Lihat karya saya lagi"}
            </span>
            <ArrowUpRight size={12} />
          </a>
        </div>

        {/* Collapsible 3D Tactile Contact Dispatch Console (Connected to /api/messages) */}
        <div ref={formRef} style={{ width: "100%", maxWidth: 640 }}>
          <AnimatePresence>
            {composerOpen && (
              <m.div
                initial={{ opacity: 0, y: 20, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -12, height: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                style={{ overflow: "hidden", marginBottom: 32 }}
              >
                <form
                  onSubmit={handleSubmit}
                  className="glass-panel"
                  style={{
                    borderRadius: 26,
                    padding: "clamp(22px, 4vw, 32px)",
                    textAlign: "left",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    background: "var(--glass-strong)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <div>
                      <h3
                        className="font-serif-editorial"
                        style={{
                          fontSize: 24,
                          color: "var(--text-primary)",
                        }}
                      >
                        {lang === "en"
                          ? "Send a message"
                          : "Kirim pesan"}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      aria-label="Close message form"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        border: "1px solid var(--border)",
                        background: "var(--surface-2)",
                        color: "var(--text-secondary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
                      gap: 14,
                    }}
                  >
                    <div>
                      <label className="label font-mono-tech" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        {lang === "en" ? "Name" : "Nama"}
                      </label>
                      <input
                        className="input"
                        type="text"
                        required
                        placeholder={lang === "en" ? "Your name" : "Nama Anda"}
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className="label font-mono-tech" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        Email
                      </label>
                      <input
                        className="input"
                        type="email"
                        required
                        placeholder="hello@domain.com"
                        value={form.email}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, email: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label font-mono-tech" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      {lang === "en" ? "Message" : "Pesan"}
                    </label>
                    <textarea
                      className="input"
                      required
                      rows={4}
                      placeholder={t.contact.message_placeholder}
                      value={form.message}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      style={{ resize: "vertical", minHeight: 110 }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="btn-primary"
                    style={{ width: "100%", padding: "13px 20px" }}
                  >
                    {status === "sent" ? (
                      <>
                        <CheckCircle2 size={16} />
                        <span>
                          {lang === "en" ? "Message sent" : "Pesan terkirim"}
                        </span>
                      </>
                    ) : (
                      <>
                        <Send size={15} />
                        <span>
                          {status === "sending"
                            ? lang === "en"
                              ? "Sending..."
                              : "Mengirim..."
                            : status === "error"
                              ? lang === "en"
                                ? "Failed — please retry"
                                : "Gagal — coba lagi"
                              : t.contact.send}
                        </span>
                      </>
                    )}
                  </button>
                </form>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
