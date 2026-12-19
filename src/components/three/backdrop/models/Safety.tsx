"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { useBackdropMotion } from "../motion";
import { Box, Cyl, DataCable, DinRail, LedBank, StaticInstances, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   MACHINE SAFETY — yellow is the real-world colour convention for
   safety relays / configurable safety controllers and E-stop
   enclosures. Generic models: no manufacturer reference.
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/**
 * One machine guard cycle (period ≈ 14 s): the guard door opens around
 * t∈[8.5 s, 11.5 s]. Safety outputs drop while it is open, the relays
 * and interlock LEDs follow — consistent across all safety models.
 */
const GUARD_PERIOD = 14;
export const guardOpen = (t: number) => {
  const p = ((t % GUARD_PERIOD) + GUARD_PERIOD) % GUARD_PERIOD;
  return p > 8.5 && p < 11.5;
};
/** 0 = closed … 1 = fully open, smooth. */
const doorAngle = (t: number) => {
  const p = ((t % GUARD_PERIOD) + GUARD_PERIOD) % GUARD_PERIOD;
  const s = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
  return s(8.0, 9.0, p) * (1 - s(11.0, 12.2, p));
};

function TerminalBlock({ w, position }: { w: number; position: V3 }) {
  const m = useMaterials();
  return (
    <group position={position}>
      <Box material={m.darkGraphite} size={[w, 0.12, 0.12]} />
      {[-1, 1].map((s) => (
        <Cyl key={s} material={m.steel} r={0.018} h={0.02} axis="y" position={[s * w * 0.22, 0.07, 0.02]} seg={8} />
      ))}
    </group>
  );
}

/**
 * Safety relay modules (22.5 / 45 mm housings) + a configurable safety
 * controller base unit with display, on a DIN rail.
 */
export function SafetyRelays() {
  const m = useMaterials();
  const relays = [0.18, 0.18, 0.36, 0.18];
  const startX = -0.95;
  const layout = useMemo(() => {
    let x = startX;
    return relays.map((w) => {
      const cx = x + w / 2;
      x += w + 0.01;
      return { cx, w };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leds = useMemo(() => {
    const p: V3[] = [];
    layout.forEach(({ cx }) => [0.22, 0.16, 0.1, 0.04].forEach((y) => p.push([cx, y, 0.301])));
    return p;
  }, [layout]);

  const screws = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8);
    const t: number[][] = [];
    for (let i = 0; i < 8; i++) {
      t.push([0.5 + (i % 4) * 0.09, 0.53, 0.18]);
      t.push([0.5 + (i % 4) * 0.09, -0.53, 0.18]);
    }
    return { g, t };
  }, []);

  return (
    <group>
      <DinRail length={2.2} y={0} z={-0.3} />
      {layout.map(({ cx, w }, i) => (
        <group key={i} position={[cx, 0, 0]}>
          <RoundedBox args={[w, 0.95, 0.58]} radius={0.015} smoothness={2} material={m.safetyYellow} />
          <Box material={m.plcFront} size={[w - 0.03, 0.5, 0.01]} position={[0, 0.02, 0.29]} />
          <TerminalBlock w={w - 0.02} position={[0, 0.53, 0.08]} />
          <TerminalBlock w={w - 0.02} position={[0, -0.53, 0.08]} />
          {/* reset button on the wide module */}
          {w > 0.3 && <Cyl material={m.terminalBlue} r={0.035} h={0.03} axis="z" position={[0.08, -0.12, 0.3]} seg={16} />}
        </group>
      ))}
      {/* power · CH1 · CH2 · fault — outputs drop while the guard is open */}
      <LedBank
        positions={leds}
        colors={["#20262C", "#36F59A", "#FF3B3B"]}
        pattern={(t, i) => {
          const row = i % 4;
          if (row === 0) return 1;
          if (row === 3) return 0;
          return guardOpen(t) ? 0 : 1;
        }}
        interval={0.1}
      />

      {/* configurable safety controller (base unit) */}
      <group position={[0.65, 0, 0]}>
        <RoundedBox args={[0.45, 0.95, 0.6]} radius={0.015} smoothness={2} material={m.safetyYellow} />
        <Box material={m.servoBlack} size={[0.36, 0.2, 0.01]} position={[0, 0.2, 0.3]} />
        <LedBank
          positions={[[-0.1, 0.2, 0.307], [0, 0.2, 0.307], [0.1, 0.2, 0.307]]}
          size={[0.07, 0.1, 0.004]}
          colors={["#20262C", "#36F59A", "#FFD23A"]}
          pattern={(t, i) => (guardOpen(t) && i === 2 ? 2 : i < 2 ? 1 : 0)}
          interval={0.1}
        />
        <Box material={m.plcFront} size={[0.4, 0.3, 0.01]} position={[0, -0.15, 0.3]} />
      </group>
      <group position={[-0.25, 0, 0]}>
        <StaticInstances geometry={screws.g} material={m.steel} transforms={screws.t} />
      </group>
    </group>
  );
}

/** Emergency-stop station: yellow enclosure, red mushroom head, legend ring, cable gland. */
export function EmergencyStop() {
  const m = useMaterials();
  return (
    <group>
      <RoundedBox args={[0.9, 0.9, 0.7]} radius={0.08} smoothness={3} material={m.safetyYellow} />
      {/* legend plate */}
      <Cyl material={m.safetyYellow} r={0.38} h={0.02} axis="z" position={[0, 0, 0.36]} seg={40} />
      <Cyl material={m.blackOxide} r={0.4} h={0.012} axis="z" position={[0, 0, 0.352]} seg={40} />
      {/* bezel + head */}
      <Cyl material={m.chrome} r={0.2} h={0.08} axis="z" position={[0, 0, 0.4]} seg={32} />
      <Cyl material={m.estopRed} r={0.17} h={0.14} axis="z" position={[0, 0, 0.5]} seg={32} />
      <mesh material={m.estopRed} position={[0, 0, 0.57]} scale={[1, 1, 0.45]}>
        <sphereGeometry args={[0.28, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* cable gland + cable */}
      <Cyl material={m.plcFront} r={0.08} h={0.1} position={[0, -0.5, 0]} seg={6} />
      <DataCable
        material={m.wireBlack}
        radius={0.04}
        points={[
          [0, -0.55, 0],
          [0, -0.9, 0.1],
          [-0.4, -1.3, 0.2],
          [-1.2, -1.4, -0.2],
        ]}
      />
    </group>
  );
}

/**
 * Safety light curtain: emitter + receiver bars. Beams are pulsed
 * sequentially from top to bottom (how real curtains scan), drawn as
 * very faint additive lines; status LED green = OSSD on.
 */
export function LightCurtain() {
  const m = useMaterials();
  const clock = useClock();
  const { lite } = useBackdropMotion();
  const BEAMS = 16;
  const H = 2.6;
  const GAP = 1.9;
  const scan = useRef<THREE.Mesh>(null);

  const beams = useMemo(() => {
    const g = new THREE.BoxGeometry(GAP, 0.006, 0.006);
    const t: number[][] = [];
    for (let i = 0; i < BEAMS; i++) t.push([0, -H / 2 + 0.15 + (i * (H - 0.3)) / (BEAMS - 1), 0]);
    return { g, t };
  }, []);

  const lenses = useMemo(() => {
    const g = new THREE.BoxGeometry(0.01, 0.06, 0.07);
    const t: number[][] = [];
    for (let i = 0; i < BEAMS; i++) {
      const y = -H / 2 + 0.15 + (i * (H - 0.3)) / (BEAMS - 1);
      t.push([-GAP / 2 + 0.085, y, 0]);
      t.push([GAP / 2 - 0.085, y, 0]);
    }
    return { g, t };
  }, []);

  useFrame((state) => {
    if (!scan.current) return;
    const k = Math.floor(clock(state) * 40) % BEAMS;
    scan.current.position.y = H / 2 - 0.15 - (k * (H - 0.3)) / (BEAMS - 1);
  });

  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * GAP) / 2, 0, 0]}>
          <RoundedBox args={[0.16, H, 0.2]} radius={0.02} smoothness={2} material={m.servoBlack} />
          <Box material={m.safetyYellow} size={[0.17, 0.12, 0.21]} position={[0, H / 2 - 0.06, 0]} />
          <Box material={m.aluminium} size={[0.17, 0.08, 0.21]} position={[0, -H / 2 + 0.04, 0]} />
          {/* end-cap M12 connector + cable */}
          <Cyl material={m.chrome} r={0.04} h={0.1} position={[0, -H / 2 - 0.05, 0]} seg={12} />
          <DataCable
            material={m.wireBlack}
            radius={0.025}
            points={[
              [0, -H / 2 - 0.1, 0],
              [0, -H / 2 - 0.45, 0.05],
              [s * 0.3, -H / 2 - 0.7, 0.15],
              [s * 0.9, -H / 2 - 0.75, -0.2],
            ]}
          />
        </group>
      ))}
      <StaticInstances geometry={lenses.g} material={m.ledOff} transforms={lenses.t} />
      {!lite && <StaticInstances geometry={beams.g} material={m.beam} transforms={beams.t} />}
      {/* the beam currently being pulsed */}
      <mesh userData={DYN} ref={scan} material={m.ledRed} scale={[1, 0.6, 0.6]}>
        <boxGeometry args={[GAP - 0.18, 0.006, 0.006]} />
      </mesh>
      <LedBank
        positions={[[-GAP / 2, H / 2 - 0.2, 0.101], [GAP / 2, H / 2 - 0.2, 0.101]]}
        size={[0.05, 0.03, 0.006]}
        colors={["#20262C", "#36F59A"]}
        pattern={() => 1}
      />
    </group>
  );
}

/**
 * Guard door with a tongue-actuated safety interlock switch. The door swings
 * open on the guard cycle; the switch LED turns from green (closed, tongue
 * engaged) to red (open) exactly when the tongue leaves the head.
 */
export function DoorInterlock() {
  const m = useMaterials();
  const clock = useClock();
  const door = useRef<THREE.Group>(null);

  const mesh = useMemo(() => {
    const g = new THREE.BoxGeometry(0.012, 1.6, 0.012);
    const t: number[][] = [];
    for (let i = 0; i < 14; i++) t.push([0.12 + i * 0.09, 0, 0]);
    for (let j = 0; j < 17; j++) t.push([0.7, -0.8 + j * 0.1, 0, 0, 0, Math.PI / 2, 1, 0.78]);
    return { g, t };
  }, []);

  useFrame((state) => {
    if (door.current) door.current.rotation.y = -doorAngle(clock(state)) * 1.0;
  });

  return (
    <group>
      {/* fixed post (aluminium profile) */}
      <Box material={m.aluminium} size={[0.12, 2.2, 0.12]} position={[1.45, 0, 0]} />
      <Box material={m.aluminium} size={[0.12, 2.2, 0.12]} position={[-0.1, 0, 0]} />
      {/* switch body on the post */}
      <RoundedBox args={[0.16, 0.42, 0.14]} radius={0.02} smoothness={2} position={[1.45, 0.2, 0.13]} material={m.safetyYellow} />
      <Box material={m.servoBlack} size={[0.17, 0.12, 0.15]} position={[1.45, 0.36, 0.13]} />
      <LedBank
        positions={[[1.45, 0.07, 0.205]]}
        size={[0.04, 0.03, 0.006]}
        colors={["#20262C", "#36F59A", "#FF3B3B"]}
        pattern={(t) => (guardOpen(t) ? 2 : 1)}
        interval={0.08}
      />
      <DataCable
        material={m.wireBlack}
        radius={0.022}
        points={[
          [1.45, -0.02, 0.13],
          [1.5, -0.4, 0.2],
          [1.48, -0.9, 0.15],
          [1.55, -1.4, 0.05],
        ]}
      />
      {/* hinged door (hinge on the left post) */}
      <group userData={DYN} ref={door} position={[-0.04, 0, 0]}>
        <Box material={m.aluminium} size={[1.4, 0.08, 0.06]} position={[0.7, 0.8, 0]} />
        <Box material={m.aluminium} size={[1.4, 0.08, 0.06]} position={[0.7, -0.8, 0]} />
        <Box material={m.aluminium} size={[0.08, 1.6, 0.06]} position={[0.04, 0, 0]} />
        <Box material={m.aluminium} size={[0.08, 1.6, 0.06]} position={[1.36, 0, 0]} />
        <StaticInstances geometry={mesh.g} material={m.darkGraphite} transforms={mesh.t} />
        {/* actuator tongue */}
        <Box material={m.steel} size={[0.18, 0.05, 0.03]} position={[1.42, 0.36, 0.13]} />
        <Box material={m.servoBlack} size={[0.08, 0.1, 0.06]} position={[1.32, 0.36, 0.1]} />
        {/* handle */}
        <Cyl material={m.blackOxide} r={0.02} h={0.4} position={[1.25, -0.05, 0.1]} seg={10} />
      </group>
    </group>
  );
}
