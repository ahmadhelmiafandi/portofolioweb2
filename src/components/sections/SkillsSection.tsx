"use client";

import { useState, useMemo, useEffect, useCallback, memo } from "react";
import { m } from "framer-motion";
import { useLang } from "@/contexts/LangContext";
import { studioAudio } from "@/lib/ambientAudio";
import {
  CornerDownLeft,
  Delete,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

interface Skill {
  id: string;
  name: string;
  level: number;
  category: string;
  icon?: string | null;
}

const DEFAULT_SKILLS: Skill[] = [
  { id: "1", name: "Next.js", level: 92, category: "Frontend", icon: "nextjs" },
  { id: "2", name: "React", level: 92, category: "Frontend", icon: "react" },
  { id: "3", name: "TypeScript", level: 88, category: "Frontend", icon: "typescript" },
  { id: "4", name: "Tailwind", level: 90, category: "Frontend", icon: "tailwindcss" },
  { id: "5", name: "Node.js", level: 86, category: "Backend", icon: "nodejs" },
  { id: "6", name: "PostgreSQL", level: 84, category: "Backend", icon: "postgresql" },
  { id: "7", name: "Prisma", level: 86, category: "Backend", icon: "prisma" },
  { id: "8", name: "Git", level: 82, category: "Tools", icon: "git" },
  { id: "9", name: "Figma", level: 78, category: "Design", icon: "figma" },
];

const KEY_LEGENDS = [
  "1", "2", "3", "4", "5", "6", "7", "8", "9",
  "Q", "W", "E", "R", "T", "Y", "U", "I", "O",
  "A", "S", "D", "F", "G", "H", "J", "K",
  "Z", "X", "C", "V", "B", "N", "M",
];

const KEY_PITCHES = [329.63, 392.0, 440.0, 493.88, 587.33, 659.25];

const SkillKeycap = memo(function SkillKeycap({
  skill,
  legend,
  selected,
  pressed,
  inGrid = false,
  onTrigger,
}: {
  skill: Skill;
  legend: string;
  selected: boolean;
  pressed: boolean;
  inGrid?: boolean;
  onTrigger: (skill: Skill) => void;
}) {
  const iconName = skill.icon?.toLowerCase().replace(/[\s/.]/g, "") || "";
  const monochromeIcons = ["github", "nextjs", "vercel", "express", "flask", "prisma"];
  const needsFilter = monochromeIcons.includes(iconName);
  const iconUrl = iconName
    ? `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${iconName}/${iconName}-original.svg`
    : null;

  return (
    <button
      type="button"
      className={`mech-key ${selected ? "is-selected" : ""} ${pressed ? "is-pressed" : ""}`}
      style={inGrid ? { width: "100%", minWidth: 0 } : { flex: "1 1 0%", minWidth: 68 }}
      onMouseEnter={() => {
        if (!inGrid) onTrigger(skill);
      }}
      onClick={() => onTrigger(skill)}
      aria-label={skill.name}
    >
      <span className="mech-key-dish mech-key-skill-dish">
        {/* Top-left keyboard letter legend */}
        <span className="mech-key-legend" style={{ color: "var(--text-secondary)" }}>
          {legend}
        </span>

        {/* Tiny active indicator dot */}
        {selected && (
          <span
            style={{
              position: "absolute",
              top: 5,
              right: 6,
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: "var(--accent)",
            }}
          />
        )}

        {/* Skill Icon */}
        <span
          style={{
            width: 22,
            height: 22,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={iconUrl}
              alt={skill.name}
              width={20}
              height={20}
              loading="lazy"
              style={{
                objectFit: "contain",
                filter: needsFilter ? "var(--skill-icon-filter)" : "none",
              }}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes("-plain")) {
                  target.src = `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${iconName}/${iconName}-plain.svg`;
                } else {
                  target.style.display = "none";
                  const parent = target.parentElement;
                  if (parent) {
                    parent.innerHTML = `<span style="font-size:13px;font-weight:700;color:var(--accent);font-family:var(--font-mono),monospace;">${skill.name.charAt(0).toUpperCase()}</span>`;
                  }
                }
              }}
            />
          ) : (
            <span
              className="font-mono-tech"
              style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}
            >
              {skill.name.charAt(0).toUpperCase()}
            </span>
          )}
        </span>

        {/* Crisp Unclipped Keycap Label */}
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 600,
            color: "var(--text-primary)",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            lineHeight: 1.3,
            opacity: 0.92,
            display: "block",
            width: "100%",
            textAlign: "center",
          }}
        >
          {skill.name}
        </span>
      </span>
    </button>
  );
});

export function SkillsSection({ data }: { data?: Skill[] | null }) {
  const { t, lang } = useLang();
  const skills = data && data.length > 0 ? data : DEFAULT_SKILLS;
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(skills.map((s) => s.category || "Technical")))],
    [skills]
  );

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedSkill, setSelectedSkill] = useState<Skill>(skills[0]);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);
  const [knobAngle, setKnobAngle] = useState(0);

  const filtered = useMemo(
    () =>
      activeCategory === "All"
        ? skills
        : skills.filter((s) => (s.category || "Technical") === activeCategory),
    [skills, activeCategory]
  );

  const activeInfo =
    filtered.find((s) => s.id === selectedSkill?.id) || filtered[0] || skills[0];

  // Partition skills naturally into desktop keyboard rows
  const keyboardRows = useMemo(() => {
    const total = filtered.length;
    if (total <= 8) {
      return { r1: filtered, r2: [] as Skill[], r3: [] as Skill[], r4: [] as Skill[] };
    }
    const r1Count = Math.min(8, Math.ceil(total * 0.36));
    const r2Count = Math.min(8, Math.ceil((total - r1Count) * 0.52));
    const r3Count = Math.min(8, total - r1Count - r2Count);
    const r1 = filtered.slice(0, r1Count);
    const r2 = filtered.slice(r1Count, r1Count + r2Count);
    const r3 = filtered.slice(r1Count + r2Count, r1Count + r2Count + r3Count);
    const r4 = filtered.slice(r1Count + r2Count + r3Count);
    return { r1, r2, r3, r4 };
  }, [filtered]);

  const flashPress = useCallback((keyId: string, pitchIndex = 0) => {
    setPressedKeyId(keyId);
    studioAudio.playKeyClick(KEY_PITCHES[pitchIndex % KEY_PITCHES.length]);
    window.setTimeout(() => {
      setPressedKeyId((curr) => (curr === keyId ? null : curr));
    }, 150);
  }, []);

  const triggerSkill = useCallback(
    (skill: Skill) => {
      setSelectedSkill(skill);
      const idx = filtered.findIndex((s) => s.id === skill.id);
      flashPress(skill.id, Math.max(idx, 0));
    },
    [filtered, flashPress]
  );

  const cycleCategory = useCallback(() => {
    const nextIdx = (categories.indexOf(activeCategory) + 1) % categories.length;
    setActiveCategory(categories[nextIdx]);
    setKnobAngle((prev) => prev + 45);
    flashPress("MOD_TAB", 4);
  }, [categories, activeCategory, flashPress]);

  const resetAll = useCallback(() => {
    setActiveCategory("All");
    if (skills[0]) setSelectedSkill(skills[0]);
    flashPress("MOD_ESC", 0);
  }, [skills, flashPress]);

  const stepSelection = useCallback(
    (dir: number) => {
      if (filtered.length === 0) return;
      const curIdx = filtered.findIndex((s) => s.id === activeInfo?.id);
      const nextIdx = (curIdx + dir + filtered.length) % filtered.length;
      setSelectedSkill(filtered[nextIdx]);
      flashPress(filtered[nextIdx].id, nextIdx);
    },
    [filtered, activeInfo, flashPress]
  );

  // Physical Keyboard Support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        resetAll();
        return;
      }
      if (e.key === "ArrowRight") {
        stepSelection(1);
        return;
      }
      if (e.key === "ArrowLeft") {
        stepSelection(-1);
        return;
      }

      const upper = e.key.toUpperCase();
      const idx = KEY_LEGENDS.indexOf(upper);
      if (idx !== -1 && idx < filtered.length) {
        triggerSkill(filtered[idx]);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filtered, resetAll, stepSelection, triggerSkill]);

  let desktopLegendCursor = 0;

  return (
    <section id="skills" className="section">
      <div className="container">
        {/* Chapter Bar */}
        <div className="chapter-bar">
          <div className="chapter-kicker">
            <span className="chapter-dot chapter-dot-gold" />
            <span>{t.skills.kicker}</span>
          </div>
          <span className="chapter-index">{t.skills.chapter}</span>
        </div>

        {/* Heading + Category Filter Pills */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 20,
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          <h2 className="editorial-heading">
            {t.skills.title}
            <span className="editorial-heading-muted">{t.skills.title_muted}</span>
          </h2>

          {categories.length > 2 && (
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              {categories.map((cat) => {
                const isAct = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      flashPress("MOD_TAB", 3);
                    }}
                    className="font-mono-tech"
                    style={{
                      padding: "6px 13px",
                      borderRadius: 9999,
                      fontSize: 10.5,
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                      border: "1px solid",
                      borderColor: isAct ? "var(--accent)" : "var(--border)",
                      background: isAct ? "var(--accent-light)" : "var(--surface)",
                      color: isAct ? "var(--accent)" : "var(--text-secondary)",
                      transition: "var(--transition)",
                    }}
                  >
                    {cat === "All" && lang === "id" ? "Semua" : cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3D Mechanical Keyboard (Full 75% on Desktop, 100%-Fit Compact Matrix on Mobile) */}
        <div className="mech-kb-stage">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mech-kb-chassis"
          >
            {/* Unified Keyboard Top Bezel (Single Readout + Rotary Knob) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 12,
                padding: "0 2px",
              }}
            >
              {activeInfo ? (
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "7px 13px",
                    borderRadius: 10,
                    background: "rgba(5, 11, 20, 0.72)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    minWidth: 0,
                    maxWidth: "calc(100% - 46px)",
                  }}
                >
                  <span
                    className="font-mono-tech"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: "#f5f2eb",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {activeInfo.name}
                  </span>
                  <span
                    className="font-mono-tech"
                    style={{
                      fontSize: 9.5,
                      color: "var(--accent)",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      flexShrink: 0,
                    }}
                  >
                    {activeInfo.category}
                  </span>
                </div>
              ) : (
                <div />
              )}

              {/* Tactile Aluminum Rotary Knob (cycles category) */}
              <button
                type="button"
                onClick={cycleCategory}
                title={lang === "en" ? "Switch category" : "Ganti kategori"}
                aria-label="Cycle skill category"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  flexShrink: 0,
                  border: "1.5px solid rgba(255,255,255,0.2)",
                  background:
                    "radial-gradient(circle at 35% 30%, #475569, #1e293b 65%, #0f172a)",
                  boxShadow: "0 3px 0 #070d18, 0 5px 10px rgba(0,0,0,0.4)",
                  cursor: "pointer",
                  position: "relative",
                  transform: `rotate(${knobAngle}deg)`,
                  transition: "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 4,
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: 2.5,
                    height: 7,
                    borderRadius: 99,
                    background: "#f5f2eb",
                  }}
                />
              </button>
            </div>

            {/* Recessed Dark Switch Plate */}
            <div className="mech-kb-plate">
              {/* DESKTOP: Full 75% Staggered Mechanical Layout */}
              <div className="mech-kb-desktop-rows">
                {/* ROW 1: ESC + First Skill Row + BACKSPACE */}
                <div className="mech-kb-row">
                  <button
                    type="button"
                    onClick={resetAll}
                    className={`mech-key mech-key-esc ${pressedKeyId === "MOD_ESC" ? "is-pressed" : ""}`}
                    style={{ flex: "1.1 1 0%", minWidth: 66 }}
                  >
                    <span className="mech-key-dish font-mono-tech" style={{ fontSize: 11, fontWeight: 700 }}>
                      ESC
                    </span>
                  </button>

                  {keyboardRows.r1.map((skill) => {
                    const leg = KEY_LEGENDS[desktopLegendCursor++] || "";
                    return (
                      <SkillKeycap
                        key={skill.id}
                        skill={skill}
                        legend={leg}
                        selected={activeInfo?.id === skill.id}
                        pressed={pressedKeyId === skill.id}
                        onTrigger={triggerSkill}
                      />
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => stepSelection(-1)}
                    className="mech-key mech-key-mod"
                    style={{ flex: "1.65 1 0%", minWidth: 96 }}
                    aria-label="Previous skill"
                  >
                    <span
                      className="mech-key-dish font-mono-tech"
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "var(--text-secondary)",
                        gap: 3,
                      }}
                    >
                      <Delete size={14} />
                      <span>BACK</span>
                    </span>
                  </button>
                </div>

                {/* ROW 2: TAB + Second Skill Row + SLASH */}
                {keyboardRows.r2.length > 0 && (
                  <div className="mech-kb-row">
                    <button
                      type="button"
                      onClick={cycleCategory}
                      className={`mech-key mech-key-mod ${pressedKeyId === "MOD_TAB" ? "is-pressed" : ""}`}
                      style={{ flex: "1.5 1 0%", minWidth: 88 }}
                    >
                      <span
                        className="mech-key-dish font-mono-tech"
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: "var(--text-secondary)",
                        }}
                      >
                        TAB ⇥
                      </span>
                    </button>

                    {keyboardRows.r2.map((skill) => {
                      const leg = KEY_LEGENDS[desktopLegendCursor++] || "";
                      return (
                        <SkillKeycap
                          key={skill.id}
                          skill={skill}
                          legend={leg}
                          selected={activeInfo?.id === skill.id}
                          pressed={pressedKeyId === skill.id}
                          onTrigger={triggerSkill}
                        />
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => stepSelection(1)}
                      className="mech-key mech-key-mod"
                      style={{ flex: "1.25 1 0%", minWidth: 74 }}
                      aria-label="Next skill"
                    >
                      <span
                        className="mech-key-dish font-mono-tech"
                        style={{ fontSize: 11, color: "var(--text-secondary)" }}
                      >
                        \ |
                      </span>
                    </button>
                  </div>
                )}

                {/* ROW 3: CAPS + Third Skill Row + ENTER */}
                {keyboardRows.r3.length > 0 && (
                  <div className="mech-kb-row">
                    <button
                      type="button"
                      onClick={cycleCategory}
                      className="mech-key mech-key-mod"
                      style={{ flex: "1.75 1 0%", minWidth: 100 }}
                    >
                      <span
                        className="mech-key-dish font-mono-tech"
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: "var(--text-secondary)",
                        }}
                      >
                        CAPS
                      </span>
                    </button>

                    {keyboardRows.r3.map((skill) => {
                      const leg = KEY_LEGENDS[desktopLegendCursor++] || "";
                      return (
                        <SkillKeycap
                          key={skill.id}
                          skill={skill}
                          legend={leg}
                          selected={activeInfo?.id === skill.id}
                          pressed={pressedKeyId === skill.id}
                          onTrigger={triggerSkill}
                        />
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => stepSelection(1)}
                      className="mech-key mech-key-enter"
                      style={{ flex: "2.1 1 0%", minWidth: 120 }}
                    >
                      <span
                        className="mech-key-dish font-mono-tech"
                        style={{ fontSize: 11, fontWeight: 800, gap: 4 }}
                      >
                        <CornerDownLeft size={14} />
                        <span>ENTER</span>
                      </span>
                    </button>
                  </div>
                )}

                {/* ROW 4: SHIFT + Overflow Skills + SPACEBAR + ARROW CLUSTER */}
                <div className="mech-kb-row">
                  <button
                    type="button"
                    onClick={() => stepSelection(-1)}
                    className="mech-key mech-key-mod"
                    style={{ flex: "1.8 1 0%", minWidth: 96 }}
                  >
                    <span
                      className="mech-key-dish font-mono-tech"
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "var(--text-secondary)",
                      }}
                    >
                      ⇧ SHIFT
                    </span>
                  </button>

                  {keyboardRows.r4.map((skill) => {
                    const leg = KEY_LEGENDS[desktopLegendCursor++] || "";
                    return (
                      <SkillKeycap
                        key={skill.id}
                        skill={skill}
                        legend={leg}
                        selected={activeInfo?.id === skill.id}
                        pressed={pressedKeyId === skill.id}
                        onTrigger={triggerSkill}
                      />
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => stepSelection(1)}
                    className="mech-key"
                    style={{ flex: "4.6 1 0%", minWidth: 220 }}
                  >
                    <span
                      className="mech-key-dish font-mono-tech"
                      style={{
                        flexDirection: "row",
                        gap: 10,
                        fontSize: 10.5,
                        color: "var(--text-secondary)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 2,
                          borderRadius: 99,
                          background: "var(--accent)",
                        }}
                      />
                      <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                        {activeInfo?.name}
                      </span>
                      <span style={{ opacity: 0.65 }}>·</span>
                      <span style={{ color: "var(--accent)" }}>
                        {activeInfo?.category}
                      </span>
                    </span>
                  </button>

                  {/* Mini Arrow Navigation Keys */}
                  <div style={{ display: "flex", gap: 6, flex: "1.9 1 0%", minWidth: 132 }}>
                    <button
                      type="button"
                      onClick={() => stepSelection(-1)}
                      className="mech-key mech-key-mod"
                      style={{ flex: 1 }}
                      aria-label="Previous skill key"
                    >
                      <span className="mech-key-dish" style={{ color: "var(--text-secondary)" }}>
                        <ArrowLeft size={14} />
                      </span>
                    </button>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
                      <button
                        type="button"
                        onClick={() => stepSelection(-1)}
                        className="mech-key mech-key-mod"
                        style={{ height: 35, padding: "2px 2px 5px" }}
                        aria-label="Up skill key"
                      >
                        <span className="mech-key-dish" style={{ color: "var(--text-secondary)", padding: 0 }}>
                          <ArrowUp size={11} />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSelection(1)}
                        className="mech-key mech-key-mod"
                        style={{ height: 35, padding: "2px 2px 5px" }}
                        aria-label="Down skill key"
                      >
                        <span className="mech-key-dish" style={{ color: "var(--text-secondary)", padding: 0 }}>
                          <ArrowDown size={11} />
                        </span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => stepSelection(1)}
                      className="mech-key mech-key-mod"
                      style={{ flex: 1 }}
                      aria-label="Next skill key"
                    >
                      <span className="mech-key-dish" style={{ color: "var(--text-secondary)" }}>
                        <ArrowRight size={14} />
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* MOBILE: 100%-Fit Compact 3D Mechanical Keypad (Zero Horizontal Cutoff!) */}
              <div className="mech-kb-mobile-layout">
                <div className="mech-kb-mobile-grid">
                  {filtered.map((skill, idx) => (
                    <SkillKeycap
                      key={skill.id}
                      skill={skill}
                      legend={KEY_LEGENDS[idx] || String(idx + 1)}
                      selected={activeInfo?.id === skill.id}
                      pressed={pressedKeyId === skill.id}
                      inGrid
                      onTrigger={triggerSkill}
                    />
                  ))}
                </div>

                {/* Compact 100%-Width Bottom Modifier & Spacebar Row */}
                <div className="mech-kb-mobile-mods">
                  <button
                    type="button"
                    onClick={resetAll}
                    className={`mech-key mech-key-esc mech-key-compact-mod ${pressedKeyId === "MOD_ESC" ? "is-pressed" : ""}`}
                    style={{ width: 54, flexShrink: 0 }}
                  >
                    <span className="mech-key-dish font-mono-tech" style={{ fontSize: 10, fontWeight: 700 }}>
                      ESC
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => stepSelection(-1)}
                    className="mech-key mech-key-mod mech-key-compact-mod"
                    style={{ width: 42, flexShrink: 0 }}
                    aria-label="Previous skill"
                  >
                    <span className="mech-key-dish" style={{ color: "var(--text-secondary)" }}>
                      <ArrowLeft size={14} />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => stepSelection(1)}
                    className="mech-key mech-key-compact-mod"
                    style={{ flex: 1, minWidth: 0 }}
                    aria-label="Next skill spacebar"
                  >
                    <span
                      className="mech-key-dish font-mono-tech"
                      style={{
                        flexDirection: "row",
                        gap: 7,
                        fontSize: 10.5,
                        padding: "0 10px",
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 2,
                          borderRadius: 99,
                          background: "var(--accent)",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontWeight: 700,
                          color: "var(--text-primary)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {activeInfo?.name}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => stepSelection(1)}
                    className="mech-key mech-key-mod mech-key-compact-mod"
                    style={{ width: 42, flexShrink: 0 }}
                    aria-label="Next skill"
                  >
                    <span className="mech-key-dish" style={{ color: "var(--text-secondary)" }}>
                      <ArrowRight size={14} />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
}
