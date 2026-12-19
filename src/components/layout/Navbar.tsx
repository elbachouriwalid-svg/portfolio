"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getTranslation } from "@/lib/i18n";

const NAV_LINKS = [
  { href: "/", key: "home" },
  { href: "/expertise", key: "expertise" },
  { href: "/troubleshooting", key: "troubleshooting" },
  { href: "/academic", key: "academic" },
  { href: "/library", key: "library" },
  { href: "/loisirs", key: "loisirs" },
] as const;

/** Brand mark: hex-nut outline with a "W" — machined part feel. */
function BrandMark() {
  return (
    <div className="relative w-9 h-9 flex items-center justify-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full transition-transform duration-700 group-hover:rotate-[60deg]" aria-hidden>
        <polygon points="20,2 35.6,11 35.6,29 20,38 4.4,29 4.4,11" fill="rgba(22,119,255,0.1)" stroke="#1677FF" strokeWidth="1.6" />
        <circle cx="20" cy="20" r="11" fill="none" stroke="rgba(255,138,61,0.55)" strokeWidth="1" />
      </svg>
      <span className="relative text-sm font-bold" style={{ fontFamily: "var(--font-display)", color: "#F4F6F8" }}>W</span>
    </div>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { language, setLanguage } = useAppStore();
  const t = getTranslation(language);
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (isAdmin) return null;

  return (
    <>
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="fixed top-0 left-0 right-0 z-50"
        style={{
          borderBottom: scrolled ? "1px solid rgba(163, 173, 186, 0.1)" : "1px solid transparent",
          transition: "border-color 0.5s",
        }}
      >
        {/* Two fixed background layers cross-faded with opacity only (compositor-friendly).
            No backdrop-filter: toggling it created / destroyed a GPU layer (visible flash)
            and forced a re-blur of the live 3D canvas on every frame. */}
        <span
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, rgba(7,9,12,0.7), transparent)", opacity: scrolled ? 0 : 1, transition: "opacity 0.5s", willChange: "opacity" }}
        />
        <span
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{ background: "rgba(7, 9, 12, 0.9)", boxShadow: "0 8px 30px rgba(0, 0, 0, 0.35)", opacity: scrolled ? 1 : 0, transition: "opacity 0.5s", willChange: "opacity" }}
        />
        <div className="relative container-portfolio flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <BrandMark />
            <div>
              <div
                className="font-bold text-[1.05rem] leading-none uppercase tracking-wide"
                style={{ fontFamily: "var(--font-display)", color: "#F4F6F8" }}
              >
                Walid El Bachouri
              </div>
              <div className="label-tag mt-1" style={{ color: "#FF8A3D", fontSize: "0.56rem" }}>
                Industrial Technician
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map(({ href, key }) => {
              const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className="relative px-3 py-2 text-[0.82rem] font-medium transition-colors duration-300 group"
                  style={{ color: isActive ? "#F4F6F8" : "rgba(163,173,186,0.85)" }}
                  aria-current={isActive ? "page" : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute inset-0"
                      style={{
                        borderRadius: 6,
                        background: "rgba(22,119,255,0.1)",
                        border: "1px solid rgba(22,119,255,0.32)",
                      }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    >
                      <span className="absolute left-1/2 -translate-x-1/2 -bottom-px h-[2px] w-5" style={{ background: "#FF6A1A", boxShadow: "0 0 8px #FF6A1A" }} />
                    </motion.div>
                  )}
                  <span className="relative z-10 group-hover:text-white transition-colors duration-200">
                    {t.nav[key as keyof typeof t.nav]}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Language toggle */}
            <div
              className="flex items-center p-0.5"
              style={{
                borderRadius: 6,
                background: "rgba(13,16,21,0.75)",
                border: "1px solid rgba(163,173,186,0.16)",
              }}
            >
              {(["fr", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className="px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-wider transition-all duration-300"
                  style={{
                    borderRadius: 4,
                    fontFamily: "var(--font-mono)",
                    background: language === lang ? "linear-gradient(135deg, #1677FF, #0F5FD6)" : "transparent",
                    color: language === lang ? "white" : "rgba(163,173,186,0.75)",
                  }}
                  aria-pressed={language === lang}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Mobile menu toggle */}
            <button
              className="lg:hidden w-9 h-9 flex items-center justify-center transition-all duration-300"
              style={{ borderRadius: 6, border: "1px solid rgba(163,173,186,0.2)", color: "white", background: "rgba(13,16,21,0.7)" }}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Scroll progress (signal line) */}
        <motion.div
          className="absolute left-0 right-0 bottom-0 h-[2px] origin-left"
          style={{ scaleX: progress, background: "linear-gradient(90deg, #FF6A1A, #1677FF 65%, #36C5F0)", boxShadow: "0 0 10px rgba(22,119,255,0.5)" }}
        />
      </motion.nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-y-0 right-0 z-40 w-72 lg:hidden"
            style={{
              background: "rgba(7,9,12,0.98)",
              borderLeft: "1px solid rgba(22,119,255,0.25)",
            }}
          >
            <div className="flex flex-col pt-20 pb-8 px-6 h-full">
              <div className="label-tag mb-4" style={{ color: "#525C69" }}>NAVIGATION</div>
              <div className="flex flex-col gap-1.5">
                {NAV_LINKS.map(({ href, key }, i) => {
                  const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-300"
                      style={{
                        borderRadius: 6,
                        background: isActive ? "rgba(22,119,255,0.1)" : "transparent",
                        border: isActive ? "1px solid rgba(22,119,255,0.32)" : "1px solid transparent",
                        color: isActive ? "white" : "rgba(163,173,186,0.85)",
                      }}
                    >
                      <span className="label-tag" style={{ color: isActive ? "#FF8A3D" : "#525C69", fontSize: "0.6rem" }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {t.nav[key as keyof typeof t.nav]}
                    </Link>
                  );
                })}
              </div>
              <div className="mt-auto h-2 hazard-stripe opacity-60" style={{ borderRadius: 2 }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 lg:hidden"
            style={{ background: "rgba(0,0,0,0.55)" }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
