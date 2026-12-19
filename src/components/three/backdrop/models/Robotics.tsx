"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { strokePosition, valveSignal } from "../motion";
import { Box, Cyl, DataCable, LedBank, StaticInstances, makeCanvasTexture, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   ROBOTICS — end-of-arm tooling and robot controller (generic)
════════════════════════════════════════════════════════════════ */

/**
 * Robot wrist flange → automatic tool changer (master + tool plate, locking
 * pins, pneumatic pass-through) → pneumatic parallel gripper. The jaws are
 * driven by the shared valve signal: they close / open together, symmetric,
 * with the pneumatic lag of a real gripper.
 */
export function RobotTooling() {
  const m = useMaterials();
  const clock = useClock();
  const jawA = useRef<THREE.Group>(null);
  const jawB = useRef<THREE.Group>(null);

  const pins = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12);
    const t: number[][] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      t.push([Math.cos(a) * 0.42, 0.04, Math.sin(a) * 0.42]);
    }
    return { g, t };
  }, []);

  const screws = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 8);
    const t: number[][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      t.push([Math.cos(a) * 0.36, 0.76, Math.sin(a) * 0.36]);
    }
    return { g, t };
  }, []);

  useFrame((state) => {
    const t = clock(state);
    const open = 1 - strokePosition(t); // gripper closes while the valve is energised
    const x = 0.16 + open * 0.16;
    if (jawA.current) jawA.current.position.x = x;
    if (jawB.current) jawB.current.position.x = -x;
  });

  return (
    <group>
      {/* robot wrist flange (ISO 9409 style bolt circle) */}
      <Cyl material={m.robotPaint} r={0.46} h={0.32} position={[0, 0.95, 0]} seg={40} />
      <Cyl material={m.graphite} r={0.44} h={0.06} position={[0, 0.76, 0]} seg={40} />
      <StaticInstances geometry={screws.g} material={m.blackOxide} transforms={screws.t} />

      {/* tool changer — master side */}
      <Cyl material={m.aluminium} r={0.5} h={0.26} position={[0, 0.6, 0]} seg={40} />
      <Box material={m.graphite} size={[0.24, 0.18, 0.2]} position={[0.52, 0.6, 0]} />
      <Cyl material={m.brass} r={0.035} h={0.08} axis="x" position={[0.67, 0.64, 0.05]} seg={10} />
      <Cyl material={m.brass} r={0.035} h={0.08} axis="x" position={[0.67, 0.56, -0.05]} seg={10} />
      {/* tool side + locking pins */}
      <Cyl material={m.steel} r={0.5} h={0.12} position={[0, 0.42, 0]} seg={40} />
      <group position={[0, 0.42, 0]}>
        <StaticInstances geometry={pins.g} material={m.chrome} transforms={pins.t} />
      </group>
      {/* electrical module (signal pass-through) */}
      <Box material={m.darkGraphite} size={[0.2, 0.22, 0.26]} position={[-0.5, 0.5, 0]} />
      <LedBank positions={[[-0.6, 0.55, 0.06], [-0.6, 0.55, -0.02]]} size={[0.006, 0.02, 0.03]} pattern={() => 1} />

      {/* gripper body */}
      <RoundedBox args={[0.95, 0.42, 0.46]} radius={0.04} smoothness={3} position={[0, 0.14, 0]} material={m.aluminium} />
      <Box material={m.graphite} size={[0.97, 0.05, 0.3]} position={[0, -0.08, 0]} />
      {/* sensor slot + proximity sensor LED */}
      <Box material={m.darkGraphite} size={[0.5, 0.035, 0.02]} position={[0, 0.2, 0.235]} />
      <LedBank positions={[[0.2, 0.2, 0.25]]} colors={["#20262C", "#FFD23A"]} pattern={(t) => (valveSignal(t) > 0 ? 1 : 0)} interval={0.1} />
      {/* air fittings + hoses */}
      {[-0.12, 0.12].map((z, i) => (
        <group key={z}>
          <Cyl material={m.brass} r={0.04} h={0.1} axis="x" position={[0.52, 0.22, z]} seg={12} />
          <DataCable
            material={m.hoseBlue}
            radius={0.028}
            points={[
              [0.56, 0.22, z],
              [0.75, 0.3, z],
              [0.85, 0.62 + i * 0.04, z * 0.5],
              [0.64, 0.64 + i * 0.04, z * 0.4],
            ]}
          />
        </group>
      ))}

      {/* jaws + fingers */}
      {[jawA, jawB].map((ref, i) => (
        <group key={i} userData={DYN} ref={ref} position={[i === 0 ? 0.2 : -0.2, -0.16, 0]}>
          <Box material={m.steel} size={[0.18, 0.12, 0.32]} />
          <Box material={m.aluminium} size={[0.1, 0.62, 0.22]} position={[i === 0 ? -0.02 : 0.02, -0.36, 0]} />
          <Box material={m.rubber} size={[0.03, 0.22, 0.2]} position={[i === 0 ? -0.085 : 0.085, -0.56, 0]} />
        </group>
      ))}
    </group>
  );
}

/* ── Teach-pendant screen (jog UI), drawn once ── */
function usePendantTexture() {
  return useMemo(
    () =>
      makeCanvasTexture(256, 192, (c, w, h) => {
        c.fillStyle = "#0B1622";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#16324D";
        c.fillRect(0, 0, w, 22);
        c.fillStyle = "#9FC8F0";
        c.font = "bold 12px monospace";
        c.fillText("AUTO  ·  100%  ·  PROG_PICK", 8, 15);
        const labels = ["J1", "J2", "J3", "J4", "J5", "J6"];
        labels.forEach((l, i) => {
          const y = 36 + i * 22;
          c.fillStyle = "#6C8AA8";
          c.fillText(l, 10, y + 11);
          c.fillStyle = "#1E3A57";
          c.fillRect(40, y, 150, 12);
          c.fillStyle = i % 2 ? "#36C5F0" : "#36C5F0";
          c.fillRect(40, y, 40 + ((i * 37) % 100), 12);
        });
        c.fillStyle = "#36F59A";
        c.fillRect(205, 40, 40, 16);
        c.fillStyle = "#0B1622";
        c.fillText("RUN", 212, 52);
      }).tex,
    []
  );
}

/**
 * Robot controller cabinet with filter fans, main disconnect handle, status
 * lamp and a hanging teach pendant (with its emergency-stop button) linked by
 * its coiled cable.
 */
export function RobotController() {
  const m = useMaterials();
  const clock = useClock();
  const fan = useRef<THREE.Group>(null);
  const pendant = useRef<THREE.Group>(null);
  const screenTex = usePendantTexture();
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), [screenTex]);

  const grille = useMemo(() => {
    const g = new THREE.BoxGeometry(0.46, 0.018, 0.02);
    const t: number[][] = [];
    for (let i = 0; i < 9; i++) t.push([0, -0.2 + i * 0.05, 0]);
    return { g, t };
  }, []);

  useFrame((state, dt) => {
    const t = clock(state);
    if (fan.current) fan.current.rotation.z -= dt * 3.2;
    if (pendant.current) pendant.current.rotation.z = Math.sin(t * 0.7) * 0.03;
  });

  return (
    <group>
      {/* cabinet */}
      <RoundedBox args={[1.7, 2.3, 1.0]} radius={0.04} smoothness={2} material={m.graphite} />
      <Box material={m.darkGraphite} size={[1.6, 2.2, 0.02]} position={[0, 0, 0.505]} />
      {/* door seam + handle */}
      <Box material={m.blackOxide} size={[0.01, 2.1, 0.03]} position={[0.02, 0, 0.52]} />
      <Box material={m.aluminium} size={[0.05, 0.3, 0.05]} position={[0.7, 0.1, 0.54]} />
      {/* main disconnect rotary handle */}
      <Cyl material={m.blackOxide} r={0.12} h={0.04} axis="z" position={[-0.45, 0.65, 0.53]} />
      <Box material={m.blackOxide} size={[0.06, 0.3, 0.06]} position={[-0.45, 0.65, 0.57]} rotation={[0, 0, -0.6]} />
      {/* operator lamps */}
      <LedBank
        positions={[[-0.1, 0.8, 0.53], [0.08, 0.8, 0.53]]}
        size={[0.07, 0.07, 0.02]}
        colors={["#20262C", "#36F59A", "#FFFFFF"]}
        pattern={(t, i) => (i === 0 ? 1 : Math.sin(t * 2) > 0 ? 2 : 0)}
        interval={0.2}
      />
      {/* filter fan (door) */}
      <group position={[0, -0.6, 0.53]}>
        <Box material={m.darkGraphite} size={[0.56, 0.56, 0.04]} />
        <group position={[0, 0, 0.03]}>
          <StaticInstances geometry={grille.g} material={m.plcFront} transforms={grille.t} />
        </group>
        <group userData={DYN} ref={fan} position={[0, 0, -0.01]}>
          {Array.from({ length: 5 }, (_, i) => (
            <Box key={i} material={m.plcHousing} size={[0.07, 0.22, 0.01]} position={[0, 0.11, 0]} rotation={[0.3, 0, 0]} />
          )).map((b, i) => (
            <group key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]}>
              {b}
            </group>
          ))}
        </group>
      </group>
      {/* cable glands at the bottom side */}
      {[-0.5, -0.2, 0.1].map((x) => (
        <Cyl key={x} material={m.plcFront} r={0.07} h={0.08} position={[x, -1.19, 0.2]} seg={6} />
      ))}
      <DataCable
        material={m.wireBlack}
        radius={0.06}
        points={[
          [-0.5, -1.2, 0.2],
          [-0.6, -1.5, 0.4],
          [-1.4, -1.6, 0.6],
          [-2.4, -1.5, 0.2],
        ]}
      />

      {/* teach pendant on its hook */}
      <Box material={m.aluminium} size={[0.08, 0.08, 0.2]} position={[0.9, 0.55, 0.2]} />
      <group userData={DYN} ref={pendant} position={[1.02, 0.42, 0.25]}>
        <RoundedBox args={[0.42, 0.62, 0.08]} radius={0.03} smoothness={2} position={[0.1, -0.3, 0]} rotation={[0, -0.25, 0]} material={m.plcFront} />
        <mesh material={screenMat} position={[0.09, -0.24, 0.045]} rotation={[0, -0.25, 0]}>
          <planeGeometry args={[0.3, 0.24]} />
        </mesh>
        {/* pendant E-stop */}
        <Cyl material={m.estopRed} r={0.045} h={0.05} axis="z" position={[0.21, -0.05, 0.06]} seg={16} />
        <Cyl material={m.safetyYellow} r={0.06} h={0.02} axis="z" position={[0.21, -0.05, 0.03]} seg={16} />
      </group>
      <DataCable
        material={m.wireBlack}
        radius={0.022}
        points={[
          [1.1, -0.28, 0.25],
          [1.05, -0.8, 0.3],
          [0.95, -1.1, 0.45],
          [0.85, -0.9, 0.5],
          [0.86, -1.2, 0.35],
        ]}
      />
    </group>
  );
}
