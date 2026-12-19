"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store";

const BOOT_SEQUENCE = [
  { id: "power", label: "POWER SYSTEM", delay: 400 },
  { id: "automation", label: "AUTOMATION NETWORK", delay: 900 },
  { id: "maintenance", label: "MAINTENANCE CENTER", delay: 1400 },
  { id: "database", label: "TECHNICAL DATABASE", delay: 1900 },
  { id: "identity", label: "INDUSTRIAL IDENTITY", delay: 2400 },
];

/** Spur-gear outline used as the boot spinner. */
function gearPath(z: number, rRoot: number, rTip: number) {
  const step = (Math.PI * 2) / z;
  let d = "";
  for (let i = 0; i < z; i++) {
    const a = i * step;
    ([[rRoot, a], [rTip, a + step * 0.2], [rTip, a + step * 0.4], [rRoot, a + step * 0.6]] as const).forEach(([r, ang], k) => {
      d += `${i === 0 && k === 0 ? "M" : "L"}${(50 + Math.cos(ang) * r).toFixed(2)} ${(50 + Math.sin(ang) * r).toFixed(2)} `;
    });
  }
  return d + "Z";
}
const GEAR_A = gearPath(16, 38, 46);
const GEAR_B = gearPath(10, 22, 30);

export function IndustrialLoader() {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState(0);
  const [accessGranted, setAccessGranted] = useState(false);
  const setLoaderDone = useAppStore((s) => s.setLoaderDone);

  useEffect(() => {
    if (sessionStorage.getItem("loader_done")) {
      setVisible(false);
      setLoaderDone(true);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    BOOT_SEQUENCE.forEach((item, i) => {
      timers.push(setTimeout(() => setPhase(i + 1), item.delay));
    });

    timers.push(setTimeout(() => setAccessGranted(true), 2900));
    timers.push(setTimeout(() => {
      setVisible(false);
      setLoaderDone(true);
      sessionStorage.setItem("loader_done", "1");
    }, 4200));
    return () => timers.forEach(clearTimeout);
  }, [setLoaderDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
          style={{ background: "#07090C" }}
        >
          {/* Blueprint grid */}
          <div
            className="absolute inset-0 industrial-grid opacity-60"
            style={{ backgroundSize: "40px 40px", maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)" }}
          />

          {/* Warm core glow */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(22,119,255,0.12) 0%, transparent 65%)" }}
          />

          {/* Scan line */}
          <div
            className="absolute left-0 right-0 h-px pointer-events-none"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(54,197,240,0.45), transparent)",
              animation: "scan 6s linear infinite",
            }}
          />

          {/* Main content */}
          <div className="relative z-10 text-center px-6 max-w-lg w-full">
            {/* Gear spinner */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="relative mx-auto mb-6 w-24 h-20"
              aria-hidden
            >
              <svg viewBox="0 0 100 100" className="absolute left-0 top-0 w-16 h-16" style={{ animation: "spin-slow 6s linear infinite" }}>
                <path d={GEAR_A} fill="none" stroke="#FF6A1A" strokeWidth="2" />
                <circle cx="50" cy="50" r="12" fill="none" stroke="#FF6A1A" strokeWidth="2" />
              </svg>
              <svg viewBox="0 0 100 100" className="absolute right-0 bottom-0 w-11 h-11" style={{ animation: "spin-slow 3.75s linear infinite reverse" }}>
                <path d={GEAR_B} fill="none" stroke="#36C5F0" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="8" fill="none" stroke="#36C5F0" strokeWidth="2.5" />
              </svg>
            </motion.div>

            {/* Logo / Brand */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-8"
            >
              <div
                className="inline-flex items-center gap-3 mb-4 px-3.5 py-1.5"
                style={{ borderRadius: 6, border: "1px solid rgba(22,119,255,0.3)", background: "rgba(22,119,255,0.06)" }}
              >
                <span className="led led--orange" />
                <span className="label-tag" style={{ color: "#FF8A3D" }}>
                  INDUSTRIAL IDENTITY PLATFORM
                </span>
              </div>
              <h1
                className="heading-lg"
                style={{ fontFamily: "var(--font-display)", color: "#F4F6F8", letterSpacing: "0.04em" }}
              >
                WALID EL BACHOURI
              </h1>
            </motion.div>

            {/* Boot sequence */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="mb-7 text-left hud-corners"
              style={{
                background: "rgba(0,0,0,0.45)",
                border: "1px solid rgba(163,173,186,0.14)",
                borderRadius: 8,
                padding: "1.4rem 1.5rem",
              }}
            >
              <p className="loader-text" style={{ color: "#36C5F0", opacity: 0.8, marginBottom: "1rem" }}>
                INITIALIZING INDUSTRIAL SYSTEMS...
              </p>
              {BOOT_SEQUENCE.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={phase > i ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.3 }}
                  className="loader-text flex items-center justify-between mb-2"
                  style={{ color: phase > i ? "#E5E9EE" : "transparent" }}
                >
                  <span>
                    <span style={{ color: "#525C69" }}>{String(i + 1).padStart(2, "0")} › </span>
                    {item.label}
                  </span>
                  <span style={{ color: "#36F59A", fontWeight: 600 }}>
                    {phase > i ? "OK ✓" : "..."}
                  </span>
                </motion.div>
              ))}
            </motion.div>

            {/* Progress bar */}
            <div
              style={{
                height: "3px",
                background: "rgba(163,173,186,0.12)",
                overflow: "hidden",
                marginBottom: "1.5rem",
              }}
            >
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${(phase / BOOT_SEQUENCE.length) * 100}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                style={{
                  height: "100%",
                  background: "linear-gradient(90deg, #FF6A1A, #1677FF 70%, #36C5F0)",
                  boxShadow: "0 0 12px rgba(22,119,255,0.7)",
                }}
              />
            </div>

            {/* Access granted */}
            <AnimatePresence>
              {accessGranted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="loader-text text-center"
                  style={{ color: "#36F59A", letterSpacing: "0.22em", fontSize: "0.95rem", fontWeight: 700 }}
                >
                  ◆ ACCESS GRANTED ◆
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
