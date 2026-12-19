"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  Download, Phone, Mail, Linkedin, MapPin,
  ArrowRight, ChevronRight, Zap, Settings, Cpu, Network,
} from "lucide-react";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { IndustrialBadge } from "@/components/ui/IndustrialBadge";
import { useAppStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

const EASE = [0.23, 1, 0.32, 1] as const;

/* ── Role typing ── */
const ROLES = [
  "Technicien Électromécanique Industriel",
  "Expert en Maintenance Industrielle",
  "Spécialiste Automatisation Industrielle",
  "Technicien Réseaux Industriels",
];

function RoleTyping() {
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const current = ROLES[roleIndex];
    if (!deleting && displayed.length < current.length) {
      const t = setTimeout(() => setDisplayed(current.slice(0, displayed.length + 1)), 50);
      return () => clearTimeout(t);
    }
    if (!deleting && displayed.length === current.length) {
      const t = setTimeout(() => setDeleting(true), 2500);
      return () => clearTimeout(t);
    }
    if (deleting && displayed.length > 0) {
      const t = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 30);
      return () => clearTimeout(t);
    }
    if (deleting && displayed.length === 0) {
      setDeleting(false);
      setRoleIndex((i) => (i + 1) % ROLES.length);
    }
  }, [displayed, deleting, roleIndex]);
  return (
    <span className="gradient-text-blue">
      {displayed}
      <span className="inline-block w-[3px] h-7 ml-1 align-middle" style={{ background: "#FF6A1A", animation: "led-pulse 1s ease-in-out infinite" }} />
    </span>
  );
}

/* ── Static fallbacks ── */
const STATIC_STATS = [
  { value: 120, label: "Incidents Résolus", suffix: "+" },
  { value: 8, label: "Certifications", suffix: "" },
  { value: 4, label: "Années d'Expérience", suffix: "" },
  { value: 15, label: "Technologies Maîtrisées", suffix: "+" },
];
const STATIC_INCIDENTS = [
  { id: "1", title_fr: "Court-circuit armoire électrique L3", category: "Électrique", criticality: "critical", status: "resolved" },
  { id: "2", title_fr: "Défaut variateur Schneider ATV312", category: "Automatisation", criticality: "major", status: "resolved" },
  { id: "3", title_fr: "Vibrations excessives moteur pompe hydraulique", category: "Mécanique", criticality: "medium", status: "resolved" },
  { id: "4", title_fr: "Perte communication Profinet capteur pression", category: "Réseaux", criticality: "major", status: "resolved" },
  { id: "5", title_fr: "Surchauffe compresseur air instrument", category: "Utilitaires", criticality: "critical", status: "resolved" },
  { id: "6", title_fr: "Erreur encodeur axe 3 robot KUKA", category: "Automatisation", criticality: "major", status: "resolved" },
];

/* ── Section label: index + title, technical drawing style ── */
function SectionLabel({ index, children, color = "#FF8A3D" }: { index: string; children: React.ReactNode; color?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="label-tag" style={{ color: "#525C69" }}>{index}</span>
      <span className="h-px w-8" style={{ background: color }} />
      <span className="label-tag" style={{ color }}>{children}</span>
    </div>
  );
}

/* ── Industrial Portrait Frame ── */
function PortraitFrame({ src }: { src: string | null }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative select-none max-w-[460px] mx-auto lg:mx-0">
      {/* Measurement ruler (decorative) */}
      <div className="absolute -left-7 top-6 bottom-6 hidden xl:flex flex-col justify-between pointer-events-none" aria-hidden>
        {Array.from({ length: 21 }, (_, i) => (
          <span key={i} className="block h-px" style={{ width: i % 5 === 0 ? 14 : 7, background: i % 5 === 0 ? "rgba(22,119,255,0.7)" : "rgba(163,173,186,0.3)" }} />
        ))}
      </div>

      {/* Outer glow */}
      <div className="absolute -inset-6 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(22,119,255,0.12) 0%, rgba(22,119,255,0.06) 35%, rgba(22,119,255,0.02) 60%, transparent 80%)" }} />

      {/* Main frame */}
      <div className="relative overflow-hidden hud-corners"
        style={{ borderRadius: 10, border: "1px solid rgba(163,173,186,0.2)", boxShadow: "0 0 0 6px rgba(13,16,21,0.55), 0 0 0 7px rgba(163,173,186,0.08), 0 30px 70px rgba(0,0,0,0.55)" }}>

        {/* Animated scan line */}
        {!reduce && (
          <motion.div className="absolute left-0 right-0 h-px z-20 pointer-events-none"
            style={{ background: "linear-gradient(90deg, transparent 0%, rgba(54,197,240,0.8) 50%, transparent 100%)", boxShadow: "0 0 12px rgba(22,119,255,0.6)" }}
            animate={{ top: ["0%", "100%", "0%"] }}
            transition={{ duration: 7, repeat: Infinity, ease: "linear" }} />
        )}

        {/* Portrait or Placeholder */}
        {src ? (
          <Image src={src} alt="Walid El Bachouri — Technicien Électromécanique"
            width={560} height={680} priority
            className="w-full object-cover object-top"
            style={{ aspectRatio: "4/5", filter: "brightness(0.95) contrast(1.08) saturate(0.9)" }} />
        ) : (
          <div className="w-full flex flex-col items-center justify-center gap-4 metal-brushed"
            style={{ aspectRatio: "4/5" }}>
            <div className="w-32 h-32 flex items-center justify-center text-5xl font-bold"
              style={{ borderRadius: 10, background: "linear-gradient(135deg, rgba(22,119,255,0.16), rgba(22,119,255,0.03))", border: "1px solid rgba(22,119,255,0.35)", color: "#FF8A3D", fontFamily: "var(--font-display)" }}>
              WB
            </div>
            <p className="text-xs text-center px-8 leading-relaxed" style={{ color: "#6F7A89" }}>
              Ajoutez votre photo depuis<br />Admin → Profil & Contact
            </p>
          </div>
        )}

        {/* Bottom gradient */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(to top, rgba(7,9,12,0.85) 0%, transparent 42%)" }} />

        {/* Status badge */}
        <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 z-20"
          style={{ borderRadius: 6, background: "rgba(7,9,12,0.92)", border: "1px solid rgba(45,212,191,0.3)" }}>
          <span className="led" />
          <span className="label-tag" style={{ color: "#2DD4BF" }}>TECHNICIEN ACTIF — MAROC</span>
        </div>

        {/* Company tag */}
        <div className="absolute top-4 right-4 z-20 px-3 py-1.5"
          style={{ borderRadius: 6, background: "rgba(7,9,12,0.9)", border: "1px solid rgba(163,173,186,0.18)" }}>
          <span className="label-tag" style={{ color: "#A3ADBA" }}>IMACAB · 2023–</span>
        </div>
      </div>

      {/* Floating card */}
      <motion.div className="absolute -right-6 top-16 px-4 py-3 z-30 hidden lg:block panel-steel"
        animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        style={{ borderRadius: 8, borderLeft: "2px solid #FF6A1A" }}>
        <div className="text-3xl font-bold leading-none" style={{ color: "#FF8A3D", fontFamily: "var(--font-display)" }}>4+</div>
        <div className="label-tag mt-1" style={{ color: "#8B96A5", fontSize: "0.6rem" }}>Années terrain</div>
      </motion.div>

      {/* Second floating card */}
      <motion.div className="absolute -left-6 bottom-20 px-4 py-3 z-30 hidden lg:block panel-steel"
        animate={reduce ? undefined : { y: [0, 8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        style={{ borderRadius: 8, borderLeft: "2px solid #1677FF" }}>
        <div className="text-3xl font-bold leading-none" style={{ color: "#36C5F0", fontFamily: "var(--font-display)" }}>120+</div>
        <div className="label-tag mt-1" style={{ color: "#8B96A5", fontSize: "0.6rem" }}>Incidents résolus</div>
      </motion.div>
    </div>
  );
}

/* ── Decorative HUD around the hero (desktop only) ── */
function HeroHud() {
  return (
    <div className="absolute inset-0 pointer-events-none hidden lg:block" aria-hidden>
      <div className="absolute top-24 left-0 right-0 container-portfolio flex justify-between">
        <span className="label-tag" style={{ color: "#525C69" }}>◢ CELL 01 — INDUSTRIAL IDENTITY</span>
        <span className="label-tag" style={{ color: "#525C69" }}>MAINTENANCE · AUTOMATION · INDUSTRY 4.0</span>
      </div>
      {/* right-hand scale */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 items-end">
        {Array.from({ length: 13 }, (_, i) => (
          <span key={i} className="block h-px" style={{ width: i === 6 ? 22 : i % 3 === 0 ? 12 : 6, background: i === 6 ? "#1677FF" : "rgba(163,173,186,0.28)" }} />
        ))}
      </div>
    </div>
  );
}

/* ══ Main Page ══ */
export default function HomePage() {
  const { language } = useAppStore();
  const reduce = useReducedMotion();

  /* Supabase data */
  const [portrait, setPortrait] = useState<string | null>(null);
  const [heroIntro, setHeroIntro] = useState("Opérant à l'intersection de la maintenance, de l'automatisation et de l'intelligence industrielle. Spécialiste des environnements de production modernes et des technologies Industrie 4.0.");
  const [visionTitle, setVisionTitle] = useState("Vision Professionnelle");
  const [visionText, setVisionText] = useState("Technicien électromécanique industriel avec une expertise terrain acquise dans des environnements de production exigeants. Spécialisé dans la maintenance préventive et corrective, l'automatisation des processus industriels et le diagnostic des systèmes complexes.");
  const [objectivesText, setObjectivesText] = useState("Mon objectif : contribuer à l'évolution vers l'Industrie 4.0 en combinant expertise technique traditionnelle et adoption des technologies intelligentes — IIoT, maintenance prédictive, réseaux industriels avancés.");
  const [stats, setStats] = useState(STATIC_STATS);
  const [incidents, setIncidents] = useState(STATIC_INCIDENTS);
  const [contactInfo, setContactInfo] = useState({ phone: "+212 6XX XXX XXX", email: "walid.elbachouri@email.com", linkedin: "linkedin.com/in/walid-el-bachouri", location: "Maroc" });

  useEffect(() => {
    const sb = createClient();

    // Load profile
    sb.from("profile").select("*").limit(1).maybeSingle().then(({ data }) => {
      if (!data) return;
      if (data.portrait_url) setPortrait(data.portrait_url);
      if (data.hero_intro_fr) setHeroIntro(language === "en" ? (data.hero_intro_en || data.hero_intro_fr) : data.hero_intro_fr);
      if (data.vision_title_fr) setVisionTitle(language === "en" ? (data.vision_title_en || data.vision_title_fr) : data.vision_title_fr);
      if (data.vision_fr) setVisionText(language === "en" ? (data.vision_en || data.vision_fr) : data.vision_fr);
      if (data.objectives_fr) setObjectivesText(language === "en" ? (data.objectives_en || data.objectives_fr) : data.objectives_fr);
      setContactInfo({ phone: data.phone || contactInfo.phone, email: data.email || contactInfo.email, linkedin: data.linkedin || contactInfo.linkedin, location: data.location || contactInfo.location });
    });

    // Load stats
    sb.from("stats").select("*").order("sort_order").then(({ data }) => {
      if (data && data.length > 0) {
        setStats(data.map((s: { value: number; label_fr: string; label_en: string; suffix: string }) => ({
          value: s.value,
          label: language === "en" ? (s.label_en || s.label_fr) : s.label_fr,
          suffix: s.suffix,
        })));
      }
    });

    // Load incidents
    sb.from("incidents").select("id,title_fr,domain,criticality,status").order("created_at", { ascending: false }).limit(8).then(({ data }) => {
      if (data && data.length > 0) {
        setIncidents(data.map((i: { id: string; title_fr: string; domain: string; criticality: string; status: string }) => ({
          id: i.id, title_fr: i.title_fr, category: i.domain, criticality: i.criticality, status: i.status,
        })));
      }
    });
  }, [language]);

  const displayIncidents = incidents.length > 0 ? incidents : STATIC_INCIDENTS;

  return (
    <div>
      {/* ══════════════════════════════════════════════ HERO ══ */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <HeroHud />

        {/* readability pool behind the copy (3D robot sits behind on the right) */}
        <div className="hero-scrim hidden lg:block" style={{ right: "2%", top: "12%", width: "58%", height: "80%" }} />

        {/* Bottom fade into content */}
        <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
          style={{ background: "linear-gradient(to top, rgba(7,9,12,0.9), transparent)" }} />

        <div className="container-portfolio relative z-10 pt-28 pb-20 w-full">
          <div className="grid lg:grid-cols-12 gap-12 xl:gap-16 items-center">

            {/* ── LEFT : Portrait ── */}
            <motion.div
              initial={{ opacity: 0, x: -50, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 1, ease: EASE, delay: 0.2 }}
              className="order-2 lg:order-1 lg:col-span-5"
            >
              <PortraitFrame src={portrait} />
            </motion.div>

            {/* ── RIGHT : Content ── */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.3 }}
              className="order-1 lg:order-2 lg:col-span-7 relative"
            >
              {/* Status pill */}
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}
                className="inline-flex items-center gap-3 px-3.5 py-2 mb-7"
                style={{ borderRadius: 6, background: "rgba(13,16,21,0.8)", border: "1px solid rgba(45,212,191,0.28)" }}>
                <span className="led" />
                <span className="label-tag" style={{ color: "#2DD4BF" }}>DISPONIBLE — MAROC</span>
              </motion.div>

              {/* Name */}
              <h1 className="heading-hero mb-5" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>
                <span className="block overflow-hidden pb-1">
                  <motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.55, duration: 0.9, ease: EASE }}>
                    Walid
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <motion.span className="block gradient-text-orange" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ delay: 0.7, duration: 0.9, ease: EASE }}>
                    El Bachouri
                  </motion.span>
                </span>
              </h1>

              {/* Role typing */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.0, duration: 0.6 }}
                className="heading-md mb-6 min-h-[2.5rem] flex items-center gap-3" style={{ fontFamily: "var(--font-display)" }}>
                <span className="h-px w-10 hidden sm:block" style={{ background: "#FF6A1A" }} />
                <RoleTyping />
              </motion.div>

              {/* Intro */}
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.6 }}
                className="text-base md:text-[1.05rem] mb-8 leading-relaxed max-w-xl" style={{ color: "#A3ADBA" }}>
                {heroIntro}
              </motion.p>

              {/* Expertise badges */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.6 }}
                className="flex flex-wrap gap-2 mb-9">
                {[
                  { icon: Zap, label: "Systèmes Électriques" },
                  { icon: Settings, label: "Maintenance" },
                  { icon: Cpu, label: "Automatisation" },
                  { icon: Network, label: "Réseaux Industriels" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 px-3 py-1.5"
                    style={{ borderRadius: 6, background: "rgba(13,16,21,0.82)", border: "1px solid rgba(163,173,186,0.14)" }}>
                    <Icon size={13} style={{ color: "#36C5F0" }} />
                    <span className="text-xs font-medium" style={{ color: "#C5CDD6" }}>{label}</span>
                  </div>
                ))}
              </motion.div>

              {/* CTA */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.6 }}
                className="flex flex-wrap gap-4">
                <a href="/cv.pdf" download className="btn-primary">
                  <Download size={16} /> Télécharger CV
                </a>
                <Link href="/troubleshooting" className="btn-ghost group">
                  Voir mes interventions <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2, duration: 0.8 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2" style={{ color: "#6F7A89" }} aria-hidden>
          <div className="w-5 h-8 rounded-full flex justify-center pt-1.5" style={{ border: "1px solid rgba(163,173,186,0.3)" }}>
            <motion.span className="block w-0.5 h-2 rounded-full" style={{ background: "#1677FF" }}
              animate={reduce ? undefined : { y: [0, 8, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
          </div>
          <span className="label-tag" style={{ fontSize: "0.6rem" }}>SCROLL</span>
        </motion.div>
      </section>

      {/* ══════════════════════════════════════════ VISION ══ */}
      <section className="section-pad relative overflow-hidden">
        <div className="container-portfolio relative z-10">
          <div className="max-w-4xl mx-auto panel-steel hud-corners p-7 md:p-12" style={{ borderRadius: 12 }}>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.7 }}>
              <SectionLabel index="01">◆ VISION & IDENTITÉ</SectionLabel>
              <h2 className="heading-xl mb-8" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>{visionTitle}</h2>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay: 0.15 }}
              className="space-y-5 mb-10" style={{ color: "#A3ADBA", lineHeight: 1.85 }}>
              <p className="text-base">{visionText}</p>
              <p className="text-base pl-4" style={{ color: "#8B96A5", borderLeft: "2px solid rgba(255,106,26,0.6)" }}>{objectivesText}</p>
            </motion.div>

            {/* Key domains */}
            <motion.div initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 mb-10">
              {["Maintenance Industrielle", "Automatisation & API", "Réseaux Industriels", "Industrie 4.0", "Électromécanique", "Troubleshooting"].map((domain, i) => (
                <div key={domain} className="group flex items-center gap-3 px-3.5 py-3 transition-colors duration-300"
                  style={{ borderRadius: 6, background: "rgba(7,9,12,0.55)", border: "1px solid rgba(163,173,186,0.1)" }}>
                  <span className="label-tag" style={{ color: "#36C5F0", fontSize: "0.6rem" }}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-xs font-medium flex-1" style={{ color: "#C5CDD6" }}>{domain}</span>
                  <ChevronRight size={12} className="transition-transform duration-300 group-hover:translate-x-0.5" style={{ color: "#525C69" }} />
                </div>
              ))}
            </motion.div>

            <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
              <Link href="/expertise" className="inline-flex items-center gap-2 font-semibold text-sm transition-all duration-300 hover:gap-3" style={{ color: "#36C5F0" }}>
                Découvrir mon parcours terrain <ArrowRight size={16} />
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════ CARDS ══ */}
      <section className="section-pad-sm relative">
        <div className="section-divider mb-16" />
        <div className="container-portfolio">
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* CV Card */}
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
              whileHover={reduce ? undefined : { y: -6 }} className="relative p-8 overflow-hidden group panel-steel hud-corners"
              style={{ borderRadius: 12 }}>
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: "radial-gradient(circle at 20% 0%, rgba(255,106,26,0.12), transparent 60%)" }} />
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 flex items-center justify-center" style={{ borderRadius: 8, background: "rgba(255,106,26,0.1)", border: "1px solid rgba(255,106,26,0.3)" }}>
                  <Download size={22} style={{ color: "#FF8A3D" }} />
                </div>
                <span className="label-tag" style={{ color: "#525C69" }}>DOC · PDF</span>
              </div>
              <h3 className="heading-md mb-2" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>Curriculum Vitae</h3>
              <p className="text-sm mb-6" style={{ color: "#8B96A5" }}>Télécharger mon CV complet au format PDF — Mise à jour 2025</p>
              <a href="/cv.pdf" download className="btn-primary">
                <Download size={14} /> Télécharger CV
              </a>
            </motion.div>

            {/* Contact Card */}
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}
              whileHover={reduce ? undefined : { y: -6 }} className="relative p-8 overflow-hidden group panel-steel"
              style={{ borderRadius: 12 }}>
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: "radial-gradient(circle at 80% 0%, rgba(54,197,240,0.1), transparent 60%)" }} />
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 flex items-center justify-center" style={{ borderRadius: 8, background: "rgba(54,197,240,0.1)", border: "1px solid rgba(54,197,240,0.3)" }}>
                  <Mail size={22} style={{ color: "#B9E8FF" }} />
                </div>
                <span className="label-tag" style={{ color: "#525C69" }}>CONTACT · I/O</span>
              </div>
              <h3 className="heading-md mb-4" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>Contact</h3>
              <div className="space-y-3 mb-6">
                {[
                  { icon: Phone, label: contactInfo.phone },
                  { icon: Mail, label: contactInfo.email },
                  { icon: Linkedin, label: contactInfo.linkedin },
                  { icon: MapPin, label: contactInfo.location },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2.5">
                    <Icon size={14} style={{ color: "#B9E8FF", flexShrink: 0 }} />
                    <span className="text-xs" style={{ color: "#A3ADBA" }}>{label}</span>
                  </div>
                ))}
              </div>
              <a href="/business-card.pdf" download className="btn-ghost">
                <Download size={14} /> Carte de visite PDF
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════ INCIDENT STREAM ══ */}
      <section className="section-pad-sm overflow-hidden">
        <div className="container-portfolio mb-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <SectionLabel index="02" color="#36C5F0">
                <span className="inline-flex items-center gap-2"><span className="led led--orange" style={{ width: 6, height: 6 }} />◆ LIVE FEED</span>
              </SectionLabel>
              <h2 className="heading-lg" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>Dernières Interventions</h2>
            </div>
            <Link href="/troubleshooting" className="flex items-center gap-2 text-sm font-medium transition-all duration-300 hover:gap-3 shrink-0" style={{ color: "#36C5F0" }}>
              Voir tout <ArrowRight size={14} />
            </Link>
          </div>
        </div>
        <div className="relative overflow-hidden py-3">
          <motion.div animate={reduce ? undefined : { x: ["0%", "-50%"] }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} className="flex gap-4 w-max">
            {[...displayIncidents, ...displayIncidents].map((incident, i) => (
              <Link href="/troubleshooting" key={`${incident.id}-${i}`}
                className="flex-shrink-0 w-72 p-5 card-hover group"
                style={{ borderRadius: 10, background: "rgba(13,16,21,0.78)", border: "1px solid rgba(163,173,186,0.12)" }}>
                <div className="flex items-start justify-between mb-3">
                  <IndustrialBadge variant="criticality" value={incident.criticality}>
                    {incident.criticality === "critical" ? "Critique" : incident.criticality === "major" ? "Majeur" : incident.criticality === "medium" ? "Modéré" : "Mineur"}
                  </IndustrialBadge>
                  <IndustrialBadge variant="status" value={incident.status}>✓ Résolu</IndustrialBadge>
                </div>
                <h4 className="text-sm font-semibold mb-3 group-hover:text-white transition-colors line-clamp-2" style={{ color: "#D5DBE2" }}>
                  {incident.title_fr}
                </h4>
                <div className="flex items-center justify-between">
                  <div className="label-tag" style={{ color: "#6F7A89" }}>{incident.category}</div>
                  <span className="label-tag" style={{ color: "#3A424D" }}>#{String(incident.id).slice(0, 4).toUpperCase()}</span>
                </div>
              </Link>
            ))}
          </motion.div>
          <div className="absolute left-0 top-0 bottom-0 w-24 pointer-events-none" style={{ background: "linear-gradient(to right, #07090C, transparent)" }} />
          <div className="absolute right-0 top-0 bottom-0 w-24 pointer-events-none" style={{ background: "linear-gradient(to left, #07090C, transparent)" }} />
        </div>
      </section>

      {/* ══════════════════════════════════════ STATS ══ */}
      <section className="section-pad relative">
        <div className="section-divider mb-16" />
        <div className="container-portfolio">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="text-center mb-12 flex flex-col items-center">
            <SectionLabel index="03">◆ IMPACT</SectionLabel>
            <h2 className="heading-xl" style={{ color: "#F4F6F8", fontFamily: "var(--font-display)" }}>En chiffres</h2>
          </motion.div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <AnimatedCounter key={stat.label} value={stat.value} label={stat.label} suffix={stat.suffix} delay={i * 0.1} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
