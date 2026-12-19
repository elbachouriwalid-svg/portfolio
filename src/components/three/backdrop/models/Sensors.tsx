"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { useBackdropMotion } from "../motion";
import { Box, Cyl, DataCable, LedBank, makeCanvasTexture, useClock, DYN } from "../parts";
import { spurGear } from "./GearTrain";

/* ════════════════════════════════════════════════════════════════
   SENSORS & INSTRUMENTATION (generic)
════════════════════════════════════════════════════════════════ */

/** M-threaded cylindrical sensor body (lathe profile with thread ridges). */
function threadedBody(radius: number, length: number, pitch: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  const n = Math.floor(length / pitch);
  for (let i = 0; i < n; i++) {
    pts.push(new THREE.Vector2(radius * 0.93, i * pitch));
    pts.push(new THREE.Vector2(radius, i * pitch + pitch * 0.5));
  }
  pts.push(new THREE.Vector2(radius * 0.93, length));
  pts.push(new THREE.Vector2(0, length));
  return new THREE.LatheGeometry(pts, 28);
}

/**
 * Inductive proximity sensor (M18, flush) counting the teeth of a turning
 * target wheel: its yellow output LED lights exactly when a tooth is in
 * front of the sensing face — plus a diffuse photoelectric sensor whose
 * beam is reflected by the same wheel.
 */
export function SensorStation({ speed = 0.5 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const wheel = useRef<THREE.Mesh>(null);
  const Z = 12;
  const MODULE = 0.14;
  const wheelGeo = useMemo(() => spurGear(Z, MODULE, 0.25, 0.15, 4), []);
  const bodyGeo = useMemo(() => threadedBody(0.15, 0.95, 0.05), []);
  useEffect(() => () => { wheelGeo.dispose(); bodyGeo.dispose(); }, [wheelGeo, bodyGeo]);

  /* tooth in front of the sensor (sensor axis at angle 0, i.e. +X side) */
  const toothAtSensor = (t: number) => {
    const a = (((-t * speed) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const step = (Math.PI * 2) / Z;
    const local = ((a % step) + step) % step;
    return local > step * 0.12 && local < step * 0.46; // tip zone of the tooth profile
  };

  useFrame((state) => {
    if (wheel.current) wheel.current.rotation.z = clock(state) * speed;
  });

  const rTip = (Z * MODULE) / 2 + MODULE;

  return (
    <group>
      {/* target wheel on its shaft */}
      <mesh userData={DYN} ref={wheel} geometry={wheelGeo} material={m.steel} />
      <Cyl material={m.chrome} r={0.15} h={1.3} axis="z" position={[0, 0, -0.3]} seg={20} />
      {/* mounting bracket */}
      <Box material={m.galvanized} size={[0.06, 0.6, 0.5]} position={[rTip + 0.55, 0, 0]} />

      {/* inductive sensor pointing at the teeth (along −X) */}
      <group position={[rTip + 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh geometry={bodyGeo} material={m.chrome} position={[0, -0.95 - 0.08, 0]} />
        <Cyl material={m.blackOxide} r={0.145} h={0.04} position={[0, -0.02, 0]} seg={28} />
        {/* lock nuts */}
        {[-0.35, -0.6].map((y) => (
          <Cyl key={y} material={m.steel} r={0.22} h={0.07} position={[0, y, 0]} seg={6} />
        ))}
        {/* LED ring at the cable end */}
        <Cyl material={m.servoBlack} r={0.14} h={0.12} position={[0, -1.1, 0]} seg={24} />
      </group>
      <LedBank
        positions={[[rTip + 1.18, 0.12, 0.05], [rTip + 1.18, -0.12, 0.05], [rTip + 1.18, 0, 0.13]]}
        size={[0.04, 0.05, 0.04]}
        colors={["#20262C", "#FFD23A", "#36F59A"]}
        pattern={(t, i) => (i === 2 ? 2 : toothAtSensor(t) ? 1 : 0)}
        interval={0.02}
      />
      <DataCable
        material={m.wireBlack}
        radius={0.035}
        points={[
          [rTip + 1.25, 0, 0],
          [rTip + 1.6, 0.1, 0.1],
          [rTip + 1.9, 0.6, 0.0],
          [rTip + 2.2, 1.3, -0.4],
        ]}
      />

      {/* diffuse photoelectric sensor above the wheel (pointing down) */}
      <group position={[0, rTip + 0.55, 0.0]}>
        <RoundedBox args={[0.32, 0.5, 0.2]} radius={0.03} smoothness={2} material={m.servoBlack} />
        <Box material={m.ledRed} size={[0.12, 0.012, 0.1]} position={[0, -0.255, 0]} />
        <LedBank
          positions={[[-0.08, 0.2, 0.101], [0.08, 0.2, 0.101]]}
          size={[0.035, 0.025, 0.006]}
          colors={["#20262C", "#FFD23A", "#36F59A"]}
          pattern={(t, i) => (i === 1 ? 2 : toothAtSensor(t + Math.PI / 2 / speed) ? 1 : 0)}
          interval={0.02}
        />
        <DataCable
          material={m.wireBlack}
          radius={0.03}
          points={[
            [0, 0.25, 0],
            [0, 0.6, 0.05],
            [0.4, 0.9, 0.1],
            [1.2, 1.0, -0.3],
          ]}
        />
      </group>
      <mesh material={m.beam} position={[0, rTip + 0.15, 0]}>
        <cylinderGeometry args={[0.02, 0.05, 0.55, 8, 1, true]} />
      </mesh>
    </group>
  );
}

/* ── LCD of the pressure transmitter (value changes slowly) ── */
function useGaugeLcd(still: boolean) {
  const res = useMemo(() => makeCanvasTexture(128, 64, () => {}), []);
  const acc = useRef(99);
  const draw = (v: number) => {
    const c = res.ctx;
    c.fillStyle = "#B9D3A6";
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#1C2A18";
    c.font = "bold 30px monospace";
    c.fillText(v.toFixed(2), 10, 40);
    c.font = "bold 13px monospace";
    c.fillText("bar", 92, 56);
    res.tex.needsUpdate = true;
  };
  useEffect(() => {
    draw(6.02);
    return () => res.tex.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((state, dt) => {
    if (still) return;
    acc.current += dt;
    if (acc.current < 0.8) return;
    acc.current = 0;
    const t = state.clock.elapsedTime;
    draw(6 + Math.sin(t * 0.21) * 0.18 + Math.sin(t * 1.3) * 0.03);
  });
  return res.tex;
}

/**
 * Process pipe line with instrumentation: pressure transmitter (LCD),
 * temperature sensor in a thermowell with connection head, inline
 * electromagnetic flow meter between flanges, and a guided-wave level
 * probe on a stub.
 */
export function ProcessInstruments() {
  const m = useMaterials();
  const { still } = useBackdropMotion();
  const lcd = useGaugeLcd(still);
  const lcdMat = useMemo(() => new THREE.MeshBasicMaterial({ map: lcd, toneMapped: false }), [lcd]);
  const bolts = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);

  return (
    <group>
      {/* pipe */}
      <Cyl material={m.steel} r={0.2} h={5.2} axis="x" seg={28} />
      {/* flow meter between two flanges */}
      <group position={[0.9, 0, 0]}>
        {[-0.42, 0.42].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Cyl material={m.steelLathe} r={0.45} h={0.08} axis="x" seg={32} />
            {bolts.map((a) => (
              <Cyl key={a} material={m.blackOxide} r={0.03} h={0.16} axis="x" position={[0, Math.cos(a) * 0.36, Math.sin(a) * 0.36]} seg={6} />
            ))}
          </group>
        ))}
        <Cyl material={m.motorPaint} r={0.38} h={0.76} axis="x" seg={32} />
        <Cyl material={m.aluminium} r={0.08} h={0.32} position={[0, 0.5, 0]} seg={16} />
        <RoundedBox args={[0.46, 0.34, 0.46]} radius={0.06} smoothness={2} position={[0, 0.8, 0]} material={m.aluminium} />
        <Cyl material={m.polycarbonate} r={0.15} h={0.02} axis="z" position={[0, 0.82, 0.235]} seg={24} />
        <mesh material={lcdMat} position={[0, 0.82, 0.232]}>
          <planeGeometry args={[0.2, 0.1]} />
        </mesh>
      </group>
      {/* pressure transmitter */}
      <group position={[-0.9, 0.2, 0]}>
        <Cyl material={m.steel} r={0.07} h={0.2} position={[0, 0.1, 0]} seg={12} />
        <Cyl material={m.steel} r={0.11} h={0.08} position={[0, 0.22, 0]} seg={6} />
        <Cyl material={m.steel} r={0.12} h={0.4} position={[0, 0.46, 0]} seg={24} />
        <Cyl material={m.aluminium} r={0.22} h={0.2} axis="z" position={[0, 0.82, 0]} seg={32} />
        <mesh material={lcdMat} position={[0, 0.82, 0.102]}>
          <planeGeometry args={[0.2, 0.1]} />
        </mesh>
        <Cyl material={m.plcFront} r={0.05} h={0.12} axis="x" position={[0.26, 0.82, 0]} seg={12} />
      </group>
      {/* temperature sensor + connection head */}
      <group position={[-1.8, 0.2, 0]}>
        <Cyl material={m.steel} r={0.05} h={0.5} position={[0, 0.2, 0]} seg={12} />
        <Cyl material={m.steel} r={0.09} h={0.06} position={[0, 0.1, 0]} seg={6} />
        <Cyl material={m.aluminium} r={0.16} h={0.22} position={[0, 0.56, 0]} seg={24} />
        <mesh material={m.aluminium} position={[0, 0.67, 0]} scale={[1, 0.4, 1]}>
          <sphereGeometry args={[0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <Cyl material={m.plcFront} r={0.05} h={0.14} axis="x" position={[0.2, 0.52, 0]} seg={12} />
      </group>
      {/* level probe on a vertical stub */}
      <group position={[2.0, 0, 0]}>
        <Cyl material={m.steel} r={0.12} h={0.5} position={[0, -0.35, 0]} seg={20} />
        <Cyl material={m.steelLathe} r={0.22} h={0.05} position={[0, -0.6, 0]} seg={24} />
        <Cyl material={m.chrome} r={0.02} h={1.4} position={[0, -1.3, 0]} seg={8} />
      </group>
      <DataCable
        material={m.wireBlack}
        radius={0.025}
        points={[
          [-0.6, 1.02, 0],
          [-0.3, 1.3, 0.1],
          [0.3, 1.5, 0.2],
          [1.4, 1.6, -0.2],
        ]}
      />
      <DataCable
        material={m.wireBlack}
        radius={0.025}
        points={[
          [-1.58, 0.72, 0],
          [-1.4, 1.0, 0.1],
          [-1.1, 1.4, 0.2],
          [-0.5, 1.75, -0.2],
        ]}
      />
    </group>
  );
}
