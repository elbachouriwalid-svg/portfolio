"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { DYN } from "../parts";
import { STILL_TIME, useBackdropMotion } from "../motion";

/**
 * Generic 6-axis articulated industrial robot (procedural).
 * Proportions follow a typical mid-payload serial manipulator
 * (base → turret J1 → lower arm J2 → elbow J3 → forearm roll J4 → wrist J5 → flange J6).
 * Not a model of any specific manufacturer reference.
 */
export function RobotArm() {
  const m = useMaterials();
  const { still } = useBackdropMotion();

  const j1 = useRef<THREE.Group>(null);
  const j2 = useRef<THREE.Group>(null);
  const j3 = useRef<THREE.Group>(null);
  const j4 = useRef<THREE.Group>(null);
  const j5 = useRef<THREE.Group>(null);
  const j6 = useRef<THREE.Group>(null);
  const fingerA = useRef<THREE.Mesh>(null);
  const fingerB = useRef<THREE.Mesh>(null);

  /* Cable harness running along the lower arm */
  const harness = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, 0.05, 0.24),
      new THREE.Vector3(-0.12, 0.45, 0.27),
      new THREE.Vector3(-0.1, 1.0, 0.26),
      new THREE.Vector3(0.0, 1.42, 0.24),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.035, 8, false);
  }, []);

  /* Bolt circle on the base plate */
  const bolts = useMemo(
    () => Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return [Math.cos(a) * 0.56, 0.13, Math.sin(a) * 0.56] as [number, number, number];
    }),
    []
  );

  useFrame((state) => {
    const t = still ? STILL_TIME : state.clock.elapsedTime;
    if (j1.current) j1.current.rotation.y = 0.35 + Math.sin(t * 0.21) * 0.55;
    if (j2.current) j2.current.rotation.z = -0.32 + Math.sin(t * 0.34) * 0.2;
    if (j3.current) j3.current.rotation.z = 0.12 + Math.sin(t * 0.34 + 0.9) * 0.28;
    if (j4.current) j4.current.rotation.x = Math.sin(t * 0.27) * 0.9;
    if (j5.current) j5.current.rotation.z = -0.55 + Math.sin(t * 0.42 + 0.4) * 0.38;
    if (j6.current) j6.current.rotation.x = still ? 0.6 : t * 0.55;
    const gap = 0.045 + Math.max(0, Math.sin(t * 0.85)) * 0.035;
    if (fingerA.current) fingerA.current.position.y = gap;
    if (fingerB.current) fingerB.current.position.y = -gap;
  });

  return (
    <group>
      {/* ── Base ── */}
      <mesh material={m.darkGraphite} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.68, 0.72, 0.12, 48]} />
      </mesh>
      {bolts.map((p, i) => (
        <mesh key={i} material={m.steel} position={p}>
          <cylinderGeometry args={[0.03, 0.03, 0.04, 6]} />
        </mesh>
      ))}
      <mesh material={m.graphite} position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.46, 0.54, 0.36, 48]} />
      </mesh>

      {/* ── J1 turret ── */}
      <group userData={DYN} ref={j1} position={[0, 0.48, 0]}>
        <mesh material={m.robotPaint} position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.47, 0.47, 0.28, 48]} />
        </mesh>
        <RoundedBox args={[0.78, 0.55, 0.62]} radius={0.12} smoothness={3} position={[0.08, 0.5, 0]} material={m.robotPaint} />
        {/* J1 / J2 servo motors */}
        <mesh material={m.graphite} position={[-0.34, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.13, 0.13, 0.28, 32]} />
        </mesh>
        <mesh material={m.graphite} position={[0.12, 0.6, -0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.26, 32]} />
        </mesh>
        <mesh material={m.blackOxide} position={[0.12, 0.6, -0.56]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.04, 32]} />
        </mesh>

        {/* ── J2 lower arm ── */}
        <group userData={DYN} ref={j2} position={[0.12, 0.6, 0]}>
          <mesh material={m.graphite} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.66, 40]} />
          </mesh>
          <RoundedBox args={[0.34, 1.5, 0.36]} radius={0.1} smoothness={3} position={[0, 0.75, 0]} material={m.robotPaint} />
          {/* Counterbalance cylinder */}
          <mesh material={m.chrome} position={[-0.26, 0.48, -0.06]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.035, 0.035, 0.8, 16]} />
          </mesh>
          <mesh material={m.graphite} position={[-0.3, 0.22, -0.06]} rotation={[0, 0, 0.12]}>
            <cylinderGeometry args={[0.075, 0.075, 0.42, 20]} />
          </mesh>
          <mesh geometry={harness} material={m.rubber} />

          {/* ── J3 elbow ── */}
          <group userData={DYN} ref={j3} position={[0, 1.5, 0]}>
            <mesh material={m.graphite} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.52, 40]} />
            </mesh>
            <RoundedBox args={[0.62, 0.4, 0.42]} radius={0.1} smoothness={3} position={[0.08, 0.04, 0]} material={m.robotPaint} />
            <mesh material={m.graphite} position={[-0.36, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.13, 0.13, 0.24, 32]} />
            </mesh>

            {/* ── J4 forearm roll ── */}
            <group userData={DYN} ref={j4} position={[0.38, 0.04, 0]}>
              <mesh material={m.robotPaint} position={[0.5, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <cylinderGeometry args={[0.1, 0.15, 1.0, 36]} />
              </mesh>
              <mesh material={m.graphite} position={[0.03, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <cylinderGeometry args={[0.16, 0.16, 0.08, 36]} />
              </mesh>

              {/* ── J5 wrist pitch ── */}
              <group userData={DYN} ref={j5} position={[1.05, 0, 0]}>
                <mesh material={m.graphite} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.11, 0.11, 0.26, 32]} />
                </mesh>
                <mesh material={m.robotPaint} position={[0.08, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                  <cylinderGeometry args={[0.085, 0.1, 0.14, 32]} />
                </mesh>

                {/* ── J6 flange + gripper ── */}
                <group userData={DYN} ref={j6} position={[0.18, 0, 0]}>
                  <mesh material={m.steel} rotation={[0, 0, -Math.PI / 2]}>
                    <cylinderGeometry args={[0.085, 0.085, 0.04, 32]} />
                  </mesh>
                  <RoundedBox args={[0.12, 0.2, 0.16]} radius={0.02} smoothness={2} position={[0.08, 0, 0]} material={m.blackOxide} />
                  <mesh material={m.ledCyan} position={[0.08, 0, 0.082]}>
                    <boxGeometry args={[0.06, 0.012, 0.004]} />
                  </mesh>
                  <mesh userData={DYN} ref={fingerA} material={m.aluminium} position={[0.2, 0.05, 0]}>
                    <boxGeometry args={[0.16, 0.025, 0.07]} />
                  </mesh>
                  <mesh userData={DYN} ref={fingerB} material={m.aluminium} position={[0.2, -0.05, 0]}>
                    <boxGeometry args={[0.16, 0.025, 0.07]} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
