"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Minus, Plus, X, Maximize2, FileText } from "lucide-react";
import { openPdf } from "./pdfEngine";
import { forceDownloadUrl } from "@/lib/incidentDocs";

export interface ViewerDoc {
  url: string;
  title: string;
}

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5];

/** One PDF page, rendered when it approaches the viewport and re-rendered on zoom. */
function PdfPage({ pdf, n, width, onVisible }: { pdf: PDFDocumentProxy; n: number; width: number; onVisible: (n: number) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.414);
  const [near, setNear] = useState(n <= 2);
  const [done, setDone] = useState(false);

  // page aspect ratio first (cheap), so the layout does not jump while scrolling
  useEffect(() => {
    let alive = true;
    pdf.getPage(n).then((p) => {
      if (!alive) return;
      const v = p.getViewport({ scale: 1 });
      setRatio(v.height / v.width);
    });
    return () => {
      alive = false;
    };
  }, [pdf, n]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "600px 0px" }
    );
    const vis = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) onVisible(n);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    vis.observe(el);
    return () => {
      io.disconnect();
      vis.disconnect();
    };
  }, [n, onVisible]);

  useEffect(() => {
    if (!near || !canvas.current) return;
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<unknown> } | null = null;
    setDone(false);
    pdf.getPage(n).then((page) => {
      if (cancelled || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      task = page.render({ canvasContext: ctx, viewport });
      task.promise.then(() => !cancelled && setDone(true)).catch(() => {});
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdf, n, width, near]);

  return (
    <div
      ref={wrap}
      className="relative mx-auto shadow-2xl"
      style={{ width, height: width * ratio, background: "#fff", borderRadius: 4 }}
      data-page={n}
    >
      <canvas ref={canvas} className="block w-full h-full" style={{ borderRadius: 4 }} />
      {!done && <div className="pdf-skeleton absolute inset-0" style={{ borderRadius: 4 }} />}
    </div>
  );
}

/**
 * Full-screen PDF viewer: lazy page rendering, zoom, page indicator, previous / next
 * document, download and open-in-tab. Works the same on desktop and mobile (no reliance
 * on the browser's built-in PDF plug-in, which mobile browsers do not have).
 */
export function PdfViewer({ docs, index, onClose }: { docs: ViewerDoc[]; index: number; onClose: () => void }) {
  const [current, setCurrent] = useState(index);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [fitWidth, setFitWidth] = useState(800);
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const doc = docs[current];

  /* fit-to-width base size, recomputed on resize */
  useEffect(() => {
    const measure = () => {
      const w = scroller.current?.clientWidth ?? window.innerWidth;
      setFitWidth(Math.min(Math.max(w - 32, 240), 900));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* load the current document */
  useEffect(() => {
    let alive = true;
    setPdf(null);
    setError(false);
    setPage(1);
    scroller.current?.scrollTo({ top: 0 });
    openPdf(doc.url)
      .then((p) => alive && setPdf(p))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [doc.url]);

  /* lock page scroll + keyboard shortcuts */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && docs.length > 1) setCurrent((c) => (c + 1) % docs.length);
      else if (e.key === "ArrowLeft" && docs.length > 1) setCurrent((c) => (c - 1 + docs.length) % docs.length);
      else if (e.key === "+" || e.key === "=") setZoom((z) => ZOOMS[Math.min(ZOOMS.indexOf(z) + 1, ZOOMS.length - 1)]);
      else if (e.key === "-") setZoom((z) => ZOOMS[Math.max(ZOOMS.indexOf(z) - 1, 0)]);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [docs.length, onClose]);

  const onVisible = useCallback((n: number) => setPage(n), []);
  const zoomIdx = ZOOMS.indexOf(zoom);
  const width = Math.round(fitWidth * zoom);

  const btn = "w-9 h-9 flex items-center justify-center rounded-lg transition-colors duration-200 disabled:opacity-30";
  const btnStyle = { background: "rgba(255,255,255,0.05)", color: "#A3ADBA", border: "1px solid rgba(163,173,186,0.12)" };

  const ui = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[80] flex flex-col"
      style={{ background: "rgba(5,6,8,0.96)" }}
      role="dialog"
      aria-modal="true"
      aria-label={`Document : ${doc.title}`}
    >
      {/* Toolbar */}
      <div
        className="flex items-center gap-2 sm:gap-3 px-3 sm:px-5 h-16 flex-shrink-0"
        style={{ borderBottom: "1px solid rgba(90,169,255,0.15)", background: "rgba(11,13,17,0.98)" }}
      >
        <div className="w-9 h-9 rounded-lg hidden sm:flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(255,106,26,0.12)", border: "1px solid rgba(255,106,26,0.3)" }}>
          <FileText size={16} style={{ color: "#FF8A3D" }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate" style={{ color: "#F4F6F8" }}>{doc.title}</div>
          <div className="label-tag" style={{ color: "#6F7A89", fontSize: "0.6rem" }}>
            {pdf ? `PAGE ${page} / ${pdf.numPages}` : error ? "ERREUR DE CHARGEMENT" : "CHARGEMENT…"}
            {docs.length > 1 && ` · DOC ${current + 1} / ${docs.length}`}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <button className={btn} style={btnStyle} onClick={() => setZoom(ZOOMS[Math.max(zoomIdx - 1, 0)])} disabled={zoomIdx <= 0} aria-label="Zoom arrière">
            <Minus size={15} />
          </button>
          <button className="h-9 px-2 rounded-lg text-xs font-semibold" style={{ ...btnStyle, minWidth: 56 }} onClick={() => setZoom(1)} aria-label="Ajuster à la largeur">
            {Math.round(zoom * 100)}%
          </button>
          <button className={btn} style={btnStyle} onClick={() => setZoom(ZOOMS[Math.min(zoomIdx + 1, ZOOMS.length - 1)])} disabled={zoomIdx >= ZOOMS.length - 1} aria-label="Zoom avant">
            <Plus size={15} />
          </button>
          <button className={btn} style={btnStyle} onClick={() => setZoom(1)} aria-label="Ajuster à la largeur">
            <Maximize2 size={14} />
          </button>
        </div>

        <a className={btn} style={btnStyle} href={doc.url} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans un nouvel onglet">
          <ExternalLink size={15} />
        </a>
        <a className={btn} style={{ ...btnStyle, color: "#36C5F0", borderColor: "rgba(54,197,240,0.3)" }} href={forceDownloadUrl(doc.url)} download aria-label="Télécharger">
          <Download size={15} />
        </a>
        <button ref={closeBtn} className={btn} style={btnStyle} onClick={onClose} aria-label="Fermer">
          <X size={16} />
        </button>
      </div>

      {/* Pages */}
      <div ref={scroller} className="relative flex-1 overflow-auto" style={{ overscrollBehavior: "contain" }}>
        {error ? (
          <div className="h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
            <FileText size={40} style={{ color: "#525C69" }} />
            <p className="text-sm" style={{ color: "#8B96A5" }}>Impossible d&apos;afficher ce document ici.</p>
            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <ExternalLink size={14} /> Ouvrir le PDF
            </a>
          </div>
        ) : !pdf ? (
          <div className="py-6 px-4">
            <div className="pdf-skeleton mx-auto" style={{ width: fitWidth, height: fitWidth * 1.3, borderRadius: 4 }} />
          </div>
        ) : (
          <div className="py-6 px-4 flex flex-col gap-5" style={{ width: "max-content", minWidth: "100%" }}>
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <PdfPage key={`${doc.url}-${i + 1}`} pdf={pdf} n={i + 1} width={width} onVisible={onVisible} />
            ))}
          </div>
        )}

        {/* previous / next document */}
        {docs.length > 1 && (
          <>
            <button
              className="fixed left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center z-10"
              style={{ background: "rgba(11,13,17,0.9)", border: "1px solid rgba(90,169,255,0.3)", color: "#5AA9FF" }}
              onClick={() => setCurrent((c) => (c - 1 + docs.length) % docs.length)}
              aria-label="Document précédent"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className="fixed right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center z-10"
              style={{ background: "rgba(11,13,17,0.9)", border: "1px solid rgba(90,169,255,0.3)", color: "#5AA9FF" }}
              onClick={() => setCurrent((c) => (c + 1) % docs.length)}
              aria-label="Document suivant"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* mobile zoom bar */}
      <div className="md:hidden flex items-center justify-center gap-2 py-2.5 flex-shrink-0"
        style={{ borderTop: "1px solid rgba(90,169,255,0.12)", background: "rgba(11,13,17,0.98)" }}>
        <button className={btn} style={btnStyle} onClick={() => setZoom(ZOOMS[Math.max(zoomIdx - 1, 0)])} disabled={zoomIdx <= 0} aria-label="Zoom arrière">
          <Minus size={15} />
        </button>
        <button className="h-9 px-3 rounded-lg text-xs font-semibold" style={btnStyle} onClick={() => setZoom(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <button className={btn} style={btnStyle} onClick={() => setZoom(ZOOMS[Math.min(zoomIdx + 1, ZOOMS.length - 1)])} disabled={zoomIdx >= ZOOMS.length - 1} aria-label="Zoom avant">
          <Plus size={15} />
        </button>
      </div>
    </motion.div>
  );

  return createPortal(ui, document.body);
}
