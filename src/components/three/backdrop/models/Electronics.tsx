"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { Box, Cyl, LedBank, StaticInstances, hash, makeCanvasTexture, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   INDUSTRIAL ELECTRONICS — control board and inverter power board.
   Copper traces are drawn procedurally on the solder mask and glow
   faintly, like signals running across the board.
════════════════════════════════════════════════════════════════ */

function useBoardTextures(seed: number) {
  const tex = useMemo(() => {
    const W = 512;
    const H = 360;
    const draw = (glow: boolean) =>
      makeCanvasTexture(W, H, (c) => {
        c.fillStyle = glow ? "#000000" : "#1C5A3A";
        c.fillRect(0, 0, W, H);
        c.lineCap = "round";
        c.lineJoin = "round";
        for (let i = 0; i < 70; i++) {
          let x = Math.floor(hash(seed + i * 3.1) * W);
          let y = Math.floor(hash(seed + i * 7.7) * H);
          c.strokeStyle = glow ? (i % 5 === 0 ? "#7FD8FF" : "#000000") : "#2F7B52";
          c.lineWidth = 2 + (i % 3);
          c.beginPath();
          c.moveTo(x, y);
          for (let k = 0; k < 4; k++) {
            const horizontal = hash(seed + i * 11 + k) > 0.5;
            const len = 20 + hash(seed + i * 13 + k) * 90;
            // 45° jogs, like a real routed board
            if (horizontal) x += hash(i + k) > 0.5 ? len : -len;
            else y += hash(i * 2 + k) > 0.5 ? len : -len;
            const j = 10;
            c.lineTo(x + (horizontal ? 0 : j), y + (horizontal ? j : 0));
          }
          c.stroke();
          if (!glow) {
            c.fillStyle = "#C9A24A";
            c.beginPath();
            c.arc(x, y, 3.5, 0, Math.PI * 2);
            c.fill();
          }
        }
        if (!glow) {
          // silkscreen outlines
          c.strokeStyle = "rgba(230,235,230,0.55)";
          c.lineWidth = 1.5;
          for (let i = 0; i < 12; i++) c.strokeRect(hash(seed + i) * (W - 60), hash(seed + i * 5) * (H - 40), 40 + (i % 3) * 18, 22 + (i % 2) * 14);
        }
      }).tex;
    return { base: draw(false), glow: draw(true) };
  }, [seed]);
  useEffect(() => () => { tex.base.dispose(); tex.glow.dispose(); }, [tex]);
  return tex;
}

/** Shared PCB laminate: solder-mask colour map + emissive signal traces. */
function Laminate({ w, h, seed }: { w: number; h: number; seed: number }) {
  const clock = useClock();
  const { base, glow } = useBoardTextures(seed);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: base,
        emissiveMap: glow,
        emissive: new THREE.Color("#36C5F0"),
        emissiveIntensity: 0.6,
        metalness: 0.15,
        roughness: 0.5,
      }),
    [base, glow]
  );
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: "#C9B98A", roughness: 0.7 }), []);
  useEffect(() => () => { mat.dispose(); edge.dispose(); }, [mat, edge]);
  useFrame((state) => {
    mat.emissiveIntensity = 0.45 + Math.sin(clock(state) * 1.3 + seed) * 0.25;
  });
  return (
    <group>
      <mesh material={edge}>
        <boxGeometry args={[w, h, 0.035]} />
      </mesh>
      <mesh material={mat} position={[0, 0, 0.0185]}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

/** Quad-flat package with gull-wing pins on four sides (one instanced draw for pins). */
function Qfp({ size, pins, position }: { size: number; pins: number; position: [number, number, number] }) {
  const m = useMaterials();
  const pin = useMemo(() => {
    const g = new THREE.BoxGeometry(0.012, 0.04, 0.008);
    const t: number[][] = [];
    const pitch = (size * 0.8) / pins;
    for (let side = 0; side < 4; side++)
      for (let i = 0; i < pins; i++) {
        const o = -size * 0.4 + (i + 0.5) * pitch;
        const d = size / 2 + 0.02;
        const p = side === 0 ? [o, d] : side === 1 ? [o, -d] : side === 2 ? [d, o] : [-d, o];
        t.push([p[0], p[1], 0.012, 0, 0, side > 1 ? Math.PI / 2 : 0]);
      }
    return { g, t };
  }, [size, pins]);
  return (
    <group position={position}>
      <Box material={m.servoBlack} size={[size, size, 0.035]} position={[0, 0, 0.025]} />
      <Cyl material={m.plcFront} r={0.015} h={0.004} axis="z" position={[-size * 0.35, size * 0.35, 0.044]} seg={10} />
      <StaticInstances geometry={pin.g} material={m.steel} transforms={pin.t} />
    </group>
  );
}

/**
 * Control board: MCU, memory, Ethernet PHY + RJ45 magjack, pin headers,
 * pluggable terminal block, crystal, decoupling capacitors, status LEDs.
 */
export function ControlBoard() {
  const m = useMaterials();
  const caps = useMemo(() => {
    const g = new THREE.BoxGeometry(0.045, 0.025, 0.02);
    const t: number[][] = [];
    for (let i = 0; i < 28; i++) t.push([-0.9 + hash(i * 3.3) * 1.8, -0.6 + hash(i * 9.1) * 1.2, 0.03, 0, 0, hash(i) > 0.5 ? Math.PI / 2 : 0]);
    return { g, t };
  }, []);
  const header = useMemo(() => {
    const g = new THREE.BoxGeometry(0.014, 0.014, 0.12);
    const t: number[][] = [];
    for (let i = 0; i < 20; i++) for (let r = 0; r < 2; r++) t.push([-0.55 + i * 0.05, 0.62 + r * 0.05, 0.1]);
    return { g, t };
  }, []);

  return (
    <group>
      <Laminate w={2.2} h={1.5} seed={3} />
      <Qfp size={0.36} pins={16} position={[-0.2, -0.05, 0]} />
      <Qfp size={0.2} pins={10} position={[0.45, -0.3, 0]} />
      {/* memory */}
      <Box material={m.servoBlack} size={[0.32, 0.16, 0.035]} position={[0.35, 0.15, 0.03]} />
      <Box material={m.servoBlack} size={[0.32, 0.16, 0.035]} position={[0.35, -0.02, 0.03]} />
      {/* crystal */}
      <Box material={m.steel} size={[0.12, 0.05, 0.04]} position={[-0.55, 0.2, 0.035]} />
      <StaticInstances geometry={caps.g} material={m.brass} transforms={caps.t} />
      {/* pin header */}
      <Box material={m.servoBlack} size={[1.02, 0.1, 0.06]} position={[-0.075, 0.645, 0.045]} />
      <StaticInstances geometry={header.g} material={m.gold} transforms={header.t} />
      {/* RJ45 magjack */}
      <Box material={m.steel} size={[0.32, 0.3, 0.26]} position={[0.92, 0.35, 0.15]} />
      <Box material={m.blackOxide} size={[0.2, 0.14, 0.02]} position={[1.07, 0.35, 0.16]} rotation={[0, Math.PI / 2, 0]} />
      {/* pluggable terminal block (green) */}
      <Box material={m.profinetGreen} size={[0.6, 0.18, 0.2]} position={[0.55, -0.62, 0.12]} />
      {Array.from({ length: 6 }, (_, i) => (
        <Cyl key={i} material={m.steel} r={0.025} h={0.03} axis="z" position={[0.3 + i * 0.1, -0.62, 0.235]} seg={8} />
      ))}
      {/* electrolytic caps */}
      {[-0.85, -0.7].map((x) => (
        <Cyl key={x} material={m.terminalBlue} r={0.06} h={0.18} axis="z" position={[x, -0.5, 0.11]} seg={16} />
      ))}
      <LedBank
        positions={[[-0.95, 0.55, 0.03], [-0.88, 0.55, 0.03], [-0.81, 0.55, 0.03]]}
        size={[0.04, 0.02, 0.02]}
        colors={["#20262C", "#36F59A", "#36C5F0"]}
        pattern={(t, i) => (i === 0 ? 1 : hash(i + Math.floor(t * 6)) > 0.5 ? (i === 1 ? 1 : 2) : 0)}
        interval={0.08}
      />
    </group>
  );
}

/**
 * Inverter power stage: IGBT module with screw terminals, DC-link
 * electrolytic capacitor bank, gate-driver board, toroidal chokes,
 * mounted on a finned heat sink whose fan turns underneath.
 */
export function InverterBoard() {
  const m = useMaterials();
  const clock = useClock();
  const fan = useRef<THREE.Group>(null);
  const fins = useMemo(() => {
    const g = new THREE.BoxGeometry(2.0, 0.025, 0.36);
    const t: number[][] = [];
    for (let i = 0; i < 16; i++) t.push([0, -0.68 + i * 0.09, -0.24]);
    return { g, t };
  }, []);

  useFrame((state) => {
    if (fan.current) fan.current.rotation.x = clock(state) * 5;
  });

  return (
    <group>
      {/* heat sink */}
      <Box material={m.aluminium} size={[2.1, 1.5, 0.06]} position={[0, 0, -0.04]} />
      <StaticInstances geometry={fins.g} material={m.aluminium} transforms={fins.t} />
      <group position={[0, 0, 0.0]}>
        <Laminate w={2.0} h={1.4} seed={11} />
      </group>
      {/* IGBT module */}
      <Box material={m.lightPlastic} size={[0.8, 0.45, 0.22]} position={[-0.45, 0.25, 0.13]} />
      {[-0.7, -0.45, -0.2].map((x) => (
        <group key={x}>
          <Box material={m.copper} size={[0.12, 0.08, 0.02]} position={[x, 0.25, 0.25]} />
          <Cyl material={m.steel} r={0.03} h={0.03} axis="z" position={[x, 0.25, 0.27]} seg={8} />
        </group>
      ))}
      {/* DC-link capacitor bank */}
      {[0.3, 0.58, 0.86].map((x) =>
        [0.35, 0.0].map((y) => (
          <group key={`${x}${y}`} position={[x, y, 0]}>
            <Cyl material={m.servoBlack} r={0.13} h={0.5} axis="z" position={[0, 0, 0.27]} seg={24} />
            <Cyl material={m.steel} r={0.12} h={0.01} axis="z" position={[0, 0, 0.525]} seg={24} />
          </group>
        ))
      )}
      {/* toroidal chokes */}
      {[-0.8, -0.35].map((x) => (
        <mesh key={x} material={m.copper} position={[x, -0.4, 0.1]}>
          <torusGeometry args={[0.14, 0.07, 10, 28]} />
        </mesh>
      ))}
      {/* gate driver daughter board */}
      <group position={[0.45, -0.48, 0.2]}>
        <Box material={m.pcbGreen} size={[0.9, 0.32, 0.02]} />
        <Box material={m.servoBlack} size={[0.14, 0.1, 0.03]} position={[-0.2, 0, 0.02]} />
        <Box material={m.servoBlack} size={[0.14, 0.1, 0.03]} position={[0.15, 0, 0.02]} />
        {[-0.38, 0.38].map((x) => (
          <Cyl key={x} material={m.brass} r={0.015} h={0.2} axis="z" position={[x, 0.12, -0.1]} seg={6} />
        ))}
      </group>
      {/* cooling fan under the sink */}
      <group position={[1.15, 0, -0.24]}>
        <Box material={m.darkGraphite} size={[0.1, 0.62, 0.42]} />
        <group userData={DYN} ref={fan} position={[0.06, 0, 0]}>
          {Array.from({ length: 7 }, (_, i) => (
            <group key={i} rotation={[(i / 7) * Math.PI * 2, 0, 0]}>
              <Box material={m.plcFront} size={[0.01, 0.16, 0.07]} position={[0, 0.11, 0]} rotation={[0.4, 0, 0]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
