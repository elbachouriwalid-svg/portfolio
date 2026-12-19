"use client";
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { Box, Cyl, DataCable, DinRail, LedBank, StaticInstances, hash } from "../parts";

/* ════════════════════════════════════════════════════════════════
   INDUSTRIAL COMMUNICATION & NETWORKING
   Colour conventions: PROFINET / industrial Ethernet green,
   PROFIBUS DP violet, fibre-optic orange. Data packets travel along
   the cables as small glowing pulses.
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/** RJ45 plug with boot, oriented along +Z. */
function Rj45Plug({ position, material }: { position: V3; material: THREE.Material }) {
  const m = useMaterials();
  return (
    <group position={position}>
      <Box material={m.polycarbonate} size={[0.11, 0.09, 0.08]} position={[0, 0, 0.04]} />
      <Box material={material} size={[0.1, 0.08, 0.12]} position={[0, 0, 0.13]} />
    </group>
  );
}

/**
 * Managed industrial Ethernet switch (DIN rail, ribbed metal housing):
 * 8 RJ45 ports with link / activity LEDs, 2 SFP fibre ports.
 */
export function EthernetSwitch() {
  const m = useMaterials();
  const ribs = useMemo(() => {
    const g = new THREE.BoxGeometry(0.02, 1.2, 0.04);
    const t: number[][] = [];
    for (let i = 0; i < 10; i++) t.push([-0.27 + i * 0.06, 0, -0.38]);
    return { g, t };
  }, []);
  const ports: V3[] = useMemo(() => Array.from({ length: 8 }, (_, i) => [-0.12 + (i % 2) * 0.24, 0.32 - Math.floor(i / 2) * 0.17, 0.33] as V3), []);
  const leds = useMemo(() => {
    const p: V3[] = [];
    ports.forEach(([x, y]) => {
      p.push([x - 0.04, y + 0.06, 0.336]);
      p.push([x + 0.04, y + 0.06, 0.336]);
    });
    return p;
  }, [ports]);

  const connected = [0, 1, 2, 4, 5];
  const cables = useMemo(
    () =>
      connected.map((pi, k) => {
        const [x, y] = ports[pi];
        const dir = x < 0 ? -1 : 1;
        return [
          [x, y, 0.47],
          [x + dir * 0.15, y - 0.1, 0.8],
          [x + dir * (0.7 + k * 0.12), y - 0.5 - k * 0.1, 0.7],
          [x + dir * (1.6 + k * 0.2), y - 0.9 - k * 0.12, 0.1],
          [x + dir * (2.6 + k * 0.15), y - 0.7 - k * 0.2, -0.8],
        ] as V3[];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ports]
  );

  return (
    <group>
      <DinRail length={1.4} y={-0.1} z={-0.42} />
      <RoundedBox args={[0.7, 1.4, 0.7]} radius={0.03} smoothness={2} material={m.graphite} />
      <StaticInstances geometry={ribs.g} material={m.graphite} transforms={ribs.t} />
      <Box material={m.plcFront} size={[0.64, 1.3, 0.012]} position={[0, 0, 0.352]} />
      {/* ports */}
      {ports.map((p, i) => (
        <Box key={i} material={m.blackOxide} size={[0.15, 0.12, 0.03]} position={p} />
      ))}
      <LedBank
        positions={leds}
        colors={["#20262C", "#36F59A", "#FFD23A"]}
        pattern={(t, i) => {
          const port = Math.floor(i / 2);
          if (!connected.includes(port)) return 0;
          return i % 2 === 0 ? 1 : hash(i * 3 + Math.floor(t * 9)) > 0.45 ? 2 : 0;
        }}
        interval={0.06}
      />
      {/* SFP fibre ports + duplex LC fibre */}
      {[-0.12, 0.12].map((x) => (
        <Box key={x} material={m.steel} size={[0.16, 0.09, 0.03]} position={[x, -0.4, 0.34]} />
      ))}
      <Box material={m.fiberAqua} size={[0.12, 0.06, 0.16]} position={[-0.12, -0.4, 0.42]} />
      <DataCable
        material={m.fiberAqua}
        pulseMaterial={m.pulseIce}
        radius={0.018}
        pulses={4}
        speed={0.3}
        points={[
          [-0.12, -0.4, 0.5],
          [-0.15, -0.8, 0.8],
          [-0.6, -1.4, 0.7],
          [-1.4, -1.7, 0.2],
          [-2.4, -1.6, -0.6],
        ]}
      />
      {/* power terminal + PE */}
      <Box material={m.terminalGrey} size={[0.4, 0.1, 0.1]} position={[0, 0.6, 0.36]} />
      <LedBank positions={[[0.25, 0.6, 0.355], [0.25, 0.54, 0.355]]} pattern={() => 1} />
      {connected.map((pi, k) => (
        <group key={pi}>
          <Rj45Plug position={ports[pi]} material={m.profinetGreen} />
          <DataCable material={m.profinetGreen} pulseMaterial={m.pulseGreen} radius={0.026} speed={k % 2 ? 0.2 : -0.16} points={cables[k]} />
        </group>
      ))}
    </group>
  );
}

/** 9-pin PROFIBUS bus connector with 35° outlet and termination switch. */
function ProfibusConnector({ position, rotation }: { position: V3; rotation?: V3 }) {
  const m = useMaterials();
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[0.2, 0.55, 0.16]} radius={0.02} smoothness={2} material={m.terminalGrey} />
      <Box material={m.steel} size={[0.08, 0.24, 0.06]} position={[0, 0, -0.1]} />
      <Box material={m.servoBlack} size={[0.06, 0.08, 0.02]} position={[0, 0.12, 0.085]} />
      <Box material={m.profibusViolet} size={[0.12, 0.08, 0.04]} position={[0, -0.18, 0.08]} />
    </group>
  );
}

/**
 * Fieldbus gateway (PROFIBUS DP ↔ PROFINET) with its cabling: violet
 * PROFIBUS daisy-chain on bus connectors, green PROFINET, M12 D-coded
 * field cable. Data packets cross the gateway in both directions.
 */
export function FieldbusGateway() {
  const m = useMaterials();
  return (
    <group>
      <DinRail length={1.3} y={-0.05} z={-0.36} />
      {/* gateway module */}
      <RoundedBox args={[0.5, 1.2, 0.62]} radius={0.02} smoothness={2} material={m.plcHousing} />
      <Box material={m.plcFront} size={[0.46, 0.9, 0.012]} position={[0, 0.05, 0.312]} />
      <LedBank
        positions={[[-0.12, 0.42, 0.32], [0, 0.42, 0.32], [0.12, 0.42, 0.32], [-0.12, 0.34, 0.32], [0, 0.34, 0.32], [0.12, 0.34, 0.32]]}
        size={[0.06, 0.025, 0.006]}
        colors={["#20262C", "#36F59A", "#FFD23A"]}
        pattern={(t, i) => (i < 3 ? 1 : hash(i * 7 + Math.floor(t * 7)) > 0.4 ? 2 : 0)}
        interval={0.07}
      />
      {/* sub-D socket */}
      <Box material={m.steel} size={[0.1, 0.26, 0.04]} position={[0, 0.0, 0.33]} />
      <ProfibusConnector position={[0, 0.0, 0.45]} rotation={[0, 0, 0]} />
      {/* RJ45 ports */}
      {[-0.1, 0.1].map((x) => (
        <Box key={x} material={m.blackOxide} size={[0.13, 0.1, 0.03]} position={[x, -0.4, 0.33]} />
      ))}
      <Rj45Plug position={[-0.1, -0.4, 0.33]} material={m.profinetGreen} />
      <Rj45Plug position={[0.1, -0.4, 0.33]} material={m.profinetGreen} />

      {/* PROFIBUS violet: incoming + outgoing segments (daisy chain) */}
      <DataCable
        material={m.profibusViolet}
        pulseMaterial={m.pulseViolet}
        radius={0.035}
        speed={0.14}
        points={[
          [-2.8, 1.6, -0.6],
          [-1.8, 1.4, 0.2],
          [-0.8, 0.6, 0.7],
          [-0.2, -0.15, 0.55],
          [-0.05, -0.2, 0.53],
        ]}
      />
      <DataCable
        material={m.profibusViolet}
        pulseMaterial={m.pulseViolet}
        radius={0.035}
        speed={0.14}
        points={[
          [0.05, -0.2, 0.53],
          [0.3, -0.15, 0.6],
          [0.9, 0.5, 0.8],
          [1.8, 1.2, 0.4],
          [2.6, 1.0, -0.5],
          [3.2, 0.2, -1.2],
        ]}
      />
      {/* downstream PROFIBUS station (remote connector) */}
      <ProfibusConnector position={[-2.8, 1.6, -0.6]} rotation={[0.3, 0.6, 0.4]} />

      {/* PROFINET green to the controller */}
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.028}
        speed={-0.18}
        points={[
          [-0.1, -0.4, 0.47],
          [-0.2, -0.9, 0.7],
          [-0.9, -1.5, 0.5],
          [-2.0, -1.7, -0.2],
          [-3.0, -1.2, -1.0],
        ]}
      />
      {/* M12 D-coded field cable with connector head */}
      <group position={[2.1, -1.4, 0.3]} rotation={[0, 0, 0.6]}>
        <Cyl material={m.chrome} r={0.07} h={0.18} seg={16} />
        <Cyl material={m.profinetGreen} r={0.06} h={0.3} position={[0, -0.24, 0]} seg={16} />
        <Cyl material={m.steel} r={0.045} h={0.06} position={[0, 0.12, 0]} seg={16} />
      </group>
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.026}
        speed={0.22}
        points={[
          [2.27, -1.66, 0.3],
          [2.6, -2.0, 0.2],
          [3.3, -2.1, -0.4],
          [4.0, -1.6, -1.2],
        ]}
      />
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.026}
        speed={-0.2}
        points={[
          [0.1, -0.4, 0.4],
          [0.4, -0.9, 0.6],
          [1.2, -1.1, 0.5],
          [1.95, -1.2, 0.3],
        ]}
      />
    </group>
  );
}
