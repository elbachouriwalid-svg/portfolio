"use client";
import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { openPdf } from "./pdfEngine";

/**
 * First-page preview of a PDF, rendered to a canvas only when the card scrolls into view.
 * Reports the page count once known.
 */
export function PdfThumbnail({ url, onPages }: { url: string; onPages?: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"idle" | "ready" | "error">("idle");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let cancelled = false;
    let task: { cancel: () => void } | null = null;

    const render = async () => {
      try {
        const pdf = await openPdf(url);
        if (cancelled) return;
        onPages?.(pdf.numPages);
        const page = await pdf.getPage(1);
        if (cancelled || !canvas.current) return;
        const width = el.clientWidth || 240;
        const base = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: (width / base.width) * dpr });
        const c = canvas.current;
        c.width = Math.floor(viewport.width);
        c.height = Math.floor(viewport.height);
        const ctx = c.getContext("2d");
        if (!ctx) return;
        const t = page.render({ canvasContext: ctx, viewport });
        task = t;
        await t.promise;
        if (!cancelled) setState("ready");
      } catch (e) {
        if (!cancelled && (e as { name?: string })?.name !== "RenderingCancelledException") setState("error");
      }
    };

    // render only when visible
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          render();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      task?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ aspectRatio: "3 / 4", background: "#0B0E13" }}>
      <canvas
        ref={canvas}
        className="absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-500"
        style={{ opacity: state === "ready" ? 1 : 0, background: "#fff" }}
        aria-hidden
      />
      {state !== "ready" && (
        <div className="absolute inset-0 flex items-center justify-center">
          {state === "error" ? (
            <FileText size={34} style={{ color: "#525C69" }} />
          ) : (
            <div className="pdf-skeleton absolute inset-0" />
          )}
        </div>
      )}
    </div>
  );
}
