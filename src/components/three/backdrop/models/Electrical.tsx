"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { valveSignal } from "../motion";
import { Box, Cyl, DataCable, DinRail, LedBank, StaticInstances, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   ELECTRICAL CONTROL & PROTECTION — control-panel mounting plate.
   Generic devices: MCBs, motor contactor + thermal overload relay,
   24 V DC power supply, fuse holders, terminal blocks (grey / blue N /
   green-yellow PE) and wiring in IEC 60445 colours.
════════════════════════════════════════════════════════════════ */

function Mcb({ x, poles = 1 }: { x: number; poles?: number }) {
  const m = useMaterials();
  const w = 0.17 * poles;
  return (
    <group position={[x, 0, 0]}>
      <Box material={m.lightPlastic} size={[w, 0.86, 0.5]} position={[0, 0, 0]} />
      <Box material={m.lightPlastic} size={[w, 0.4, 0.14]} position={[0, 0, 0.3]} />
      {/* toggle (ON = up) */}
      <Box material={m.servoBlack} size={[w * 0.8, 0.12, 0.08]} position={[0, 0.06, 0.4]} rotation={[-0.35, 0, 0]} />
      {/* contact position indicator window */}
      <Box material={m.wireRed} size={[w * 0.4, 0.04, 0.005]} position={[0, -0.13, 0.372]} />
      {/* terminal screws */}
      {[-0.38, 0.38].map((y) =>
        Array.from({ length: poles }, (_, p) => (
          <Cyl key={`${y}${p}`} material={m.steel} r={0.03} h={0.02} axis="z" position={[-w / 2 + 0.085 + p * 0.17, y, 0.26]} seg={10} />
        ))
      )}
    </group>
  );
}

/** Contactor whose armature indicator follows the coil signal + thermal overload relay underneath. */
function ContactorStarter({ x }: { x: number }) {
  const m = useMaterials();
  const clock = useClock();
  const flag = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    // armature pulls in when the control output (shared process signal) is ON
    const on = valveSignal(clock(state) * 0.5) > -0.2;
    if (flag.current) flag.current.position.z = THREE.MathUtils.damp(flag.current.position.z, on ? 0.33 : 0.39, 18, 1 / 60);
  });
  return (
    <group position={[x, 0, 0]}>
      <RoundedBox args={[0.46, 0.84, 0.56]} radius={0.02} smoothness={2} material={m.terminalGrey} position={[0, 0.25, 0]} />
      <Box material={m.lightPlastic} size={[0.3, 0.3, 0.06]} position={[0, 0.25, 0.3]} />
      <mesh userData={DYN} ref={flag} material={m.servoBlack} position={[0, 0.25, 0.36]}>
        <boxGeometry args={[0.14, 0.1, 0.06]} />
      </mesh>
      {/* coil terminals A1/A2 */}
      <Box material={m.terminalBlue} size={[0.08, 0.05, 0.03]} position={[-0.16, 0.65, 0.25]} />
      <Box material={m.terminalBlue} size={[0.08, 0.05, 0.03]} position={[0.16, 0.65, 0.25]} />
      {/* overload relay */}
      <Box material={m.terminalGrey} size={[0.46, 0.42, 0.5]} position={[0, -0.4, 0]} />
      <Cyl material={m.terminalBlue} r={0.07} h={0.03} axis="z" position={[-0.08, -0.38, 0.26]} seg={20} />
      <Box material={m.wireRed} size={[0.06, 0.06, 0.03]} position={[0.13, -0.36, 0.26]} />
      {[-0.12, 0, 0.12].map((dx) => (
        <Cyl key={dx} material={m.steel} r={0.03} h={0.02} axis="z" position={[dx, 0.6, 0.29]} seg={10} />
      ))}
    </group>
  );
}

export function ControlPanel() {
  const m = useMaterials();

  /* terminal strip: 22 grey, 4 blue (N), 4 green-yellow (PE) — 3 instanced draws */
  const terminals = useMemo(() => {
    const g = new THREE.BoxGeometry(0.055, 0.5, 0.42);
    const grey: number[][] = [];
    const blue: number[][] = [];
    const pe: number[][] = [];
    for (let i = 0; i < 30; i++) {
      const tr = [-1.15 + i * 0.06, 0, 0.0];
      if (i >= 22 && i < 26) blue.push(tr);
      else if (i >= 26) pe.push(tr);
      else grey.push(tr);
    }
    return { g, grey, blue, pe };
  }, []);

  const ductSlots = useMemo(() => {
    const g = new THREE.BoxGeometry(0.03, 0.02, 0.2);
    const t: number[][] = [];
    for (let i = 0; i < 40; i++) t.push([-1.45 + i * 0.075, 0, 0.0]);
    return { g, t };
  }, []);

  const wires = useMemo(() => {
    const mats = [m.wireBlack, m.wireBrown, m.wireBlack, m.wireBlue, m.wireRed, m.wireBlue];
    return mats.map((mat, i) => {
      const x = -1.05 + i * 0.12;
      return {
        mat,
        points: [
          [x, -1.3, 0.12],
          [x, -1.0, 0.18],
          [x + 0.02, -0.75, 0.15],
          [x - 0.05 + i * 0.02, -0.6, 0.05],
        ] as [number, number, number][],
      };
    });
  }, [m]);

  return (
    <group>
      {/* galvanised mounting plate */}
      <Box material={m.galvanized} size={[3.2, 3.6, 0.04]} position={[0, -0.2, -0.32]} />

      {/* ── upper rail: main breaker, MCBs, fuse holders, contactor-starter ── */}
      <group position={[0, 0.9, 0]}>
        <DinRail length={3.0} z={-0.28} />
        <Mcb x={-1.2} poles={3} />
        {[-0.8, -0.62, -0.44, -0.26].map((x) => (
          <Mcb key={x} x={x} />
        ))}
        {/* fuse holders */}
        {[0.0, 0.18, 0.36].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Box material={m.terminalGrey} size={[0.17, 0.8, 0.46]} />
            <Box material={m.darkGraphite} size={[0.15, 0.36, 0.1]} position={[0, 0.06, 0.27]} />
            <LedBank positions={[[0, -0.2, 0.235]]} colors={["#20262C", "#FF3B3B"]} pattern={() => 0} />
          </group>
        ))}
        <ContactorStarter x={0.85} />
        <ContactorStarter x={1.35} />
      </group>

      {/* wiring duct between rails */}
      <group position={[0, -0.05, -0.1]}>
        <Box material={m.ductGrey} size={[3.0, 0.32, 0.42]} />
        <group position={[0, 0.17, 0.12]}>
          <StaticInstances geometry={ductSlots.g} material={m.darkGraphite} transforms={ductSlots.t} />
        </group>
      </group>

      {/* ── lower rail: 24 V PSU + terminal strip ── */}
      <group position={[0, -1.0, 0]}>
        <DinRail length={3.0} z={-0.28} />
        {/* 24 V DC power supply */}
        <group position={[1.05, 0.05, 0]}>
          <Box material={m.aluminium} size={[0.7, 0.9, 0.5]} />
          {Array.from({ length: 8 }, (_, i) => (
            <Box key={i} material={m.darkGraphite} size={[0.5, 0.015, 0.01]} position={[0, 0.3 - i * 0.04, 0.252]} />
          ))}
          <Box material={m.servoBlack} size={[0.62, 0.12, 0.06]} position={[0, -0.36, 0.27]} />
          <Cyl material={m.terminalBlue} r={0.03} h={0.03} axis="z" position={[0.25, -0.1, 0.26]} seg={10} />
          <LedBank positions={[[0.25, 0.02, 0.252]]} pattern={() => 1} size={[0.03, 0.03, 0.006]} />
        </group>
        <group position={[0, 0, 0]}>
          <StaticInstances geometry={terminals.g} material={m.terminalGrey} transforms={terminals.grey} />
          <StaticInstances geometry={terminals.g} material={m.terminalBlue} transforms={terminals.blue} />
          <StaticInstances geometry={terminals.g} material={m.peGreenYellow} transforms={terminals.pe} />
        </group>
      </group>
      {wires.map((w, i) => (
        <DataCable key={i} material={w.mat} radius={0.016} points={w.points} sway={0} />
      ))}
    </group>
  );
}

/**
 * Wall-mounted electrical enclosure with its door swung open on the
 * control panel; door-mounted filter fan turning.
 */
export function ElectricalCabinet() {
  const m = useMaterials();
  const clock = useClock();
  const fan = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (fan.current) fan.current.rotation.z = -clock(state) * 3;
  });
  const W = 3.5;
  const H = 4.0;
  const D = 1.2;
  return (
    <group>
      {/* enclosure shell (open front) */}
      <Box material={m.cabinetGrey} size={[W, H, 0.06]} position={[0, 0, -D / 2]} />
      <Box material={m.cabinetGrey} size={[0.06, H, D]} position={[-W / 2, 0, 0]} />
      <Box material={m.cabinetGrey} size={[0.06, H, D]} position={[W / 2, 0, 0]} />
      <Box material={m.cabinetGrey} size={[W, 0.06, D]} position={[0, H / 2, 0]} />
      <Box material={m.cabinetGrey} size={[W, 0.06, D]} position={[0, -H / 2, 0]} />
      {/* panel inside */}
      <group position={[0, 0.05, -0.18]} scale={0.98}>
        <ControlPanel />
      </group>
      {/* door, hinged on the right, opened ~110° */}
      <group position={[W / 2, 0, D / 2]} rotation={[0, 1.9, 0]}>
        <Box material={m.cabinetGrey} size={[W, H, 0.05]} position={[-W / 2, 0, 0]} />
        <Box material={m.rubber} size={[W - 0.1, H - 0.1, 0.02]} position={[-W / 2, 0, -0.035]} />
        {/* filter fan on the door (inner face = local −Z) */}
        <group position={[-W / 2, -1.1, -0.04]}>
          <Box material={m.ductGrey} size={[0.8, 0.8, 0.06]} />
          <group userData={DYN} ref={fan} position={[0, 0, -0.06]}>
            {Array.from({ length: 7 }, (_, i) => (
              <group key={i} rotation={[0, 0, (i / 7) * Math.PI * 2]}>
                <Box material={m.plcFront} size={[0.09, 0.3, 0.01]} position={[0, 0.17, 0]} rotation={[0.35, 0, 0]} />
              </group>
            ))}
          </group>
        </group>
        {/* document pocket */}
        <Box material={m.darkGraphite} size={[1.2, 0.8, 0.04]} position={[-W / 2, 0.9, -0.06]} />
      </group>
      {/* cable glands on the roof */}
      {[-1.2, -0.6, 0, 0.6].map((x) => (
        <Cyl key={x} material={m.darkGraphite} r={0.09} h={0.12} position={[x, H / 2 + 0.08, 0]} seg={6} />
      ))}
    </group>
  );
}
