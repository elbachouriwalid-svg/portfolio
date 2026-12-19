"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { useBackdropMotion } from "../motion";
import { Box, Cyl, DataCable, DinRail, LedBank, StaticInstances, hash, ioFlicker, makeCanvasTexture, useClock, DYN } from "../parts";

/* ════════════════════════════════════════════════════════════════
   AUTOMATION — compact PLC, distributed I/O, HMI, servo drives
   Generic housings — proportions inspired by common industrial
   form factors, no manufacturer reference or branding.
════════════════════════════════════════════════════════════════ */

type V3 = [number, number, number];

/** Row of screw-terminal openings (one instanced draw). */
function TerminalRow({ count, pitch, y, z, x0 }: { count: number; pitch: number; y: number; z: number; x0: number }) {
  const m = useMaterials();
  const geo = useMemo(() => new THREE.BoxGeometry(pitch * 0.7, 0.05, 0.02), [pitch]);
  const t = useMemo(() => Array.from({ length: count }, (_, i) => [x0 + i * pitch, y, z]), [count, pitch, y, z, x0]);
  return <StaticInstances geometry={geo} material={m.blackOxide} transforms={t} />;
}

/**
 * Compact PLC (CPU with on-board I/O) + two signal modules on a DIN rail,
 * with an industrial-Ethernet (green) patch cable carrying data pulses.
 */
export function CompactPlc() {
  const m = useMaterials();
  const ioLeds = useMemo(() => {
    const p: V3[] = [];
    for (let i = 0; i < 14; i++) p.push([-0.42 + (i % 7) * 0.05, 0.3 - Math.floor(i / 7) * 0.04, 0.381]);
    for (let i = 0; i < 10; i++) p.push([-0.42 + (i % 5) * 0.05, -0.2 - Math.floor(i / 5) * 0.04, 0.381]);
    // signal-module channel LEDs
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) p.push([0.72 + k * 0.26, 0.28 - i * 0.05, 0.381]);
    return p;
  }, []);

  return (
    <group>
      <DinRail length={1.9} y={0} z={-0.38} />
      {/* CPU */}
      <RoundedBox args={[1.1, 1.0, 0.75]} radius={0.025} smoothness={2} position={[-0.25, 0, 0]} material={m.plcHousing} />
      <Box material={m.plcFront} size={[1.06, 0.5, 0.012]} position={[-0.25, 0.04, 0.376]} />
      {/* terminal covers (hinged flaps) */}
      <Box material={m.darkGraphite} size={[1.04, 0.16, 0.06]} position={[-0.25, 0.42, 0.35]} />
      <Box material={m.darkGraphite} size={[1.04, 0.16, 0.06]} position={[-0.25, -0.42, 0.35]} />
      <TerminalRow count={14} pitch={0.07} y={0.42} z={0.385} x0={-0.71} />
      <TerminalRow count={14} pitch={0.07} y={-0.42} z={0.385} x0={-0.71} />
      {/* RUN / STOP / ERROR / MAINT */}
      <LedBank
        positions={[[0.1, 0.27, 0.381], [0.1, 0.22, 0.381], [0.1, 0.17, 0.381]]}
        size={[0.05, 0.022, 0.006]}
        colors={["#20262C", "#36F59A", "#36C5F0"]}
        pattern={(t, i) => (i === 0 ? 1 : i === 2 ? (Math.sin(t * 2.5) > 0.6 ? 2 : 0) : 0)}
        interval={0.15}
      />
      <LedBank positions={ioLeds} pattern={ioFlicker} />
      {/* PROFINET port + cable */}
      <Box material={m.blackOxide} size={[0.12, 0.1, 0.03]} position={[-0.1, -0.24, 0.38]} />
      <Box material={m.profinetGreen} size={[0.1, 0.08, 0.16]} position={[-0.1, -0.24, 0.47]} />
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.03}
        points={[
          [-0.1, -0.24, 0.55],
          [-0.1, -0.7, 0.75],
          [-0.7, -1.1, 0.6],
          [-1.7, -1.0, 0.1],
          [-2.6, -1.4, -0.5],
        ]}
      />
      {/* two signal modules */}
      {[0, 1].map((k) => (
        <group key={k} position={[0.6 + k * 0.26, 0, 0]}>
          <RoundedBox args={[0.24, 1.0, 0.75]} radius={0.02} smoothness={2} material={m.plcHousing} />
          <Box material={m.plcFront} size={[0.2, 0.5, 0.012]} position={[0, 0.04, 0.376]} />
          <Box material={m.darkGraphite} size={[0.22, 0.16, 0.06]} position={[0, 0.42, 0.35]} />
          <Box material={m.darkGraphite} size={[0.22, 0.16, 0.06]} position={[0, -0.42, 0.35]} />
        </group>
      ))}
    </group>
  );
}

/**
 * Distributed I/O station: interface module + slim I/O modules on
 * light-grey base units (colour-coded labels), server module at the end.
 */
export function RemoteIoStation() {
  const m = useMaterials();
  const COUNT = 10;
  const W = 0.13;
  const leds = useMemo(() => {
    const p: V3[] = [];
    for (let k = 0; k < COUNT; k++) for (let i = 0; i < 8; i++) p.push([-0.42 + k * (W + 0.006), 0.42 - i * 0.045, 0.331]);
    return p;
  }, []);
  const codes = useMemo(() => [m.ledOff, m.terminalBlue, m.ledOff, m.wireRed, m.terminalBlue, m.ledOff, m.peGreenYellow, m.ledOff, m.terminalBlue, m.ledOff], [m]);

  return (
    <group>
      <DinRail length={2.3} y={-0.2} z={-0.33} />
      {/* interface module (bus adapter, 2 ports) */}
      <group position={[-0.75, 0, 0]}>
        <RoundedBox args={[0.5, 1.3, 0.65]} radius={0.02} smoothness={2} material={m.plcHousing} />
        <Box material={m.plcFront} size={[0.46, 0.9, 0.012]} position={[0, 0.1, 0.326]} />
        <LedBank
          positions={[[-0.15, 0.5, 0.335], [-0.05, 0.5, 0.335], [0.05, 0.5, 0.335], [0.15, 0.5, 0.335]]}
          size={[0.05, 0.022, 0.006]}
          colors={["#20262C", "#36F59A", "#FFD23A"]}
          pattern={(t, i) => (i < 2 ? 1 : hash(i + Math.floor(t * 4)) > 0.5 ? 2 : 0)}
          interval={0.12}
        />
        {[-0.1, 0.1].map((x) => (
          <group key={x}>
            <Box material={m.blackOxide} size={[0.13, 0.11, 0.03]} position={[x, -0.4, 0.335]} />
            <Box material={m.profinetGreen} size={[0.11, 0.09, 0.15]} position={[x, -0.4, 0.42]} />
          </group>
        ))}
        <DataCable
          material={m.profinetGreen}
          pulseMaterial={m.pulseGreen}
          radius={0.028}
          points={[
            [-0.1, -0.4, 0.5],
            [-0.15, -0.9, 0.7],
            [-0.8, -1.3, 0.5],
            [-1.8, -1.2, -0.2],
          ]}
        />
        <DataCable
          material={m.profinetGreen}
          pulseMaterial={m.pulseGreen}
          speed={-0.15}
          radius={0.028}
          points={[
            [0.1, -0.4, 0.5],
            [0.2, -1.0, 0.8],
            [0.9, -1.5, 0.9],
            [1.9, -1.6, 0.4],
          ]}
        />
      </group>
      {/* slim I/O modules on base units */}
      {Array.from({ length: COUNT }, (_, k) => {
        const x = -0.42 + k * (W + 0.006);
        return (
          <group key={k} position={[x, 0, 0]}>
            {/* base unit with push-in terminals */}
            <Box material={m.lightPlastic} size={[W, 0.62, 0.5]} position={[0, -0.33, -0.06]} />
            <Box material={codes[k]} size={[W - 0.02, 0.05, 0.01]} position={[0, -0.08, 0.2]} />
            {Array.from({ length: 4 }, (_, j) => (
              <Box key={j} material={m.terminalGrey} size={[W * 0.5, 0.06, 0.01]} position={[0, -0.2 - j * 0.1, 0.195]} />
            ))}
            {/* electronic module */}
            <Box material={m.plcHousing} size={[W, 0.62, 0.65]} position={[0, 0.32, 0]} />
            <Box material={m.plcFront} size={[W - 0.02, 0.5, 0.012]} position={[0, 0.34, 0.326]} />
          </group>
        );
      })}
      <LedBank positions={leds} pattern={ioFlicker} />
      {/* server module */}
      <Box material={m.plcFront} size={[0.06, 1.24, 0.6]} position={[0.97, 0, -0.02]} />
    </group>
  );
}

/* ── Live HMI screen: process mimic + trend recorder, redrawn a few times per second ── */
function useHmiScreen(lite: boolean, still: boolean) {
  const res = useMemo(() => makeCanvasTexture(512, 320, () => {}), []);
  const hist = useRef<number[]>(Array.from({ length: 80 }, (_, i) => 0.5 + Math.sin(i * 0.2) * 0.2));
  const acc = useRef(99);

  const draw = (t: number) => {
    const { ctx: c, tex } = res;
    const w = 512;
    const h = 320;
    c.fillStyle = "#0A121B";
    c.fillRect(0, 0, w, h);
    // header
    c.fillStyle = "#132538";
    c.fillRect(0, 0, w, 28);
    c.fillStyle = "#9FC8F0";
    c.font = "bold 14px monospace";
    c.fillText("LIGNE 02 · VUE PROCESS", 10, 19);
    c.fillStyle = "#36F59A";
    c.fillRect(w - 80, 7, 70, 14);
    c.fillStyle = "#0A121B";
    c.fillText("AUTO", w - 64, 19);
    // tank + pipes mimic
    const level = 0.45 + Math.sin(t * 0.25) * 0.2;
    c.strokeStyle = "#4E6E8E";
    c.lineWidth = 2;
    c.strokeRect(24, 52, 80, 130);
    c.fillStyle = "#1F6FD1";
    c.fillRect(26, 52 + 128 * (1 - level), 76, 128 * level);
    c.strokeStyle = "#36C5F0";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(104, 160);
    c.lineTo(170, 160);
    c.lineTo(170, 90);
    c.lineTo(230, 90);
    c.stroke();
    // pump (rotating marker)
    c.fillStyle = "#16324D";
    c.beginPath();
    c.arc(170, 160, 18, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#36F59A";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(170, 160);
    c.lineTo(170 + Math.cos(t * 3) * 14, 160 + Math.sin(t * 3) * 14);
    c.stroke();
    // bar gauges
    ["P1", "T1", "F1"].forEach((l, i) => {
      const v = 0.5 + Math.sin(t * (0.3 + i * 0.17) + i) * 0.3;
      const x = 260 + i * 80;
      c.fillStyle = "#6C8AA8";
      c.fillText(l, x + 8, 50);
      c.fillStyle = "#16324D";
      c.fillRect(x, 58, 36, 120);
      c.fillStyle = i === 1 ? "#36C5F0" : "#36C5F0";
      c.fillRect(x, 58 + 120 * (1 - v), 36, 120 * v);
    });
    // trend
    hist.current.shift();
    hist.current.push(0.5 + Math.sin(t * 0.7) * 0.22 + Math.sin(t * 2.3) * 0.06);
    c.fillStyle = "#0E1A27";
    c.fillRect(10, 200, w - 20, 110);
    c.strokeStyle = "#1D3247";
    c.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      c.beginPath();
      c.moveTo(10, 200 + i * 27);
      c.lineTo(w - 10, 200 + i * 27);
      c.stroke();
    }
    c.strokeStyle = "#36C5F0";
    c.lineWidth = 2;
    c.beginPath();
    hist.current.forEach((v, i) => {
      const x = 10 + (i / 79) * (w - 20);
      const y = 300 - v * 90;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
    tex.needsUpdate = true;
  };

  useEffect(() => {
    draw(2.4);
    return () => res.tex.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, dt) => {
    if (still) return;
    acc.current += dt;
    if (acc.current < (lite ? 0.5 : 0.2)) return;
    acc.current = 0;
    draw(state.clock.elapsedTime);
  });

  return res.tex;
}

/** Operator panel (HMI) with live process mimic and trend. */
export function HmiPanel() {
  const m = useMaterials();
  const { lite, still } = useBackdropMotion();
  const tex = useHmiScreen(lite, still);
  const screen = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);

  return (
    <group>
      <RoundedBox args={[2.0, 1.4, 0.1]} radius={0.04} smoothness={3} position={[0, 0, 0.05]} material={m.darkGraphite} />
      <Box material={m.plcHousing} size={[1.85, 1.25, 0.35]} position={[0, 0, -0.18]} />
      <mesh material={screen} position={[0, 0.02, 0.102]}>
        <planeGeometry args={[1.72, 1.075]} />
      </mesh>
      {/* status LED + mounting clamps */}
      <LedBank positions={[[0.88, -0.63, 0.105]]} pattern={() => 1} />
      {[-0.7, 0.7].map((x) => (
        <Box key={x} material={m.aluminium} size={[0.12, 0.06, 0.12]} position={[x, 0.65, -0.32]} />
      ))}
      {/* 24 V connector + Ethernet */}
      <Box material={m.peGreenYellow} size={[0.12, 0.08, 0.06]} position={[-0.6, -0.55, -0.38]} />
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.025}
        points={[
          [0.4, -0.55, -0.36],
          [0.5, -0.9, -0.45],
          [1.2, -1.1, -0.6],
          [2.0, -0.9, -1.0],
        ]}
      />
    </group>
  );
}

/**
 * Multi-axis servo drive line-up (book format): line module + three
 * double-axis motor modules. Seven-segment status, DC-link busbar cover on
 * top and DESINA-coloured cables (orange power, green signal).
 */
export function ServoDriveRack() {
  const m = useMaterials();
  const clock = useClock();
  const segRef = useRef<THREE.Mesh>(null);
  const modules = [0.42, 0.28, 0.28, 0.28];
  let x = -0.65;

  const fins = useMemo(() => {
    const g = new THREE.BoxGeometry(0.015, 0.05, 0.5);
    const t: number[][] = [];
    for (let i = 0; i < 26; i++) t.push([-0.62 + i * 0.05, -0.92, -0.05]);
    return { g, t };
  }, []);

  useFrame((state) => {
    if (segRef.current) segRef.current.visible = Math.sin(clock(state) * 1.2) > -0.8;
  });

  return (
    <group>
      <Box material={m.galvanized} size={[1.7, 2.0, 0.03]} position={[0, 0, -0.42]} />
      <StaticInstances geometry={fins.g} material={m.aluminium} transforms={fins.t} />
      {modules.map((w, i) => {
        const cx = x + w / 2;
        x += w + 0.01;
        return (
          <group key={i} position={[cx, 0, 0]}>
            <Box material={m.servoBlack} size={[w, 1.75, 0.8]} position={[0, 0, -0.02]} />
            <Box material={m.plcHousing} size={[w - 0.02, 1.3, 0.01]} position={[0, -0.05, 0.385]} />
            {/* DC-link cover */}
            <Box material={m.darkGraphite} size={[w, 0.12, 0.5]} position={[0, 0.93, -0.05]} />
            {/* 7-seg display window */}
            <mesh userData={DYN} ref={i === 0 ? segRef : undefined} material={m.ledGreen} position={[0, 0.55, 0.392]}>
              <boxGeometry args={[w * 0.5, 0.07, 0.004]} />
            </mesh>
            {/* motor connector + orange power cable */}
            {i > 0 && (
              <>
                <Box material={m.cablePower} size={[0.12, 0.14, 0.12]} position={[0, -0.72, 0.42]} />
                <DataCable
                  material={m.cablePower}
                  radius={0.04}
                  points={[
                    [0, -0.8, 0.45],
                    [0.05 * i, -1.3, 0.6],
                    [0.2 * i, -1.8, 0.4],
                    [0.5 * i, -2.3, -0.2],
                  ]}
                />
                <DataCable
                  material={m.profinetGreen}
                  pulseMaterial={m.pulseGreen}
                  radius={0.018}
                  points={[
                    [0.06, 0.25, 0.4],
                    [0.12, 0.6, 0.6],
                    [0.3 + i * 0.05, 1.3, 0.5],
                    [0.2 + i * 0.25, 1.8, 0.1],
                  ]}
                />
              </>
            )}
          </group>
        );
      })}
      <LedBank
        positions={[[-0.75, 0.4, 0.392], [-0.68, 0.4, 0.392], [-0.31, 0.4, 0.392], [-0.02, 0.4, 0.392], [0.27, 0.4, 0.392]]}
        size={[0.03, 0.02, 0.006]}
        colors={["#20262C", "#36F59A", "#FFD23A"]}
        pattern={(t, i) => (i === 1 ? (Math.sin(t * 3) > 0 ? 2 : 1) : 1)}
        interval={0.15}
      />
      <Cyl material={m.blackOxide} r={0.03} h={0.04} axis="z" position={[-0.55, -0.6, 0.4]} seg={8} />
    </group>
  );
}
