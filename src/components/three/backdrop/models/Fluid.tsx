"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { PROCESS_SPEED, valveSignal } from "../motion";
import { Box, Cyl, DataCable, LedBank, StaticInstances, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   PNEUMATICS & HYDRAULICS (generic)
   Valve terminal slot 1 switches on the same process clock as the
   pneumatic cylinder — when both are on screen, the coil LED lights
   exactly when the cylinder extends.
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/**
 * Valve terminal: fieldbus node + 8 monostable 5/2 solenoid valves on a
 * manifold, yellow coil LEDs, blue PU tubing on push-in fittings.
 */
export function ValveTerminal() {
  const m = useMaterials();
  const SLICES = 8;
  const P = 0.2;
  const x0 = -0.55;
  const leds = useMemo(() => Array.from({ length: SLICES }, (_, i) => [x0 + i * P, 0.42, 0.28] as V3), []);
  const fittings = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.045, 0.045, 0.1, 12);
    const t: number[][] = [];
    for (let i = 0; i < SLICES; i++) {
      t.push([x0 + i * P - 0.045, -0.2, 0.4, Math.PI / 2, 0, 0]);
      t.push([x0 + i * P + 0.045, -0.2, 0.4, Math.PI / 2, 0, 0]);
    }
    return { g, t };
  }, []);
  const tubes = useMemo(
    () =>
      Array.from({ length: SLICES }, (_, i) =>
        [-1, 1].map((s) => {
          const x = x0 + i * P + s * 0.045;
          return [
            [x, -0.2, 0.45],
            [x, -0.25, 0.75],
            [x + (i - 3.5) * 0.06, -0.8, 0.85 + s * 0.04],
            [x + (i - 3.5) * 0.25, -1.6 - (i % 3) * 0.1, 0.4],
          ] as V3[];
        })
      ).flat(),
    []
  );

  return (
    <group>
      {/* manifold sub-base */}
      <Box material={m.aluminium} size={[2.4, 0.5, 0.6]} position={[0.1, -0.15, -0.05]} />
      {/* fieldbus node + electrical interface */}
      <group position={[-1.0, 0.1, 0]}>
        <RoundedBox args={[0.5, 0.8, 0.6]} radius={0.03} smoothness={2} material={m.plcHousing} />
        <LedBank
          positions={[[-0.1, 0.25, 0.302], [0, 0.25, 0.302], [0.1, 0.25, 0.302]]}
          size={[0.05, 0.025, 0.006]}
          colors={["#20262C", "#36F59A"]}
          pattern={(t, i) => (i < 2 ? 1 : Math.sin(t * 9) > 0 ? 1 : 0)}
          interval={0.06}
        />
        {[-0.12, 0.12].map((x) => (
          <Cyl key={x} material={m.chrome} r={0.06} h={0.14} axis="z" position={[x, -0.15, 0.36]} seg={16} />
        ))}
      </group>
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.03}
        points={[
          [-1.12, -0.15, 0.42],
          [-1.2, -0.5, 0.7],
          [-1.8, -0.9, 0.6],
          [-2.6, -0.8, -0.2],
        ]}
      />
      {/* valve slices */}
      {Array.from({ length: SLICES }, (_, i) => (
        <group key={i} position={[x0 + i * P, 0.15, 0]}>
          <Box material={m.plcFront} size={[P - 0.015, 0.55, 0.5]} />
          {/* solenoid pilot head + manual override */}
          <Box material={m.plcHousing} size={[P - 0.02, 0.2, 0.22]} position={[0, 0.25, 0.15]} />
          <Cyl material={m.terminalBlue} r={0.025} h={0.02} axis="z" position={[0, 0.18, 0.265]} seg={10} />
          <Box material={m.aluminium} size={[P - 0.04, 0.04, 0.006]} position={[0, 0.02, 0.252]} />
        </group>
      ))}
      <LedBank
        positions={leds}
        colors={["#20262C", "#FFD23A"]}
        // slice 1 follows the shared process clock; others run their own sequence steps
        pattern={(t, i) => (valveSignal(t - i * (1.15 / PROCESS_SPEED)) > 0 ? 1 : 0)}
        interval={0.05}
      />
      <StaticInstances geometry={fittings.g} material={m.servoBlack} transforms={fittings.t} />
      {tubes.map((pts, k) => (
        <DataCable key={k} material={k % 2 ? m.hoseBlue : m.rubber} radius={0.03} points={pts} sway={0.015} />
      ))}
      {/* end plate + silencers */}
      <Box material={m.aluminium} size={[0.12, 0.6, 0.62]} position={[1.25, -0.1, -0.05]} />
      {[-0.1, 0.12].map((y) => (
        <Cyl key={y} material={m.brass} r={0.05} h={0.18} axis="x" position={[1.38, y - 0.1, 0.1]} seg={12} />
      ))}
    </group>
  );
}

/**
 * Air-preparation unit (FRL): filter with transparent bowl, regulator
 * with gauge, lubricator with oil bowl, on a modular connecting body.
 */
export function FrlUnit() {
  const m = useMaterials();
  const clock = useClock();
  const needle = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    // regulated pressure is steady with a tiny ripple at each consumer cycle
    if (needle.current) needle.current.rotation.z = -0.55 + Math.sin(clock(state) * PROCESS_SPEED * 2) * 0.03;
  });
  const bodies: [number, "filter" | "regulator" | "lube"][] = [
    [-0.65, "filter"],
    [0, "regulator"],
    [0.65, "lube"],
  ];
  return (
    <group>
      {/* port blocks + blue supply hose */}
      <Box material={m.aluminium} size={[2.0, 0.22, 0.32]} position={[0, 0.55, 0]} />
      <Cyl material={m.brass} r={0.07} h={0.12} axis="x" position={[-1.05, 0.55, 0]} seg={12} />
      <Cyl material={m.brass} r={0.07} h={0.12} axis="x" position={[1.05, 0.55, 0]} seg={12} />
      <DataCable material={m.hoseBlue} radius={0.045} points={[[-1.1, 0.55, 0], [-1.5, 0.6, 0.2], [-2.0, 1.1, 0.3], [-2.6, 1.3, -0.2]]} />
      <DataCable material={m.hoseBlue} radius={0.045} points={[[1.1, 0.55, 0], [1.5, 0.5, 0.2], [2.0, -0.2, 0.3], [2.5, -0.9, -0.2]]} />
      {bodies.map(([x, kind]) => (
        <group key={kind} position={[x, 0, 0]}>
          <RoundedBox args={[0.5, 0.5, 0.5]} radius={0.04} smoothness={2} position={[0, 0.55, 0]} material={m.aluminium} />
          {kind !== "regulator" ? (
            <>
              {/* transparent bowl + metal guard + drain */}
              <Cyl material={kind === "lube" ? m.oilAmber : m.polycarbonate} r={0.17} r2={0.2} h={0.75} position={[0, -0.05, 0]} seg={28} />
              <Cyl material={m.aluminium} r={0.21} h={0.08} position={[0, 0.3, 0]} seg={28} />
              {[0, 1, 2, 3].map((k) => (
                <Box key={k} material={m.aluminium} size={[0.03, 0.7, 0.03]} position={[Math.cos((k * Math.PI) / 2) * 0.2, -0.05, Math.sin((k * Math.PI) / 2) * 0.2]} />
              ))}
              <Cyl material={m.servoBlack} r={0.05} h={0.1} position={[0, -0.47, 0]} seg={12} />
              {kind === "lube" && <Cyl material={m.polycarbonate} r={0.06} h={0.12} position={[0, 0.86, 0]} seg={12} />}
            </>
          ) : (
            <>
              {/* adjustment knob + gauge */}
              <Cyl material={m.servoBlack} r={0.2} h={0.25} position={[0, 0.95, 0]} seg={20} />
              <Cyl material={m.safetyYellow} r={0.21} h={0.04} position={[0, 0.83, 0]} seg={20} />
              <Cyl material={m.servoBlack} r={0.16} h={0.4} position={[0, 0.1, 0]} seg={20} />
              <group position={[0, 0.55, 0.3]}>
                <Cyl material={m.chrome} r={0.17} h={0.06} axis="z" seg={32} />
                <Cyl material={m.lightPlastic} r={0.15} h={0.01} axis="z" position={[0, 0, 0.032]} seg={32} />
                <mesh userData={DYN} ref={needle} material={m.wireRed} position={[0, 0, 0.04]}>
                  <boxGeometry args={[0.012, 0.13, 0.004]} />
                </mesh>
              </group>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

/**
 * Hydraulic power pack: reservoir, electric motor driving an external gear
 * pump through a bell housing + jaw coupling (visible through the window),
 * a 4/3 solenoid directional valve on a subplate with pressure gauge and
 * relief valve, and high-pressure hoses with crimped fittings.
 */
export function HydraulicPowerPack({ speed = 2.2 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const coupling = useRef<THREE.Group>(null);
  const fan = useRef<THREE.Group>(null);
  const needle = useRef<THREE.Mesh>(null);

  const fins = useMemo(() => {
    const g = new THREE.BoxGeometry(0.9, 0.06, 0.02);
    const t: number[][] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      t.push([0, Math.cos(a) * 0.36, Math.sin(a) * 0.36, a, 0, 0]);
    }
    return { g, t };
  }, []);

  useFrame((state) => {
    const t = clock(state);
    if (coupling.current) coupling.current.rotation.x = t * speed;
    if (fan.current) fan.current.rotation.x = t * speed;
    // system pressure rises when the valve shifts (load) and falls in neutral
    if (needle.current) needle.current.rotation.z = valveSignal(t) > 0 ? -1.1 : -0.3;
  });

  return (
    <group>
      {/* reservoir */}
      <Box material={m.motorPaint} size={[3.0, 1.0, 1.4]} position={[0, -0.9, 0]} />
      <Box material={m.gearboxPaint} size={[3.1, 0.06, 1.5]} position={[0, -0.38, 0]} />
      {/* level/temperature sight glass */}
      <Box material={m.oilAmber} size={[0.5, 0.12, 0.01]} position={[0.9, -0.8, 0.71]} />
      <Box material={m.chrome} size={[0.56, 0.18, 0.005]} position={[0.9, -0.8, 0.705]} />
      {/* filler / breather */}
      <Cyl material={m.servoBlack} r={0.12} h={0.14} position={[1.2, -0.28, 0.3]} seg={16} />

      {/* electric motor (horizontal) */}
      <group position={[-0.65, 0.05, 0]}>
        <Cyl material={m.motorPaint} r={0.34} h={0.9} axis="x" seg={32} />
        <StaticInstances geometry={fins.g} material={m.motorPaint} transforms={fins.t} />
        <Cyl material={m.darkGraphite} r={0.36} h={0.25} axis="x" position={[-0.55, 0, 0]} seg={32} />
        <group userData={DYN} ref={fan} position={[-0.68, 0, 0]}>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} rotation={[(i / 6) * Math.PI * 2, 0, 0]}>
              <Box material={m.plcFront} size={[0.01, 0.12, 0.06]} position={[0, 0.16, 0]} />
            </group>
          ))}
        </group>
        <Box material={m.motorPaint} size={[0.36, 0.22, 0.3]} position={[0, 0.42, 0]} />
        <Box material={m.motorPaint} size={[0.7, 0.22, 0.5]} position={[0, -0.3, 0]} />
      </group>
      {/* bell housing with window + coupling */}
      <group position={[0.1, 0.05, 0]}>
        <Cyl material={m.aluminium} r={0.3} r2={0.26} h={0.6} axis="x" seg={28} />
        <group userData={DYN} ref={coupling} position={[0, 0, 0]}>
          <Cyl material={m.aluminium} r={0.18} h={0.18} axis="x" position={[-0.06, 0, 0.0]} seg={16} />
          <Cyl material={m.spiderRed} r={0.17} h={0.06} axis="x" position={[0.06, 0, 0]} seg={16} />
        </group>
      </group>
      {/* gear pump */}
      <group position={[0.58, 0.05, 0]}>
        <Box material={m.aluminium} size={[0.36, 0.42, 0.34]} />
        <Box material={m.steel} size={[0.06, 0.44, 0.36]} position={[0.2, 0, 0]} />
        <Cyl material={m.blackOxide} r={0.04} h={0.12} axis="z" position={[0, 0, 0.2]} seg={10} />
      </group>

      {/* valve subplate + 4/3 directional valve with two solenoids */}
      <group position={[1.1, 0.25, -0.1]}>
        <Box material={m.steel} size={[0.5, 0.18, 0.6]} position={[0, -0.25, 0]} />
        <Box material={m.gearboxPaint} size={[0.36, 0.3, 0.5]} position={[0, -0.02, 0]} />
        {[-1, 1].map((s) => (
          <group key={s} position={[0, -0.02, s * 0.42]}>
            <Cyl material={m.servoBlack} r={0.11} h={0.3} axis="z" seg={20} />
            <Box material={m.servoBlack} size={[0.16, 0.16, 0.12]} position={[0, 0.16, 0]} />
          </group>
        ))}
        <LedBank
          positions={[[0, 0.25, -0.42], [0, 0.25, 0.42]]}
          size={[0.05, 0.006, 0.05]}
          colors={["#20262C", "#FFD23A"]}
          pattern={(t, i) => (i === 0 ? (valveSignal(t) > 0 ? 1 : 0) : 0)}
          interval={0.05}
        />
        {/* relief valve cartridge */}
        <Cyl material={m.steel} r={0.06} h={0.28} axis="x" position={[0.38, -0.25, 0.12]} seg={6} />
      </group>
      {/* pressure gauge */}
      <group position={[1.1, 0.85, 0.2]}>
        <Cyl material={m.steel} r={0.03} h={0.3} position={[0, -0.2, 0]} seg={8} />
        <Cyl material={m.chrome} r={0.2} h={0.08} axis="z" seg={32} />
        <Cyl material={m.lightPlastic} r={0.18} h={0.01} axis="z" position={[0, 0, 0.042]} seg={32} />
        <mesh userData={DYN} ref={needle} material={m.wireRed} position={[0, 0, 0.05]}>
          <boxGeometry args={[0.014, 0.15, 0.004]} />
        </mesh>
      </group>
      {/* hoses with crimped fittings */}
      {(
        [
          [
            [0.58, 0.27, 0.0],
            [0.6, 0.55, 0.1],
            [0.9, 0.6, 0.15],
            [1.1, 0.25, 0.25],
          ],
          [
            [1.1, -0.15, 0.1],
            [1.6, -0.1, 0.4],
            [2.2, 0.3, 0.6],
            [2.8, 0.9, 0.2],
            [3.4, 1.2, -0.6],
          ],
          [
            [1.25, -0.15, -0.2],
            [1.7, -0.2, -0.4],
            [2.3, 0.0, -0.4],
            [3.0, 0.5, -1.0],
          ],
        ] as V3[][]
      ).map((pts, i) => (
        <group key={i}>
          <DataCable material={m.rubber} radius={0.055} points={pts} sway={0.01} />
          <Cyl material={m.steel} r={0.07} h={0.14} position={pts[0]} seg={6} />
        </group>
      ))}
    </group>
  );
}
