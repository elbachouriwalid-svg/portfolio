"use client";
import { useRef } from "react";
import CountUp from "react-countup";
import { motion, useInView } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  label: string;
  suffix?: string;
  prefix?: string;
  delay?: number;
}

/** Stat tile styled like an instrument readout (gauge line fills on reveal). */
export function AnimatedCounter({ value, label, suffix = "", prefix = "", delay = 0 }: AnimatedCounterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
      className="relative text-left p-6 card-hover overflow-hidden"
      style={{
        borderRadius: 10,
        background: "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0) 40%), rgba(13,16,21,0.78)",
        border: "1px solid rgba(163,173,186,0.13)",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="label-tag" style={{ color: "#525C69", fontSize: "0.6rem" }}>
          CH-{String(Math.round(delay * 10) + 1).padStart(2, "0")}
        </span>
        <span className="led" style={{ width: 6, height: 6 }} />
      </div>
      <div
        className="text-5xl md:text-6xl font-bold mb-2 leading-none"
        style={{
          fontFamily: "var(--font-display)",
          background: "linear-gradient(135deg, #FF6A1A, #FF8A3D)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        {prefix}
        {inView ? <CountUp end={value} duration={2} delay={delay} /> : "0"}
        {suffix}
      </div>
      <div className="text-sm mb-4" style={{ color: "#A3ADBA", fontWeight: 500 }}>
        {label}
      </div>
      {/* gauge */}
      <div className="relative h-[3px] w-full" style={{ background: "rgba(163,173,186,0.1)" }}>
        <motion.div
          className="absolute inset-y-0 left-0"
          initial={{ width: 0 }}
          animate={inView ? { width: "100%" } : {}}
          transition={{ delay: delay + 0.2, duration: 2, ease: [0.23, 1, 0.32, 1] }}
          style={{ background: "linear-gradient(90deg, #FF6A1A, #1677FF)", boxShadow: "0 0 10px rgba(22,119,255,0.4)" }}
        />
      </div>
    </motion.div>
  );
}
