"use client";
import type { PDFDocumentProxy } from "pdfjs-dist";

/**
 * Lazy pdf.js loader (Mozilla PDF engine). Nothing is downloaded until a PDF is
 * actually displayed. The worker is self-hosted in /public/pdfjs (same exact version
 * as the "pdfjs-dist" package — update both together).
 */
type PdfJs = typeof import("pdfjs-dist");
let engine: Promise<PdfJs> | null = null;
const docs = new Map<string, Promise<PDFDocumentProxy>>();

function polyfill() {
  // pdf.js 4 uses Promise.withResolvers (Safari < 17.4, older Chromium lack it)
  const P = Promise as unknown as { withResolvers?: () => unknown };
  if (!P.withResolvers) {
    P.withResolvers = function withResolvers<T>() {
      let resolve!: (v: T) => void;
      let reject!: (e: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };
  }
}

export function loadPdfEngine() {
  if (!engine) {
    polyfill();
    engine = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return pdfjs;
    });
  }
  return engine;
}

/** Opens (once) and caches a PDF. Range requests: a thumbnail only downloads what page 1 needs. */
export function openPdf(url: string) {
  let p = docs.get(url);
  if (!p) {
    p = loadPdfEngine().then(
      (pdfjs) =>
        pdfjs.getDocument({
          url,
          isEvalSupported: false,
          disableAutoFetch: true,
        }).promise
    );
    p.catch(() => docs.delete(url));
    docs.set(url, p);
  }
  return p;
}
