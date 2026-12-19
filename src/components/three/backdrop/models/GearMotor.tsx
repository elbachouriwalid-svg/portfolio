"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { DYN } from "../parts";
import { STILL_TIME, useBackdropMotion } from "../motion";

/**
 * TEFC asynchronous motor (IEC frame, foot mounted) coupled to a
 * helical-bevel gear unit with a keyed output shaft. Generic, procedural.
 * Motor axis = local X.
 */
export function GearMotor({ speed = 0.5 }: { speed?: number }) {
  const m = useMaterials();
  const { still, lite } = useBackdropMotion();
  const out = useRef<THREE.Group>(null);

  /* Cooling fins around the stator frame (gap at the top for the terminal box) */
  const fins = useMemo(() => {
    const n = lite ? 16 : 26;
    const list: { pos: [number, number, number]; rot: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) < 0.35) continue;
      list.push({ pos: [0, Math.sin(a) * 0.45, Math.cos(a) * 0.45], rot: a });
    }
    return list;
  }, [lite]);

  useFrame((state) => {
    const t = still ? STILL_TIME : state.clock.elapsedTime;
    if (out.current) out.current.rotation.z = t * speed;
  });

  return (
    <group>
      {/* Stator frame */}
      <mesh material={m.motorPaint} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.4, 0.4, 1.1, 48]} />
      </mesh>
      {fins.map(({ pos, rot }, i) => (
        <mesh key={i} material={m.motorPaint} position={pos} rotation={[-rot + Math.PI / 2, 0, 0]}>
          <boxGeometry args={[1.0, 0.11, 0.025]} />
        </mesh>
      ))}

      {/* Fan cowl + grille rings */}
      <mesh material={m.darkGraphite} position={[-0.72, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.43, 0.46, 0.34, 48]} />
      </mesh>
      {[0.12, 0.22, 0.32].map((r) => (
        <mesh key={r} material={m.blackOxide} position={[-0.895, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[r, 0.012, 6, 40]} />
        </mesh>
      ))}

      {/* Terminal box */}
      <RoundedBox args={[0.36, 0.2, 0.34]} radius={0.03} smoothness={2} position={[0.05, 0.5, 0]} material={m.motorPaint} />
      <mesh material={m.blackOxide} position={[0.05, 0.47, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.08, 12]} />
      </mesh>

      {/* Feet */}
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} material={m.motorPaint} position={[x, -0.44, 0]}>
          <boxGeometry args={[0.16, 0.12, 0.78]} />
        </mesh>
      ))}

      {/* Flange */}
      <mesh material={m.motorPaint} position={[0.58, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.47, 0.47, 0.07, 48]} />
      </mesh>

      {/* Gear unit housing with ribs */}
      <RoundedBox args={[0.72, 0.92, 0.72]} radius={0.08} smoothness={3} position={[0.98, -0.04, 0]} material={m.gearboxPaint} />
      {[-0.2, 0, 0.2].map((y) => (
        <mesh key={y} material={m.gearboxPaint} position={[0.98, y, 0.37]}>
          <boxGeometry args={[0.62, 0.03, 0.04]} />
        </mesh>
      ))}
      {/* Breather plug */}
      <mesh material={m.ledCyan} position={[0.98, 0.44, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.04, 12]} />
      </mesh>

      {/* Keyed output shaft (rotates) */}
      <group position={[0.98, -0.12, 0]}>
        <group userData={DYN} ref={out}>
          <mesh material={m.steel} position={[0, 0, 0.56]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.42, 32]} />
          </mesh>
          <mesh material={m.blackOxide} position={[0, 0.095, 0.6]}>
            <boxGeometry args={[0.05, 0.03, 0.26]} />
          </mesh>
        </group>
      </group>
      <mesh material={m.graphite} position={[0.98, -0.12, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.06, 32]} />
      </mesh>
    </group>
  );
}
