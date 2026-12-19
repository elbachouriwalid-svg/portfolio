"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useMaterials } from "./materials";
import { STILL_TIME, useBackdropMotion } from "./motion";

/* ════════════════════════════════════════════════════════════════
   Shared building blocks for the extended industrial library
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/** Draw once (or periodically) into a canvas and use it as a texture. */
export function makeCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, ctx, canvas };
}

/** 35 mm top-hat DIN rail (along local X). */
export function DinRail({ length, y = 0, z = -0.26 }: { length: number; y?: number; z?: number }) {
  const m = useMaterials();
  return (
    <group position={[0, y, z]}>
      <mesh material={m.aluminium}>
        <boxGeometry args={[length, 0.18, 0.015]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.aluminium} position={[0, s * 0.085, 0.015]}>
          <boxGeometry args={[length, 0.012, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Industrial cable with travelling data pulses (bloom-friendly).
 * The pulses follow the cable's arc length; the whole cable sways very slightly
 * as if hanging free — no unrealistic deformation.
 */
export function DataCable({
  points,
  material,
  pulseMaterial,
  radius = 0.035,
  pulses = 3,
  speed = 0.18,
  sway = 0.02,
}: {
  points: V3[];
  material: THREE.Material;
  pulseMaterial?: THREE.Material;
  radius?: number;
  pulses?: number;
  speed?: number;
  sway?: number;
}) {
  const { still, lite } = useBackdropMotion();
  const group = useRef<THREE.Group>(null);
  const dots = useRef<THREE.InstancedMesh>(null);
  const showPulses = !!pulseMaterial && !lite;
  const dotGeo = useMemo(() => new THREE.SphereGeometry(radius * 1.25, 10, 8), [radius]);
  useEffect(() => () => dotGeo.dispose(), [dotGeo]);
  const mtx = useMemo(() => new THREE.Matrix4(), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), [points]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, lite ? 24 : 64, radius, lite ? 6 : 10, false), [curve, radius, lite]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const seed = useMemo(() => points.length * 0.77 + points[0][0], [points]);
  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((state) => {
    const t = still ? STILL_TIME : state.clock.elapsedTime;
    if (group.current && !still && sway) group.current.rotation.x = Math.sin(t * 0.6 + seed) * sway;
    const d = dots.current;
    if (!d) return;
    // all pulses of a cable = one instanced draw call
    for (let i = 0; i < pulses; i++) {
      curve.getPointAt(((t * speed + i / pulses) % 1 + 1) % 1, tmp);
      d.setMatrixAt(i, mtx.makeTranslation(tmp.x, tmp.y, tmp.z));
    }
    d.instanceMatrix.needsUpdate = true;
  });

  return (
    // a cable that does not sway is static → its tube can be merged with the rest of the model
    <group ref={group} userData={sway ? DYN : undefined}>
      <mesh geometry={geo} material={material} />
      {showPulses && pulseMaterial && (
        <instancedMesh ref={dots} args={[dotGeo, pulseMaterial, pulses]} frustumCulled={false} userData={DYN} />
      )}
    </group>
  );
}

/** One material shared by every LED bank (colour comes from instance colours). */
export const LED_MATERIAL = new THREE.MeshBasicMaterial({ toneMapped: false });

/**
 * Bank of status LEDs rendered as ONE instanced draw call.
 * `pattern(t, i)` returns the colour index to show (0 = off).
 */
export function LedBank({
  positions,
  size = [0.022, 0.018, 0.006],
  colors = ["#20262C", "#36F59A"],
  pattern,
  interval = 0.3,
}: {
  positions: V3[];
  size?: V3;
  colors?: string[];
  pattern: (t: number, i: number) => number;
  interval?: number;
}) {
  const { still } = useBackdropMotion();
  const ref = useRef<THREE.InstancedMesh>(null);
  const palette = useMemo(() => colors.map((c) => new THREE.Color(c)), [colors]);
  const acc = useRef(0);
  const geo = useMemo(() => new THREE.BoxGeometry(...size), [size]);
  const mat = LED_MATERIAL;

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const mtx = new THREE.Matrix4();
    positions.forEach((p, i) => {
      mtx.makeTranslation(p[0], p[1], p[2]);
      mesh.setMatrixAt(i, mtx);
      mesh.setColorAt(i, palette[pattern(STILL_TIME, i)] ?? palette[0]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [positions, palette, pattern]);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((state, dt) => {
    if (still || !ref.current) return;
    acc.current += dt;
    if (acc.current < interval) return;
    acc.current = 0;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < positions.length; i++) ref.current.setColorAt(i, palette[pattern(t, i)] ?? palette[0]);
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, positions.length]} frustumCulled={false} />;
}

/* ════════════════════════════════════════════════════════════════
   STATIC MERGING — the main draw-call optimisation.
   Every procedural model is authored as many small meshes (readable
   JSX). Once mounted, <Static> merges all its non-animated meshes into
   ONE mesh per material, so a model costs a handful of draw calls
   instead of dozens. Animated nodes are tagged `userData={DYN}` and
   kept as they are (with their whole subtree), as are instanced
   meshes (LEDs, terminals, chain links…).
════════════════════════════════════════════════════════════════ */

/** Tag for animated nodes: excluded (with their subtree) from static merging. */
export const DYN = Object.freeze({ noMerge: true });

const KEEP_ATTRS = ["position", "normal", "uv"];

export function Static({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const buckets = new Map<THREE.Material, { geo: THREE.BufferGeometry; src: THREE.Mesh }[]>();

    /* transform relative to the Static root (independent of the root's own, possibly zero, scale) */
    const relative = (o: THREE.Object3D) => {
      const m = new THREE.Matrix4();
      let n: THREE.Object3D | null = o;
      while (n && n !== root) {
        n.updateMatrix();
        m.premultiply(n.matrix);
        n = n.parent;
      }
      return m;
    };

    const walk = (o: THREE.Object3D) => {
      if (o.userData.noMerge || !o.visible) return;
      const mesh = o as THREE.Mesh;
      if (
        mesh.isMesh &&
        !(o as THREE.InstancedMesh).isInstancedMesh &&
        !Array.isArray(mesh.material) &&
        o.children.length === 0 &&
        mesh.geometry?.attributes.position
      ) {
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        Object.keys(g.attributes).forEach((name) => {
          if (!KEEP_ATTRS.includes(name)) g.deleteAttribute(name);
        });
        g.morphAttributes = {};
        g.clearGroups();
        if (!g.attributes.normal) g.computeVertexNormals();
        g.applyMatrix4(relative(o));
        const list = buckets.get(mesh.material) ?? [];
        list.push({ geo: g, src: mesh });
        buckets.set(mesh.material, list);
        return;
      }
      o.children.forEach(walk);
    };
    root.children.forEach(walk);

    const merged: THREE.Mesh[] = [];
    const hidden: THREE.Mesh[] = [];
    buckets.forEach((entries, material) => {
      if (entries.length < 2) {
        entries.forEach((e) => e.geo.dispose());
        return;
      }
      const geos = entries.map((e) => e.geo);
      if (geos.some((g) => !g.attributes.uv)) geos.forEach((g) => g.attributes.uv && g.deleteAttribute("uv"));
      const geo = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!geo) return;
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      mesh.matrixAutoUpdate = false;
      mesh.userData.merged = true;
      root.add(mesh);
      merged.push(mesh);
      entries.forEach((e) => {
        e.src.visible = false;
        e.src.matrixAutoUpdate = false;
        hidden.push(e.src);
      });
    });

    return () => {
      merged.forEach((m) => {
        root.remove(m);
        m.geometry.dispose();
      });
      hidden.forEach((m) => {
        m.visible = true;
        m.matrixAutoUpdate = true;
      });
    };
  }, []);

  return <group ref={ref}>{children}</group>;
}

/* ── Terse primitives (keep model files readable) ── */
type MeshBits = { material: THREE.Material; position?: V3; rotation?: V3 };

export function Box({ size, ...rest }: MeshBits & { size: V3 }) {
  return (
    <mesh {...rest}>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** Cylinder; `axis` = the world axis it is aligned to (default Y). */
export function Cyl({
  r,
  r2,
  h,
  seg = 24,
  axis = "y",
  rotation,
  ...rest
}: MeshBits & { r: number; r2?: number; h: number; seg?: number; axis?: "x" | "y" | "z" }) {
  const rot: V3 = rotation ?? (axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0]);
  return (
    <mesh rotation={rot} {...rest}>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
    </mesh>
  );
}

/**
 * Many identical static parts (terminals, fins, screws…) in a single draw call.
 * Each transform: [x, y, z, rx?, ry?, rz?, sx?, sy?, sz?].
 */
export function StaticInstances({
  geometry,
  material,
  transforms,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  transforms: number[][];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    transforms.forEach((t, i) => {
      o.position.set(t[0], t[1], t[2]);
      o.rotation.set(t[3] ?? 0, t[4] ?? 0, t[5] ?? 0);
      o.scale.set(t[6] ?? 1, t[7] ?? t[6] ?? 1, t[8] ?? t[6] ?? 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [transforms]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <instancedMesh ref={ref} args={[geometry, material, transforms.length]} />;
}

/** Shared clock that respects reduced-motion. */
export function useClock() {
  const { still } = useBackdropMotion();
  return (state: { clock: THREE.Clock }) => (still ? STILL_TIME : state.clock.elapsedTime);
}

/** Deterministic pseudo-random in [0,1) — stable layouts without Math.random(). */
export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Random-but-stable flicker pattern for I/O channel LEDs. */
export const ioFlicker = (t: number, i: number) => (hash(i * 13.37 + Math.floor(t * 1.6 + hash(i) * 7)) > 0.42 ? 1 : 0);
