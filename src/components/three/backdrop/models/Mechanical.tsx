"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { Box, Cyl, StaticInstances, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   MECHANICAL ENGINEERING — roller bearing, shaft line with coupling
════════════════════════════════════════════════════════════════ */

/** Lathe profile → ring geometry (points: [radius, axial]). */
function ring(points: [number, number][]) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 72);
  g.rotateX(Math.PI / 2); // axis → Z
  return g;
}

/* Cylindrical roller bearing (NU type): inner ring rotates, outer fixed. */
const RI = 0.62; // inner raceway radius
const RO = 0.94; // outer raceway radius
const RR = (RO - RI) / 2; // roller radius
const DM = RI + RR; // pitch radius
const N = 12;

/**
 * Cylindrical roller bearing — kinematics of pure rolling:
 *   cage  ωc = ωi · RI / (RI + RO)
 *   roller spin (cage frame) ωr = −(ωi − ωc) · RI / RR
 */
export function RollerBearing({ speed = 0.55 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const inner = useRef<THREE.Mesh>(null);
  const cage = useRef<THREE.Group>(null);
  const rollers = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(
    () => ({
      outer: ring([
        [RO, -0.3],
        [1.22, -0.3],
        [1.24, -0.28],
        [1.24, 0.28],
        [1.22, 0.3],
        [RO, 0.3],
        // ribs (NU: ribs on the outer ring)
        [RO, 0.26],
        [RO - 0.06, 0.26],
        [RO - 0.06, 0.22],
        [RO, 0.22],
        [RO, -0.22],
        [RO - 0.06, -0.22],
        [RO - 0.06, -0.26],
        [RO, -0.26],
        [RO, -0.3],
      ]),
      inner: ring([
        [0.36, 0.3],
        [RI, 0.3],
        [RI, -0.3],
        [0.36, -0.3],
        [0.34, -0.28],
        [0.34, 0.28],
        [0.36, 0.3],
      ]),
      roller: new THREE.CylinderGeometry(RR * 0.9, RR * 0.9, 0.4, 20).rotateX(Math.PI / 2),
    }),
    []
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const t = clock(state);
    const wi = speed;
    const wc = (wi * RI) / (RI + RO);
    const ac = wc * t;
    const ar = -(wi - wc) * (RI / RR) * t;
    if (inner.current) inner.current.rotation.z = wi * t;
    if (cage.current) cage.current.rotation.z = ac;
    const mesh = rollers.current;
    if (!mesh) return;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      o.position.set(Math.cos(a) * DM, Math.sin(a) * DM, 0);
      o.rotation.set(0, 0, ar);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={geo.outer} material={m.steelLathe} />
      <mesh userData={DYN} ref={inner} geometry={geo.inner} material={m.steelLathe} />
      <group userData={DYN} ref={cage}>
        {[-0.22, 0.22].map((z) => (
          <mesh key={z} material={m.brass} position={[0, 0, z]}>
            <torusGeometry args={[DM, 0.035, 8, 72]} />
          </mesh>
        ))}
        <instancedMesh userData={DYN} ref={rollers} args={[geo.roller, m.chrome, N]} frustumCulled={false} />
      </group>
    </group>
  );
}

/**
 * Shaft line: two pillow-block bearing units on a base, keyed shaft,
 * elastic jaw coupling (two claw hubs + red polyurethane spider) to the
 * driven stub shaft, and a V-belt pulley. Everything on one axis turns
 * at the same speed (the coupling transmits, it does not reduce).
 */
export function ShaftLine({ speed = 0.8 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const spin = useRef<THREE.Group>(null);

  const claws = useMemo(() => {
    const g = new THREE.BoxGeometry(0.16, 0.14, 0.14);
    const a: number[][] = [];
    const b: number[][] = [];
    for (let i = 0; i < 3; i++) {
      const th = (i / 3) * Math.PI * 2;
      a.push([0.09, Math.cos(th) * 0.18, Math.sin(th) * 0.18, th, 0, 0]);
      const th2 = th + Math.PI / 3;
      b.push([-0.09, Math.cos(th2) * 0.18, Math.sin(th2) * 0.18, th2, 0, 0]);
    }
    return { g, g2: g.clone(), a, b };
  }, []);

  useFrame((state) => {
    if (spin.current) spin.current.rotation.x = clock(state) * speed;
  });

  return (
    <group>
      {/* base frame */}
      <Box material={m.graphite} size={[4.2, 0.12, 0.8]} position={[0, -0.72, 0]} />
      {/* pillow blocks */}
      {[-1.2, 0.2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box material={m.gearboxPaint} size={[0.36, 0.14, 0.9]} position={[0, -0.6, 0]} />
          <Cyl material={m.gearboxPaint} r={0.36} h={0.36} axis="x" seg={28} />
          <Box material={m.gearboxPaint} size={[0.3, 0.3, 0.5]} position={[0, -0.32, 0]} />
          <Cyl material={m.brass} r={0.03} h={0.1} position={[0, 0.4, 0]} seg={8} />
          {[-0.35, 0.35].map((z) => (
            <Cyl key={z} material={m.blackOxide} r={0.05} h={0.06} position={[0, -0.5, z]} seg={6} />
          ))}
        </group>
      ))}
      {/* rotating assembly */}
      <group userData={DYN} ref={spin}>
        <Cyl material={m.steel} r={0.12} h={3.2} axis="x" position={[-0.3, 0, 0]} seg={24} />
        {/* keyway */}
        <Box material={m.blackOxide} size={[0.5, 0.03, 0.06]} position={[-1.65, 0.115, 0]} />
        {/* V-belt pulley */}
        <group position={[-1.75, 0, 0]}>
          <Cyl material={m.blackOxide} r={0.42} h={0.28} axis="x" seg={40} />
          {[-0.06, 0.06].map((x) => (
            <mesh key={x} material={m.rubber} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.38, 0.035, 8, 40]} />
            </mesh>
          ))}
        </group>
        {/* jaw coupling */}
        <group position={[1.05, 0, 0]}>
          <Cyl material={m.aluminium} r={0.27} h={0.26} axis="x" position={[-0.25, 0, 0]} seg={28} />
          <Cyl material={m.aluminium} r={0.27} h={0.26} axis="x" position={[0.25, 0, 0]} seg={28} />
          <group position={[-0.12, 0, 0]}>
            <StaticInstances geometry={claws.g} material={m.aluminium} transforms={claws.a} />
          </group>
          <group position={[0.12, 0, 0]}>
            <StaticInstances geometry={claws.g2} material={m.aluminium} transforms={claws.b} />
          </group>
          <Cyl material={m.spiderRed} r={0.25} h={0.06} axis="x" seg={6} />
        </group>
        <Cyl material={m.steel} r={0.12} h={0.9} axis="x" position={[1.75, 0, 0]} seg={24} />
      </group>
    </group>
  );
}
