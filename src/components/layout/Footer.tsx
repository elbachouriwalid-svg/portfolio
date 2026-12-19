"use client";
import { usePathname } from "next/navigation";
import { Linkedin, Mail, Phone, MapPin } from "lucide-react";

const SOCIAL_STYLE = {
  borderRadius: 6,
  border: "1px solid rgba(163,173,186,0.18)",
  background: "rgba(13,16,21,0.75)",
  color: "#A3ADBA",
} as const;

export function Footer() {
  const pathname = usePathname();
  return (
    <footer
      className="relative"
      style={{
        background: "linear-gradient(0deg, rgba(5,6,8,0.96) 0%, rgba(7,9,12,0.8) 100%)",
      }}
    >
      {/* Hazard band */}
      <div className="h-1.5 hazard-stripe opacity-70" aria-hidden />

      <div className="container-portfolio py-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Brand */}
          <div className="text-center md:text-left">
            <div
              className="font-bold text-2xl mb-1 uppercase tracking-wide"
              style={{ fontFamily: "var(--font-display)", color: "#F4F6F8" }}
            >
              Walid El Bachouri
            </div>
            <div className="label-tag" style={{ color: "#FF8A3D" }}>
              Technicien Électromécanique Industriel
            </div>
          </div>

          {/* Links */}
          <div className="flex items-center gap-3">
            <a
              href="https://linkedin.com/in/walid-el-bachouri"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5 hover:text-white hover:border-[#1677FF]"
              style={SOCIAL_STYLE}
              aria-label="LinkedIn"
            >
              <Linkedin size={16} />
            </a>
            <a
              href="mailto:walid.elbachouri@email.com"
              className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5 hover:text-white hover:border-[#1677FF]"
              style={SOCIAL_STYLE}
              aria-label="Email"
            >
              <Mail size={16} />
            </a>
            <a
              href="tel:+212600000000"
              className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5 hover:text-white hover:border-[#1677FF]"
              style={SOCIAL_STYLE}
              aria-label="Phone"
            >
              <Phone size={16} />
            </a>
          </div>

          {/* Location + copyright */}
          <div className="text-center md:text-right">
            <div className="flex items-center gap-1.5 justify-center md:justify-end mb-2" style={{ color: "#8B96A5" }}>
              <MapPin size={12} />
              <span className="text-xs">Maroc</span>
            </div>
            <div className="text-xs" style={{ color: "#6F7A89" }}>
              © 2025 Walid El Bachouri. All rights reserved.
            </div>
          </div>
        </div>

        {/* Technical footer strip */}
        <div className="mt-10 pt-5 flex flex-wrap items-center justify-between gap-3" style={{ borderTop: "1px solid rgba(163,173,186,0.08)" }}>
          <span className="label-tag flex items-center gap-2" style={{ color: "#525C69", fontSize: "0.6rem" }}>
            <span className="led" style={{ width: 5, height: 5 }} /> SYSTEM NOMINAL
          </span>
          <span className="label-tag" style={{ color: "#3A424D", fontSize: "0.6rem" }}>
            NODE {pathname === "/" ? "/HOME" : pathname.toUpperCase()}
          </span>
        </div>
      </div>
    </footer>
  );
}
