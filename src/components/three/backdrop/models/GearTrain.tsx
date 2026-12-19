"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { DYN } from "../parts";
import { STILL_TIME, useBackdropMotion } from "../motion";

/**
 * Meshing spur-gear pair (+ idler) generated from module / tooth count.
 * Pitch radius r = m·z/2, addendum = m, dedendum = 1.25·m.
 * Speeds respect the gear ratio so the teeth actually mesh.
 */
export function spurGear(z: number, mod: number, width: number, bore: number, lightening = 0) {
  const rp = (mod * z) / 2;
  const rTip = rp + mod;
  const rRoot = rp - 1.25 * mod;
  const step = (Math.PI * 2) / z;
  const shape = new THREE.Shape();
  for (let i = 0; i < z; i++) {
    const a = i * step;
    const p = (r: number, ang: number) => [Math.cos(ang) * r, Math.sin(ang) * r] as const;
    const pts = [
      p(rRoot, a),
      p(rp, a + step * 0.12),
      p(rTip, a + step * 0.2),
      p(rTip, a + step * 0.38),
      p(rp, a + step * 0.46),
      p(rRoot, a + step * 0.58),
    ];
    pts.forEach(([x, y], k) => (i === 0 && k === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, bore, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  if (lightening > 0) {
    const rr = (rRoot + bore) / 2;
    const hr = (rRoot - bore) * 0.28;
    for (let i = 0; i < lightening; i++) {
      const a = (i / lightening) * Math.PI * 2;
      const h = new THREE.Path();
      h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, hr, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 12,
  });
  geo.translate(0, 0, -width / 2);
  geo.computeVertexNormals();
  return geo;
}

const MOD = 0.1;
const ZA = 28;
const ZB = 14;
const ZC = 18;

export function GearTrain({ speed = 0.35 }: { speed?: number }) {
  const m = useMaterials();
  const { still } = useBackdropMotion();
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const c = useRef<THREE.Mesh>(null);

  const geoA = useMemo(() => spurGear(ZA, MOD, 0.28, 0.22, 5), []);
  const geoB = useMemo(() => spurGear(ZB, MOD, 0.34, 0.12), []);
  const geoC = useMemo(() => spurGear(ZC, MOD, 0.24, 0.14, 4), []);

  const dAB = (MOD * (ZA + ZB)) / 2;
  const dAC = (MOD * (ZA + ZC)) / 2;
  const angC = -2.2;
  const posC: [number, number, number] = [Math.cos(angC) * dAC, Math.sin(angC) * dAC, -0.02];

  useFrame((state) => {
    const t = (still ? STILL_TIME : state.clock.elapsedTime) * speed;
    if (a.current) a.current.rotation.z = t;
    if (b.current) b.current.rotation.z = -t * (ZA / ZB) + Math.PI / ZB;
    if (c.current) c.current.rotation.z = -t * (ZA / ZC) + Math.PI / ZC + angC * (1 + ZA / ZC);
  });

  return (
    <group>
      <mesh userData={DYN} ref={a} geometry={geoA} material={m.steelLathe} />
      <mesh material={m.blackOxide} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.9, 32]} />
      </mesh>
      <group position={[dAB, 0, 0.03]}>
        <mesh userData={DYN} ref={b} geometry={geoB} material={m.steelLathe} />
        <mesh material={m.blackOxide} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.8, 24]} />
        </mesh>
      </group>
      <group position={posC}>
        <mesh userData={DYN} ref={c} geometry={geoC} material={m.steelLathe} />
        <mesh material={m.blackOxide} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.7, 24]} />
        </mesh>
      </group>
    </group>
  );
}
