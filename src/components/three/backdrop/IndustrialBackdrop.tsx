"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { sceneForPath, inspectScene, type ModelId, type RouteScene } from "./compositions";
import { inputState } from "./inputState";
import { BlueprintFallback } from "./BlueprintFallback";

/* Three.js + models are code-split and only downloaded on the client, after first paint. */
const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => null });

type Mode = "pending" | "webgl" | "fallback";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Site-wide industrial 3D backdrop.
 * Fixed behind all public pages, purely decorative (aria-hidden, no pointer
 * events). Handles WebGL detection, mobile "lite" mode, reduced motion, and
 * exposes scroll / pointer to the render loop without React re-renders.
 */
export function IndustrialBackdrop() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const [mode, setMode] = useState<Mode>("pending");
  const [mobile, setMobile] = useState(false);
  const [still, setStill] = useState(false);
  const [visible, setVisible] = useState(false);
  /* the 3D bundle is created only once the browser is idle (after hydration / first paint) */
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setIdle(true), 400);
    return () => window.clearTimeout(id);
  }, []);
  /* remount counter for WebGL context recovery */
  const [generation, setGeneration] = useState(0);
  const losses = useRef<number[]>([]);
  /* dev-only: ?backdrop=<modelId> shows one model, centred, for inspection */
  const [inspect, setInspect] = useState<ModelId | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    setInspect((new URLSearchParams(window.location.search).get("backdrop") as ModelId | null) ?? null);
  }, [pathname]);

  const handleContextLost = () => {
    const now = Date.now();
    losses.current = [...losses.current.filter((t) => now - t < 60_000), now];
    setTimeout(() => {
      if (losses.current.length >= 3) setMode("fallback"); // unstable GPU → static blueprint
      else setGeneration((g) => g + 1); // remount a fresh renderer
    }, 400);
  };

  useEffect(() => {
    setMode(hasWebGL() ? "webgl" : "fallback");
    const mqMobile = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setMobile(mqMobile.matches);
      setStill(mqMotion.matches);
    };
    sync();
    mqMobile.addEventListener("change", sync);
    mqMotion.addEventListener("change", sync);
    // fade the scene in once the page has painted
    const t = setTimeout(() => setVisible(true), 120);
    return () => {
      mqMobile.removeEventListener("change", sync);
      mqMotion.removeEventListener("change", sync);
      clearTimeout(t);
    };
  }, []);

  /* pointer + scroll → shared mutable state; the scrim's opacity is written directly on its
     own compositor layer (no CSS variable on <html> → no page-wide style recalculation) */
  const scrim = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let lastDim = -1;
    /* page / viewport sizes are cached (read on resize only): the scroll path never forces a layout */
    let pageH = document.documentElement.scrollHeight;
    let viewportH = window.innerHeight;
    const measure = () => {
      pageH = document.documentElement.scrollHeight;
      viewportH = window.innerHeight;
    };
    const ro = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    ro.observe(document.body);
    window.addEventListener("resize", measure, { passive: true });
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const vh = Math.max(viewportH, 1);
        const s = window.scrollY / vh;
        inputState.scroll = s;
        const max = pageH - vh;
        inputState.progress = max > vh * 0.35 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        // backdrop dims while reading, but stays alive so later "chapters" of models remain visible
        const dim = Math.round(Math.min(s * 0.4, 0.42) * 200) / 200;
        if (dim !== lastDim && scrim.current) {
          lastDim = dim;
          scrim.current.style.opacity = String(dim);
        }
      });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      inputState.px = (e.clientX / window.innerWidth) * 2 - 1;
      inputState.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", measure);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  if (isAdmin) return null;

  const scene: RouteScene = inspect ? inspectScene(inspect) : sceneForPath(pathname);

  return (
    <div className="industrial-backdrop" aria-hidden="true">
      <div className="industrial-backdrop__stage" style={{ opacity: visible && idle ? 1 : 0 }}>
        {mode === "webgl" && idle && (
          <Scene key={generation} scene={scene} mobile={mobile} still={still} onContextLost={handleContextLost} />
        )}
        {mode === "fallback" && <BlueprintFallback />}
      </div>
      {/* readability scrims + technical overlays (CSS, see globals.css) */}
      <div className="industrial-backdrop__grid" />
      <div className="industrial-backdrop__veil" />
      <div ref={scrim} className="industrial-backdrop__scrim" />
      <div className="industrial-backdrop__grain" />
    </div>
  );
}
