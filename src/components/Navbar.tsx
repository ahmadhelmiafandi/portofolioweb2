"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { m, AnimatePresence } from "framer-motion";
import { useTheme } from "@/components/Providers";
import { useLang } from "@/contexts/LangContext";
import {
  Moon,
  Sun,
  MapPin,
  Mail,
  Menu,
  X,
  MessageCircle,
  ArrowUpRight,
} from "lucide-react";
import Image from "next/image";

const NAV_ITEMS = [
  { href: "/#projects", id: "projects", key: "projects" },
  { href: "/#about", id: "about", key: "about" },
  { href: "/#skills", id: "skills", key: "skills" },
  { href: "/#experience", id: "experience", key: "experience" },
] as const;

interface HeroData {
  title_id?: string | null;
  title_en?: string | null;
  badge_id?: string | null;
  badge_en?: string | null;
  image?: string | null;
}

interface ContactData {
  phone?: string | null;
  location?: string | null;
  site_name?: string | null;
}

function formatLocationShort(loc?: string | null): string {
  if (!loc) return "JEPARA, ID";
  const cleaned = loc.trim();
  if (cleaned.length <= 16) return cleaned.toUpperCase();
  const parts = cleaned.split(",").map((s) => s.trim());
  if (parts.length >= 2) {
    const country = parts[parts.length - 1].toLowerCase().includes("indonesia")
      ? "ID"
      : parts[parts.length - 1].slice(0, 2).toUpperCase();
    return `${parts[0].toUpperCase()}, ${country}`;
  }
  return cleaned.slice(0, 14).toUpperCase();
}

function getWaLink(phone: string | null | undefined, lang: "en" | "id") {
  const cleanPhone = (phone || "6282323609362").replace(/\D/g, "");
  const waNumber = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone;
  const msg =
    lang === "en"
      ? "Hi Helmi, I saw your portfolio and would like to discuss a project."
      : "Halo Helmi, saya melihat portofolio kamu dan ingin berdiskusi soal proyek.";
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
}

export function Navbar({
  hero,
  contact,
  avatarUrl,
}: {
  hero?: HeroData | null;
  contact?: ContactData | null;
  avatarUrl?: string | null;
}) {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLang();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [pillHovered, setPillHovered] = useState(false);
  const [overHero, setOverHero] = useState(true);
  const [activeSection, setActiveSection] = useState<string>("projects");
  const [liveTime, setLiveTime] = useState<string>("");
  const lastScrollY = useRef(0);

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setLiveTime(`${formatted} WIB`);
      } catch {
        setLiveTime("WIB");
      }
    };
    updateClock();
    const clockInterval = window.setInterval(updateClock, 30000);

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      const heroThreshold = window.innerHeight * 0.72;
      setOverHero(y < heroThreshold);

      if (y < 140) {
        setIsCompact(false);
      } else if (delta > 6) {
        setIsCompact(true);
      } else if (delta < -10) {
        setIsCompact(false);
      }
      lastScrollY.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Active section observer
    const ids = ["projects", "about", "skills", "experience", "certificates", "contact"];
    const observers: IntersectionObserver[] = [];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveSection(id);
        },
        { rootMargin: "-35% 0px -50% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      window.clearInterval(clockInterval);
      window.removeEventListener("scroll", onScroll);
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  const toggleLang = useCallback(
    () => setLang(lang === "en" ? "id" : "en"),
    [lang, setLang]
  );

  const showCompact = isCompact && !pillHovered && !mobileOpen;
  const locationLabel = formatLocationShort(contact?.location);
  const resolvedAvatar = avatarUrl || hero?.image || "/uploads/hero-cutout.png";
  const statusLabel =
    lang === "en"
      ? hero?.badge_en || t.nav.available
      : hero?.badge_id || t.nav.available;

  // Over hero in light mode uses sky-contrast light text; on curtain sheet adapts cleanly
  const cornerTextColor =
    overHero && theme === "light" ? "#faf7ef" : "var(--text-primary)";
  const cornerMutedColor =
    overHero && theme === "light"
      ? "rgba(250, 247, 239, 0.78)"
      : "var(--text-muted)";

  return (
    <>
      <header
        aria-label="Main navigation"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 90,
          padding: "16px clamp(16px, 3.5vw, 36px)",
          pointerEvents: "none",
        }}
      >
        <div
          className="nav-header-grid"
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            gap: 12,
          }}
        >
          {/* TOP-LEFT: Live Location & WIB Telemetry */}
          <div
            className="nav-loc-wrap"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              pointerEvents: "auto",
              justifySelf: "start",
            }}
          >
            <Link
              href="/#home"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                textDecoration: "none",
                color: cornerTextColor,
                fontFamily: "var(--font-mono), monospace",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.1em",
                padding: "7px 12px",
                borderRadius: 9999,
                background:
                  overHero && theme === "light"
                    ? "rgba(18, 43, 74, 0.22)"
                    : "color-mix(in srgb, var(--glass-bg) 75%, transparent)",
                border: `1px solid ${
                  overHero && theme === "light"
                    ? "rgba(255,255,255,0.24)"
                    : "var(--glass-border)"
                }`,
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                transition: "color 0.3s ease, background 0.3s ease, border-color 0.3s ease",
              }}
            >
              <MapPin size={12} style={{ opacity: 0.9, flexShrink: 0 }} />
              <span>{locationLabel}</span>
              {mounted && liveTime && (
                <span
                  className="hidden-mobile"
                  style={{
                    color: cornerMutedColor,
                    paddingLeft: 6,
                    borderLeft: "1px solid currentColor",
                    opacity: 0.85,
                  }}
                >
                  {liveTime}
                </span>
              )}
            </Link>
          </div>

          {/* TOP-CENTER: Dynamic Morphing 3D Glass Pill Dock */}
          <m.nav
            layout
            onMouseEnter={() => setPillHovered(true)}
            onMouseLeave={() => setPillHovered(false)}
            onClick={() => {
              if (showCompact) setIsCompact(false);
            }}
            transition={{
              type: "spring",
              stiffness: 360,
              damping: 32,
            }}
            style={{
              pointerEvents: "auto",
              justifySelf: "center",
              display: "flex",
              alignItems: "center",
              gap: showCompact ? 10 : 6,
              padding: showCompact ? "6px 16px 6px 6px" : "6px 6px 6px 8px",
              borderRadius: 9999,
              background:
                theme === "light" && overHero
                  ? "rgba(20, 44, 74, 0.42)"
                  : "var(--glass-strong)",
              border: `1px solid ${
                theme === "light" && overHero
                  ? "rgba(255, 255, 255, 0.34)"
                  : "var(--glass-border)"
              }`,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              boxShadow:
                "0 10px 28px rgba(4, 10, 24, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22)",
              cursor: showCompact ? "pointer" : "default",
            }}
          >
            {/* Personal Avatar */}
            <Link
              href="/#home"
              aria-label="Ahmad Helmi Afandi Home"
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                overflow: "hidden",
                position: "relative",
                flexShrink: 0,
                border: "1.5px solid rgba(255, 255, 255, 0.4)",
                background: "var(--surface-2)",
                display: "block",
              }}
            >
              <Image
                src={resolvedAvatar}
                alt="Ahmad Helmi Afandi"
                fill
                sizes="36px"
                style={{ objectFit: "cover", objectPosition: "top center" }}
              />
            </Link>

            <AnimatePresence mode="wait" initial={false}>
              {showCompact ? (
                <m.div
                  key="compact-pill"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    paddingRight: 2,
                    whiteSpace: "nowrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color:
                        theme === "light" && !overHero
                          ? "var(--text-primary)"
                          : "#faf7ef",
                      letterSpacing: "-0.01em",
                      maxWidth: "clamp(78px, 28vw, 190px)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {statusLabel}
                  </span>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: "var(--accent)",
                      flexShrink: 0,
                    }}
                  />
                </m.div>
              ) : (
                <m.div
                  key="expanded-pill"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {/* Desktop links */}
                  <div
                    className="hidden-mobile"
                    style={{ display: "flex", alignItems: "center", gap: 2, padding: "0 6px" }}
                  >
                    {NAV_ITEMS.map((item) => {
                      const active = activeSection === item.id;
                      const linkTextColor =
                        theme === "light" && overHero
                          ? active
                            ? "#ffffff"
                            : "rgba(250, 247, 239, 0.85)"
                          : active
                            ? "var(--text-primary)"
                            : "var(--text-secondary)";

                      return (
                        <Link
                          key={item.key}
                          href={item.href}
                          style={{
                            position: "relative",
                            padding: "7px 13px",
                            borderRadius: 9999,
                            fontSize: 13,
                            fontWeight: active ? 600 : 500,
                            color: linkTextColor,
                            textDecoration: "none",
                            transition: "color 0.2s ease",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {active && (
                            <m.span
                              layoutId="nav-active-pill"
                              transition={{ type: "spring", stiffness: 380, damping: 30 }}
                              style={{
                                position: "absolute",
                                inset: 0,
                                borderRadius: 9999,
                                background:
                                  theme === "light" && overHero
                                    ? "rgba(255, 255, 255, 0.18)"
                                    : "color-mix(in srgb, var(--accent) 16%, transparent)",
                                border: `1px solid ${
                                  theme === "light" && overHero
                                    ? "rgba(255, 255, 255, 0.25)"
                                    : "color-mix(in srgb, var(--accent) 30%, transparent)"
                                }`,
                                zIndex: -1,
                              }}
                            />
                          )}
                          {t.nav[item.key as keyof typeof t.nav]}
                        </Link>
                      );
                    })}
                  </div>

                  {/* Mobile status label inside pill */}
                  <span
                    className="show-mobile"
                    style={{
                      display: "none",
                      fontSize: 12,
                      fontWeight: 600,
                      color:
                        theme === "light" && !overHero
                          ? "var(--text-primary)"
                          : "#faf7ef",
                      padding: "0 8px 0 4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    helmi<span style={{ color: "var(--accent)" }}>.dev</span>
                  </span>

                  {/* Primary High-Contrast Pill CTA */}
                  <Link
                    href="/#contact"
                    className="hidden-mobile"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "8px 16px",
                      borderRadius: 9999,
                      background:
                        theme === "light" && !overHero ? "#101b2e" : "#faf7ef",
                      color:
                        theme === "light" && !overHero ? "#faf7ef" : "#101b2e",
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      boxShadow: "0 4px 14px rgba(4, 10, 24, 0.2)",
                      transition: "transform 0.2s ease, opacity 0.2s ease",
                    }}
                  >
                    <Mail size={13} />
                    <span>{t.nav.hire}</span>
                  </Link>
                </m.div>
              )}
            </AnimatePresence>
          </m.nav>

          {/* TOP-RIGHT: Day/Night Celestial Switch + Language Pill + Mobile Menu */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              pointerEvents: "auto",
              justifySelf: "end",
            }}
          >
            {/* Language Toggle */}
            <button
              onClick={toggleLang}
              aria-label="Toggle language"
              style={{
                height: 34,
                padding: "0 11px",
                borderRadius: 9999,
                background:
                  overHero && theme === "light"
                    ? "rgba(18, 43, 74, 0.22)"
                    : "var(--glass-strong)",
                border: `1px solid ${
                  overHero && theme === "light"
                    ? "rgba(255,255,255,0.28)"
                    : "var(--glass-border)"
                }`,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                color: cornerTextColor,
                fontFamily: "var(--font-mono), monospace",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.08em",
                cursor: "pointer",
                transition: "var(--transition)",
              }}
            >
              {lang.toUpperCase()}
            </button>

            {/* Tactile Day/Night Celestial Switch */}
            {mounted && (
              <button
                onClick={toggleTheme}
                aria-label={t.theme.toggle}
                title={t.theme.toggle}
                style={{
                  position: "relative",
                  width: 60,
                  height: 34,
                  borderRadius: 9999,
                  padding: 3,
                  background:
                    theme === "light"
                      ? "rgba(255, 255, 255, 0.34)"
                      : "rgba(14, 29, 53, 0.78)",
                  border: `1px solid ${
                    theme === "light"
                      ? "rgba(255, 255, 255, 0.55)"
                      : "rgba(246, 216, 96, 0.28)"
                  }`,
                  backdropFilter: "blur(14px)",
                  WebkitBackdropFilter: "blur(14px)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  boxShadow:
                    theme === "light"
                      ? "0 4px 16px rgba(244, 196, 48, 0.25)"
                      : "0 4px 16px rgba(4, 10, 24, 0.4)",
                  transition: "background 0.35s ease, border-color 0.35s ease",
                }}
              >
                <m.span
                  layout
                  transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    marginLeft: theme === "light" ? "auto" : 0,
                    background:
                      theme === "light"
                        ? "#ffffff"
                        : "linear-gradient(145deg, #1b3154, #0f1f38)",
                    color: theme === "light" ? "#e5a317" : "#f6d860",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow:
                      theme === "light"
                        ? "0 2px 10px rgba(234, 179, 8, 0.45)"
                        : "0 0 12px rgba(246, 216, 96, 0.32)",
                  }}
                >
                  {theme === "light" ? <Sun size={14} /> : <Moon size={13} />}
                </m.span>
              </button>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="show-mobile"
              style={{
                width: 36,
                height: 36,
                display: "none",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "var(--glass-strong)",
                border: "1px solid var(--glass-border)",
                backdropFilter: "blur(14px)",
                color: "var(--text-primary)",
                cursor: "pointer",
              }}
            >
              {mobileOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full Glass Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <m.div
            role="dialog"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            style={{
              position: "fixed",
              top: 72,
              left: 16,
              right: 16,
              zIndex: 89,
              borderRadius: 24,
              background: "var(--glass-strong)",
              border: "1px solid var(--glass-border)",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              padding: "20px 22px",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div
                className="font-mono-tech"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 6px 10px",
                  fontSize: 10.5,
                  color: "var(--text-muted)",
                  letterSpacing: "0.1em",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <MapPin size={11} />
                  {locationLabel}
                </span>
                {mounted && liveTime && <span>{liveTime}</span>}
              </div>
              {NAV_ITEMS.map((item, idx) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "13px 6px",
                    color: "var(--text-primary)",
                    textDecoration: "none",
                    borderBottom: "1px solid var(--border)",
                    fontFamily: "var(--font-fraunces), Georgia, serif",
                    fontSize: 20,
                    fontWeight: 600,
                  }}
                >
                  <span>{t.nav[item.key as keyof typeof t.nav]}</span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono), monospace",
                      fontSize: 11,
                      color: "var(--text-muted)",
                    }}
                  >
                    0{idx + 1}
                  </span>
                </Link>
              ))}
              <Link
                href="/#contact"
                onClick={() => setMobileOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "13px 6px",
                  color: "var(--text-primary)",
                  textDecoration: "none",
                  fontFamily: "var(--font-fraunces), Georgia, serif",
                  fontSize: 20,
                  fontWeight: 600,
                }}
              >
                <span>{t.nav.contact}</span>
                <ArrowUpRight size={17} style={{ color: "var(--accent)" }} />
              </Link>
            </div>

            <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
              <a
                href={getWaLink(contact?.phone, lang)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="btn-primary"
                style={{ flex: 1, fontSize: 13 }}
              >
                <MessageCircle size={15} />
                {lang === "en" ? "WhatsApp" : "Chat WhatsApp"}
              </a>
              <Link
                href="/portfolio"
                onClick={() => setMobileOpen(false)}
                className="btn-secondary"
                style={{ fontSize: 13 }}
              >
                CV
              </Link>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
