import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { CertificatesSection } from "@/components/sections/CertificatesSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { Footer } from "@/components/Footer";
import { CurtainSheetShell } from "@/components/CurtainSheetShell";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getPortfolioData() {
  try {
    const [
      hero,
      about,
      skills,
      projects,
      experiences,
      contact,
      socials,
      certificates,
    ] = await Promise.all([
      prisma.hero.findFirst({ where: { published: true } }),
      prisma.about.findFirst({ where: { published: true } }),
      prisma.skill.findMany({
        where: { published: true },
        orderBy: { order: "asc" },
      }),
      prisma.project.findMany({
        where: { published: true },
        orderBy: [{ featured: "desc" }, { order: "asc" }],
      }),
      prisma.experience.findMany({
        where: { published: true },
        orderBy: { start_date: "desc" },
      }),
      prisma.contact.findFirst({ where: { published: true } }),
      prisma.social.findMany({
        where: { published: true },
        orderBy: { order: "asc" },
      }),
      prisma.certificate.findMany({
        where: { published: true },
        orderBy: { order: "asc" },
      }),
    ]);
    return {
      hero,
      about,
      skills,
      projects,
      experiences,
      contact,
      socials,
      certificates,
    };
  } catch {
    return {
      hero: null,
      about: null,
      skills: [],
      projects: [],
      experiences: [],
      contact: null,
      socials: [],
      certificates: [],
    };
  }
}

export default async function HomePage() {
  const {
    hero,
    about,
    skills,
    projects,
    experiences,
    contact,
    socials,
    certificates,
  } = await getPortfolioData();

  // Compute dynamic career stats from Prisma records
  const earliestYear = experiences.reduce<number>((min, exp) => {
    const y = new Date(exp.start_date).getFullYear();
    return Number.isFinite(y) && y < min ? y : min;
  }, new Date().getFullYear() - 3);
  const yearsExp = Math.max(1, new Date().getFullYear() - earliestYear);

  const ownerName =
    contact?.site_name ||
    hero?.title_id ||
    hero?.title_en ||
    "Ahmad Helmi Afandi";

  return (
    <>
      <Navbar
        hero={hero}
        contact={contact}
        avatarUrl={about?.image || hero?.image}
      />

      <main>
        {/* Opening Living 3D WebGL Atmosphere + Tactile 3D Builder Deck (Sticky) */}
        <HeroSection
          data={hero}
          socials={socials.length > 0 ? socials : null}
        />

        {/* Rounded Architectural Curtain Sheet sliding up over the Sticky Hero */}
        <CurtainSheetShell>
          {/* 01 / Selected Work — Large-Format 3D Spatial Showcase */}
          <ProjectsSection data={projects.length > 0 ? projects : null} />

          {/* 02 / A Little About Me — True 3D Interactive Flippable Lanyard Pass */}
          <AboutSection
            data={about}
            ownerName={ownerName}
            location={contact?.location || "Jepara, ID"}
            badgeText={hero?.badge_en || hero?.badge_id || undefined}
            cvUrl={hero?.cv_url}
            stats={{
              yearsExp,
              projectsCount: projects.length,
              certsCount: certificates.length,
            }}
          />

          {/* 03 / Capabilities & Stack — 3D Tactile Mechanical Keycap Matrix */}
          <SkillsSection data={skills.length > 0 ? skills : null} />

          {/* 04 / Career Journey — 3D Depth Career Spine */}
          <ExperienceSection
            data={experiences.length > 0 ? experiences : null}
          />

          {/* 05 / Verified Credentials — 3D Iridescent Foil Cards */}
          <CertificatesSection
            data={certificates.length > 0 ? certificates : null}
          />
        </CurtainSheetShell>

        {/* 06 / Atmospheric Horizon Bookend Contact & Editorial Footer */}
        <ContactSection
          contact={contact}
          socials={socials.length > 0 ? socials : null}
          cvUrl={hero?.cv_url}
        />
      </main>

      <Footer contact={contact} hero={hero} />
    </>
  );
}
