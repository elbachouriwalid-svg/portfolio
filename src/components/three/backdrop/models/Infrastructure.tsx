"use client";
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { Box, Cyl, DataCable, LedBank, StaticInstances, hash } from "../parts";

/* ════════════════════════════════════════════════════════════════
   INDUSTRIAL INFRASTRUCTURE — wire-mesh cable tray, M12 I/O
   distribution box with cable glands.
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/** Wire-mesh cable tray carrying a mixed bundle (power, PROFINET, PROFIBUS, fibre). */
export function CableTray() {
  const m = useMaterials();
  const L = 5.0;
  const W = 0.9;
  const Hh = 0.32;
  const mesh = useMemo(() => {
    const along = new THREE.CylinderGeometry(0.012, 0.012, L, 6).rotateZ(Math.PI / 2);
    const cross = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
    const a: number[][] = [];
    // longitudinal wires: bottom + side walls
    for (let i = 0; i < 6; i++) a.push([0, -Hh / 2, -W / 2 + (i * W) / 5]);
    for (const z of [-W / 2, W / 2]) for (let j = 1; j < 3; j++) a.push([0, -Hh / 2 + (j * Hh) / 2, z]);
    // U-shaped cross wires every 0.1
    const c: number[][] = [];
    for (let k = 0; k <= 50; k++) {
      const x = -L / 2 + (k * L) / 50;
      c.push([x, -Hh / 2, 0, Math.PI / 2, 0, 0, 1, W, 1]);
      c.push([x, 0, -W / 2, 0, 0, 0, 1, Hh, 1]);
      c.push([x, 0, W / 2, 0, 0, 0, 1, Hh, 1]);
    }
    return { along, cross, a, c };
  }, []);

  const bundle = useMemo(() => {
    const mats = [m.wireBlack, m.profinetGreen, m.profibusViolet, m.wireBlack, m.fiberAqua, m.cablePower, m.servoBlack];
    return mats.map((mat, i) => {
      const z = -0.32 + (i / (mats.length - 1)) * 0.64;
      const r = 0.035 + (i % 3) * 0.012;
      const pts: V3[] = [];
      for (let k = 0; k <= 6; k++) {
        const x = -L / 2 - 0.6 + (k * (L + 1.2)) / 6;
        const outside = k === 0 || k === 6;
        pts.push([x, -Hh / 2 + r + 0.02 + hash(i * 9 + k) * 0.05 + (outside ? -0.3 - i * 0.04 : 0), z + (hash(i + k * 3) - 0.5) * 0.06]);
      }
      return { mat, pts, r, pulse: mat === m.profinetGreen ? m.pulseGreen : mat === m.profibusViolet ? m.pulseViolet : mat === m.fiberAqua ? m.pulseIce : undefined };
    });
  }, [m]);

  return (
    <group>
      <StaticInstances geometry={mesh.along} material={m.galvanized} transforms={mesh.a} />
      <StaticInstances geometry={mesh.cross} material={m.galvanized} transforms={mesh.c} />
      {/* support brackets */}
      {[-1.6, 1.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box material={m.galvanized} size={[0.08, 0.04, W + 0.2]} position={[0, -Hh / 2 - 0.04, 0]} />
          <Box material={m.galvanized} size={[0.08, 1.4, 0.04]} position={[0, 0.5, -W / 2 - 0.1]} />
        </group>
      ))}
      {bundle.map((b, i) => (
        <DataCable key={i} material={b.mat} pulseMaterial={b.pulse} radius={b.r} points={b.pts} sway={0} speed={0.08 + (i % 3) * 0.03} pulses={2} />
      ))}
    </group>
  );
}

/**
 * Sensor / actuator distribution box: 8 M12 sockets with signal LEDs, a
 * home-run cable through a cable gland, and several field cables plugged
 * in with straight / angled M12 connectors.
 */
export function M12IoBox() {
  const m = useMaterials();
  const sockets: V3[] = useMemo(() => Array.from({ length: 8 }, (_, i) => [-0.75 + (i % 4) * 0.5, i < 4 ? 0.3 : -0.3, 0.25] as V3), []);
  const leds = useMemo(() => sockets.flatMap(([x, y]) => [[x - 0.17, y + 0.15, 0.252] as V3, [x + 0.17, y + 0.15, 0.252] as V3]), [sockets]);
  const screws = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10).rotateX(Math.PI / 2);
    return { g, t: [[-1.0, 0.55, 0.26], [1.0, 0.55, 0.26], [-1.0, -0.55, 0.26], [1.0, -0.55, 0.26]] };
  }, []);
  const plugged = [0, 2, 3, 5, 6];

  return (
    <group>
      <RoundedBox args={[2.2, 1.3, 0.5]} radius={0.05} smoothness={2} material={m.servoBlack} />
      <Box material={m.plcHousing} size={[2.1, 1.2, 0.01]} position={[0, 0, 0.25]} />
      <StaticInstances geometry={screws.g} material={m.steel} transforms={screws.t} />
      {sockets.map((p, i) => (
        <group key={i} position={p}>
          <Cyl material={m.chrome} r={0.09} h={0.1} axis="z" position={[0, 0, 0.05]} seg={20} />
          <Cyl material={m.blackOxide} r={0.06} h={0.02} axis="z" position={[0, 0, 0.1]} seg={16} />
        </group>
      ))}
      <LedBank
        positions={leds}
        colors={["#20262C", "#FFD23A", "#36F59A"]}
        pattern={(t, i) => {
          const s = Math.floor(i / 2);
          if (!plugged.includes(s)) return 0;
          return i % 2 === 0 ? (hash(s * 5 + Math.floor(t * 1.2 + s)) > 0.5 ? 1 : 0) : 2;
        }}
        interval={0.1}
      />
      {/* field cables (angled connector heads, green / black / yellow sheaths) */}
      {plugged.map((s, k) => {
        const [x, y] = sockets[s];
        const dirY = y > 0 ? 1 : -1;
        const mat = k % 3 === 0 ? m.wireBlack : k % 3 === 1 ? m.profinetGreen : m.safetyYellow;
        return (
          <group key={s}>
            <Cyl material={m.chrome} r={0.085} h={0.14} axis="z" position={[x, y, 0.37]} seg={16} />
            <Box material={m.servoBlack} size={[0.16, 0.26, 0.14]} position={[x, y + dirY * 0.08, 0.5]} />
            <DataCable
              material={mat}
              radius={0.035}
              points={[
                [x, y + dirY * 0.2, 0.5],
                [x + (x * 0.2), y + dirY * 0.7, 0.55],
                [x * 1.6, y + dirY * 1.3, 0.3],
                [x * 2.2 + (k - 2) * 0.2, y + dirY * 1.8, -0.4],
              ]}
            />
          </group>
        );
      })}
      {/* home-run through a cable gland */}
      <group position={[1.15, 0, 0]}>
        <Cyl material={m.steel} r={0.14} h={0.1} axis="x" seg={6} />
        <Cyl material={m.darkGraphite} r={0.11} h={0.16} axis="x" position={[0.12, 0, 0]} seg={20} />
      </group>
      <DataCable
        material={m.terminalGrey}
        radius={0.075}
        points={[
          [1.25, 0, 0],
          [1.7, -0.1, 0.1],
          [2.3, -0.7, 0.2],
          [3.0, -1.2, -0.3],
        ]}
      />
    </group>
  );
}
