"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { DYN } from "../parts";
import { STILL_TIME, useBackdropMotion } from "../motion";

/**
 * Single-row deep-groove ball bearing (procedural, generic).
 * Rings are lathed from real cross-section profiles with raceway grooves;
 * the ball set + cage orbit at the theoretical cage speed (~0.4 Ã— shaft speed).
 * Axis = local Y.
 */
const OUTER_R = 1.0;
const OUTER_BORE = 0.78;
const INNER_R = 0.55;
const BORE = 0.32;
const HALF_W = 0.2;
const PITCH = 0.665;
const BALL_R = 0.15;
const GROOVE_R = 0.155;
const BALLS = 9;
const CHAMFER = 0.025;

function outerProfile() {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(OUTER_BORE + CHAMFER, -HALF_W));
  pts.push(new THREE.Vector2(OUTER_R - CHAMFER, -HALF_W));
  pts.push(new THREE.Vector2(OUTER_R, -HALF_W + CHAMFER));
  pts.push(new THREE.Vector2(OUTER_R, HALF_W - CHAMFER));
  pts.push(new THREE.Vector2(OUTER_R - CHAMFER, HALF_W));
  pts.push(new THREE.Vector2(OUTER_BORE + CHAMFER, HALF_W));
  pts.push(new THREE.Vector2(OUTER_BORE, HALF_W - CHAMFER));
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const y = HALF_W - CHAMFER - (i / steps) * 2 * (HALF_W - CHAMFER);
    const g = Math.abs(y) < GROOVE_R ? PITCH + Math.sqrt(GROOVE_R * GROOVE_R - y * y) : 0;
    pts.push(new THREE.Vector2(Math.max(OUTER_BORE, g), y));
  }
  pts.push(new THREE.Vector2(OUTER_BORE + CHAMFER, -HALF_W));
  return pts;
}

function innerProfile() {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(BORE + CHAMFER, -HALF_W));
  pts.push(new THREE.Vector2(BORE, -HALF_W + CHAMFER));
  pts.push(new THREE.Vector2(BORE, HALF_W - CHAMFER));
  pts.push(new THREE.Vector2(BORE + CHAMFER, HALF_W));
  pts.push(new THREE.Vector2(INNER_R - CHAMFER, HALF_W));
  pts.push(new THREE.Vector2(INNER_R, HALF_W - CHAMFER));
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const y = HALF_W - CHAMFER - (i / steps) * 2 * (HALF_W - CHAMFER);
    const g = Math.abs(y) < GROOVE_R ? PITCH - Math.sqrt(GROOVE_R * GROOVE_R - y * y) : 99;
    pts.push(new THREE.Vector2(Math.min(INNER_R, g), y));
  }
  pts.push(new THREE.Vector2(INNER_R - CHAMFER, -HALF_W));
  pts.push(new THREE.Vector2(BORE + CHAMFER, -HALF_W));
  return pts;
}

export function BallBearing({ speed = 0.6, withShaft = false }: { speed?: number; withShaft?: boolean }) {
  const m = useMaterials();
  const { still, lite } = useBackdropMotion();
  const inner = useRef<THREE.Group>(null);
  const cage = useRef<THREE.Group>(null);

  const seg = lite ? 48 : 96;
  const outerGeo = useMemo(() => new THREE.LatheGeometry(outerProfile(), seg), [seg]);
  const innerGeo = useMemo(() => new THREE.LatheGeometry(innerProfile(), seg), [seg]);
  const balls = useMemo(
    () => Array.from({ length: BALLS }, (_, i) => {
      const a = (i / BALLS) * Math.PI * 2;
      return [Math.cos(a) * PITCH, 0, Math.sin(a) * PITCH] as [number, number, number];
    }),
    []
  );

  useFrame((state, delta) => {
    if (still) {
      if (inner.current) inner.current.rotation.y = STILL_TIME;
      return;
    }
    const d = Math.min(delta, 0.05) * speed;
    if (inner.current) inner.current.rotation.y += d;
    if (cage.current) cage.current.rotation.y += d * 0.4;
    void state;
  });

  return (
    <group>
      <mesh geometry={outerGeo} material={m.steelLathe} />
      <group userData={DYN} ref={inner}>
        <mesh geometry={innerGeo} material={m.steelLathe} />
        {withShaft && (
          <>
            <mesh material={m.blackOxide}>
              <cylinderGeometry args={[BORE, BORE, 2.4, 48]} />
            </mesh>
            {/* keyway */}
            <mesh material={m.steel} position={[BORE - 0.02, 0.8, 0]}>
              <boxGeometry args={[0.06, 0.6, 0.12]} />
            </mesh>
          </>
        )}
      </group>
      <group userData={DYN} ref={cage}>
        {balls.map((p, i) => (
          <mesh key={i} material={m.chrome} position={p}>
            <sphereGeometry args={[BALL_R, lite ? 16 : 28, lite ? 12 : 20]} />
          </mesh>
        ))}
        {/* pressed-steel cage halves */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={m.brass} position={[0, s * 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[PITCH, 0.022, 8, seg]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
