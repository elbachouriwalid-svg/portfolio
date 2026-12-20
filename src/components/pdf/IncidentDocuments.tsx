"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, FileText, Download } from "lucide-react";
import { PdfThumbnail } from "./PdfThumbnail";
import { PdfViewer } from "./PdfViewer";
import { formatBytes, forceDownloadUrl, type IncidentDoc } from "@/lib/incidentDocs";

/**
 * "Documents techniques" block of an intervention: a gallery of first-page previews;
 * a click opens the full-screen viewer on that document.
 */
export function IncidentDocuments({ docs, loading }: { docs: IncidentDoc[]; loading?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const [pages, setPages] = useState<Record<string, number>>({});

  if (!loading && docs.length === 0) return null;

  return (
    <div className="p-5 rounded-xl" style={{ background: "rgba(13,16,21,0.6)", border: "1px solid rgba(90,169,255,0.18)" }}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <FileText size={14} style={{ color: "#5AA9FF" }} />
          <span className="label-tag" style={{ color: "#5AA9FF" }}>DOCUMENTS TECHNIQUES</span>
        </div>
        {!loading && (
          <span className="label-tag" style={{ color: "#6F7A89", fontSize: "0.6rem" }}>
            {docs.length} PDF
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="pdf-skeleton rounded-lg" style={{ aspectRatio: "3 / 4" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {docs.map((d, i) => (
            <motion.div
              key={d.path}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              className="group relative rounded-lg overflow-hidden"
              style={{ border: "1px solid rgba(163,173,186,0.14)", background: "#0B0E13" }}
            >
             <button
              type="button"
              onClick={() => setOpen(i)}
              className="block w-full text-left focus:outline-none focus-visible:ring-2"
              aria-label={`Aperçu : ${d.title}`}
             >
              <div className="relative">
                <PdfThumbnail url={d.url} onPages={(n) => setPages((p) => (p[d.url] === n ? p : { ...p, [d.url]: n }))} />
                {/* hover / focus overlay */}
                <div
                  className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
                  style={{ background: "linear-gradient(to top, rgba(7,9,12,0.85), rgba(7,9,12,0.25))" }}
                >
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                    style={{ background: "rgba(22,119,255,0.9)", color: "#fff" }}>
                    <Eye size={13} /> Aperçu
                  </span>
                </div>
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[0.6rem] font-bold tracking-wider"
                  style={{ background: "#FF6A1A", color: "#fff" }}>
                  PDF
                </span>
              </div>
              <div className="p-2.5 pr-9" style={{ borderTop: "1px solid rgba(163,173,186,0.1)" }}>
                <div className="text-xs font-semibold leading-snug line-clamp-2" style={{ color: "#CBD5E1" }}>{d.title}</div>
                <div className="mt-1 text-[0.65rem]" style={{ color: "#6F7A89" }}>
                  {[pages[d.url] ? `${pages[d.url]} p.` : null, formatBytes(d.size)].filter(Boolean).join(" · ") || "PDF"}
                </div>
              </div>
             </button>
              <a
                href={forceDownloadUrl(d.url)}
                download
                className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded flex items-center justify-center transition-colors"
                style={{ color: "#36C5F0", background: "rgba(54,197,240,0.08)" }}
                aria-label={`Télécharger ${d.title}`}
              >
                <Download size={11} />
              </a>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {open !== null && (
          <PdfViewer docs={docs.map((d) => ({ url: d.url, title: d.title }))} index={open} onClose={() => setOpen(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
