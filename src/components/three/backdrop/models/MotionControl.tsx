"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { axisPosition, useBackdropMotion } from "../motion";
import { Box, Cyl, DataCable, LedBank, StaticInstances, makeCanvasTexture, useClock, DYN } from "../parts";
import { spurGear } from "./GearTrain";

/* ════════════════════════════════════════════════════════════════
   SERVO SYSTEMS & MOTION CONTROL (generic)
════════════════════════════════════════════════════════════════ */

/** Internal (ring) gear: annulus whose hole is a tooth profile. */
function ringGear(z: number, mod: number, width: number, outer: number) {
  const rp = (mod * z) / 2;
  const rTip = rp - mod; // internal teeth point inwards
  const rRoot = rp + 1.25 * mod;
  const step = (Math.PI * 2) / z;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  for (let i = 0; i < z; i++) {
    const a = i * step;
    const p = (r: number, ang: number) => [Math.cos(ang) * r, Math.sin(ang) * r] as const;
    [p(rRoot, a), p(rp, a + step * 0.12), p(rTip, a + step * 0.2), p(rTip, a + step * 0.38), p(rp, a + step * 0.46), p(rRoot, a + step * 0.58)].forEach(
      ([x, y], k) => (i === 0 && k === 0 ? hole.moveTo(x, y) : hole.lineTo(x, y))
    );
  }
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 48 });
  geo.translate(0, 0, -width / 2);
  geo.computeVertexNormals();
  return geo;
}

/* Planetary stage: Zr = Zs + 2·Zp (fixed ring). Carrier speed ωc = ωs·Zs/(Zs+Zr). */
const MOD = 0.075;
const ZS = 12;
const ZP = 15;
const ZR = ZS + 2 * ZP; // 42
const R_ORBIT = ((ZS + ZP) * MOD) / 2;
const STEP_S = (Math.PI * 2) / ZS;
const STEP_P = (Math.PI * 2) / ZP;
const STEP_R = (Math.PI * 2) / ZR;

/**
 * Planetary gearbox cut-away: sun (input), three planets on a carrier
 * (output), fixed internal ring gear. All speeds follow the Willis equation
 * so the teeth stay in mesh.
 */
export function PlanetaryGearbox({ speed = 0.9 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const sun = useRef<THREE.Mesh>(null);
  const carrier = useRef<THREE.Group>(null);
  const planets = useRef<(THREE.Mesh | null)[]>([]);

  const geo = useMemo(
    () => ({
      sun: spurGear(ZS, MOD, 0.3, 0.12),
      planet: spurGear(ZP, MOD, 0.28, 0.08),
      ring: ringGear(ZR, MOD, 0.3, ((ZR * MOD) / 2) + 0.3),
    }),
    []
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  useFrame((state) => {
    const t = clock(state);
    const ws = speed;
    const wc = (ws * ZS) / (ZS + ZR);
    const aS = ws * t;
    const aC = wc * t;
    // planet absolute spin: ωp = ωc − (ωs − ωc)·Zs/Zp
    const aP = aC - (aS - aC) * (ZS / ZP);
    // phases chosen so every planet meets a sun tooth with a gap, and the ring with a tooth
    if (sun.current) sun.current.rotation.z = aS - 0.29 * STEP_S;
    if (carrier.current) carrier.current.rotation.z = aC;
    planets.current.forEach((p, i) => {
      // inside the rotating carrier frame
      if (p) p.rotation.z = aP - aC + (i / 3) * Math.PI * 2 + Math.PI - 0.79 * STEP_P;
    });
  });

  return (
    <group>
      {/* fixed ring gear (housing) */}
      <mesh geometry={geo.ring} material={m.gearboxPaint} rotation={[0, 0, -0.79 * STEP_R]} />
      <Cyl material={m.steelLathe} r={1.68} h={0.06} axis="z" position={[0, 0, -0.2]} seg={64} />
      {/* sun + input shaft */}
      <mesh userData={DYN} ref={sun} geometry={geo.sun} material={m.steel} />
      <Cyl material={m.chrome} r={0.12} h={1.4} axis="z" position={[0, 0, 0.55]} seg={20} />
      {/* carrier with planets */}
      <group userData={DYN} ref={carrier}>
        <Cyl material={m.blackOxide} r={R_ORBIT + 0.22} h={0.05} axis="z" position={[0, 0, -0.19]} seg={48} />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * R_ORBIT, Math.sin(a) * R_ORBIT, 0]}>
              <mesh userData={DYN} ref={(el) => { planets.current[i] = el; }} geometry={geo.planet} material={m.steelLathe} />
              <Cyl material={m.chrome} r={0.07} h={0.42} axis="z" position={[0, 0, -0.05]} seg={12} />
            </group>
          );
        })}
        {/* output shaft (on the carrier) */}
        <Cyl material={m.steel} r={0.22} h={0.6} axis="z" position={[0, 0, -0.5]} seg={24} />
      </group>
    </group>
  );
}

/**
 * Servo motor (square flange, encoder cap, angled power + signal connectors)
 * coupled to an in-line planetary gearbox with output flange. Output turns
 * slower than the motor, by the stage ratio (1 + Zr/Zs = 4.5).
 */
export function ServoAxis({ speed = 1.2 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const motorShaft = useRef<THREE.Group>(null);
  const output = useRef<THREE.Group>(null);

  const fins = useMemo(() => {
    const g = new THREE.BoxGeometry(0.62, 0.02, 0.03);
    const t: number[][] = [];
    for (let i = 0; i < 12; i++) t.push([-0.15 + i * 0.1, 0.31, 0, 0, Math.PI / 2, 0]);
    return { g, t };
  }, []);

  useFrame((state) => {
    const t = clock(state);
    if (motorShaft.current) motorShaft.current.rotation.x = t * speed;
    if (output.current) output.current.rotation.x = (t * speed) / (1 + ZR / ZS);
  });

  return (
    <group>
      {/* encoder cap */}
      <RoundedBox args={[0.32, 0.56, 0.56]} radius={0.05} smoothness={3} position={[-1.05, 0, 0]} material={m.servoBlack} />
      {/* motor body */}
      <RoundedBox args={[1.3, 0.62, 0.62]} radius={0.06} smoothness={3} position={[-0.25, 0, 0]} material={m.servoBlack} />
      <StaticInstances geometry={fins.g} material={m.servoBlack} transforms={fins.t} />
      {/* rating plate */}
      <Box material={m.aluminium} size={[0.36, 0.005, 0.22]} position={[-0.3, -0.313, 0]} />
      {/* square flange */}
      <Box material={m.servoBlack} size={[0.12, 0.74, 0.74]} position={[0.46, 0, 0]} />
      {/* angled connectors: power (orange) + signal (green) */}
      <group position={[-0.65, 0.42, 0]}>
        <Cyl material={m.blackOxide} r={0.09} h={0.16} position={[0, 0, 0.1]} seg={16} />
        <Cyl material={m.chrome} r={0.08} h={0.12} axis="x" position={[-0.1, 0.07, 0.1]} seg={16} />
        <Cyl material={m.blackOxide} r={0.07} h={0.12} position={[0.2, 0, -0.14]} seg={16} />
        <Cyl material={m.chrome} r={0.06} h={0.1} axis="x" position={[0.12, 0.06, -0.14]} seg={16} />
      </group>
      <DataCable
        material={m.cablePower}
        radius={0.055}
        points={[
          [-0.82, 0.49, 0.1],
          [-1.3, 0.6, 0.25],
          [-1.8, 1.1, 0.4],
          [-2.4, 1.3, 0.1],
        ]}
      />
      <DataCable
        material={m.profinetGreen}
        pulseMaterial={m.pulseGreen}
        radius={0.035}
        speed={-0.2}
        points={[
          [-0.5, 0.48, -0.14],
          [-0.9, 0.75, -0.35],
          [-1.6, 0.95, -0.5],
          [-2.3, 0.85, -0.7],
        ]}
      />
      <group userData={DYN} ref={motorShaft} position={[0.55, 0, 0]}>
        <Cyl material={m.chrome} r={0.06} h={0.1} axis="x" position={[0.03, 0, 0]} seg={12} />
      </group>

      {/* planetary gearbox: housing + output flange */}
      <Cyl material={m.aluminium} r={0.36} r2={0.33} h={0.7} axis="x" position={[0.9, 0, 0]} seg={36} />
      <Cyl material={m.gearboxPaint} r={0.38} h={0.08} axis="x" position={[0.6, 0, 0]} seg={36} />
      <Cyl material={m.servoBlack} r={0.34} h={0.06} axis="x" position={[1.28, 0, 0]} seg={36} />
      <group userData={DYN} ref={output} position={[1.36, 0, 0]}>
        <Cyl material={m.steel} r={0.26} h={0.08} axis="x" seg={36} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <Cyl key={i} material={m.blackOxide} r={0.025} h={0.02} axis="x" position={[0.05, Math.cos(a) * 0.18, Math.sin(a) * 0.18]} seg={8} />;
        })}
        <Cyl material={m.chrome} r={0.06} h={0.05} axis="x" position={[0.05, 0, 0]} seg={12} />
      </group>
    </group>
  );
}

/**
 * Shafted optical rotary encoder with synchro flange, M12 connector, and a
 * transparent window onto its code disc (incremental tracks + index mark).
 * Shown driven through a bellows-type coupling.
 */
export function RotaryEncoder({ speed = 0.7 }: { speed?: number }) {
  const m = useMaterials();
  const clock = useClock();
  const disc = useRef<THREE.Group>(null);
  const discMat = useMemo(() => {
    const { tex } = makeCanvasTexture(256, 256, (c, w) => {
      c.clearRect(0, 0, w, w);
      c.translate(w / 2, w / 2);
      // outer incremental track
      for (let i = 0; i < 120; i++) {
        c.rotate((Math.PI * 2) / 120);
        c.fillStyle = "rgba(220,230,240,0.95)";
        c.fillRect(100, -1.6, 22, 3.2);
      }
      // quadrature track
      for (let i = 0; i < 60; i++) {
        c.rotate((Math.PI * 2) / 60);
        c.fillStyle = "rgba(190,205,220,0.85)";
        c.fillRect(72, -2.6, 18, 5.2);
      }
      // index mark
      c.fillStyle = "#36C5F0";
      c.fillRect(48, -4, 16, 8);
    });
    return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  }, []);

  useFrame((state) => {
    if (disc.current) disc.current.rotation.x = clock(state) * speed;
  });

  return (
    <group>
      {/* housing */}
      <Cyl material={m.aluminium} r={0.42} h={0.6} axis="x" position={[-0.1, 0, 0]} seg={40} />
      <Cyl material={m.servoBlack} r={0.43} h={0.1} axis="x" position={[-0.42, 0, 0]} seg={40} />
      {/* synchro flange */}
      <Cyl material={m.steelLathe} r={0.5} h={0.06} axis="x" position={[0.22, 0, 0]} seg={40} />
      <Cyl material={m.steel} r={0.3} h={0.08} axis="x" position={[0.28, 0, 0]} seg={32} />
      {/* glass window + code disc (artistic cut-away) */}
      <Cyl material={m.polycarbonate} r={0.425} h={0.16} axis="x" position={[-0.05, 0, 0]} seg={40} />
      <group userData={DYN} ref={disc} position={[-0.05, 0, 0]}>
        <mesh material={discMat} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.4, 48]} />
        </mesh>
      </group>
      {/* radial M12 connector */}
      <Cyl material={m.chrome} r={0.08} h={0.18} position={[-0.25, 0.48, 0]} seg={16} />
      <Cyl material={m.servoBlack} r={0.07} h={0.18} position={[-0.25, 0.65, 0]} seg={16} />
      <DataCable
        material={m.servoBlack}
        radius={0.035}
        points={[
          [-0.25, 0.74, 0],
          [-0.3, 1.1, 0.1],
          [-0.8, 1.35, 0.3],
          [-1.6, 1.3, 0.1],
        ]}
      />
      {/* shaft + bellows coupling + driving shaft */}
      <SpinningShaft speed={speed} />
    </group>
  );
}

function SpinningShaft({ speed }: { speed: number }) {
  const m = useMaterials();
  const clock = useClock();
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (g.current) g.current.rotation.x = clock(state) * speed;
  });
  return (
    <group userData={DYN} ref={g}>
      <Cyl material={m.chrome} r={0.05} h={0.5} axis="x" position={[0.55, 0, 0]} seg={12} />
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} material={m.steel} position={[0.82 + i * 0.045, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.12, 0.025, 8, 24]} />
        </mesh>
      ))}
      <Cyl material={m.aluminium} r={0.14} h={0.1} axis="x" position={[0.78, 0, 0]} seg={20} />
      <Cyl material={m.aluminium} r={0.14} h={0.1} axis="x" position={[1.1, 0, 0]} seg={20} />
      <Cyl material={m.steel} r={0.08} h={0.9} axis="x" position={[1.55, 0, 0]} seg={16} />
    </group>
  );
}

/**
 * Belt-driven linear axis: aluminium profile, two profile rails with
 * recirculating-ball carriages, servo motor at the drive end, and an energy
 * chain whose loop follows the carriage (the bend always sits half-way
 * between the fixed point and the carriage — as in reality).
 */
export function LinearAxis() {
  const m = useMaterials();
  const clock = useClock();
  const { lite } = useBackdropMotion();
  const carriage = useRef<THREE.Group>(null);
  const chain = useRef<THREE.InstancedMesh>(null);

  const L = 4.2;
  const TRAVEL = 1.35;
  const LINK = 0.09;
  const LINKS = lite ? 0 : 34;
  const FIX_X = 0.0;
  const R_BEND = 0.2;
  const CHAIN_Y = -0.05;
  const CHAIN_Z = 0.62;

  const linkGeo = useMemo(() => new THREE.BoxGeometry(LINK * 0.92, 0.1, 0.16), []);
  useEffect(() => () => linkGeo.dispose(), [linkGeo]);
  const o = useMemo(() => new THREE.Object3D(), []);

  const placeChain = (cx: number) => {
    const mesh = chain.current;
    if (!mesh) return;
    // lower run: from FIX_X towards the bend, bend (radius R), upper run back to carriage.
    // total length = lower run + half-turn + upper run  →  bend half-way between fix point and carriage
    const bendX = (FIX_X + cx + LINKS * LINK - Math.PI * R_BEND) / 2;
    const lower = Math.max(bendX - FIX_X, 0);
    const arc = Math.PI * R_BEND;
    for (let i = 0; i < LINKS; i++) {
      const s = i * LINK;
      let x: number;
      let y: number;
      let rz: number;
      if (s < lower) {
        x = FIX_X + s;
        y = 0;
        rz = 0;
      } else if (s < lower + arc) {
        const a = (s - lower) / R_BEND;
        x = bendX + Math.sin(a) * R_BEND;
        y = R_BEND - Math.cos(a) * R_BEND;
        rz = a;
      } else {
        x = bendX - (s - lower - arc);
        y = 2 * R_BEND;
        rz = Math.PI;
      }
      o.position.set(x, CHAIN_Y + y, CHAIN_Z);
      o.rotation.set(0, 0, rz);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    placeChain(axisPosition(2.4) * TRAVEL);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [LINKS]);

  useFrame((state) => {
    const x = axisPosition(clock(state)) * TRAVEL;
    if (carriage.current) carriage.current.position.x = x;
    placeChain(x);
  });

  return (
    <group>
      {/* base profile with T-slots */}
      <Box material={m.aluminium} size={[L, 0.3, 0.9]} position={[0, -0.35, 0]} />
      {[-0.25, 0.25].map((z) => (
        <Box key={z} material={m.darkGraphite} size={[L, 0.03, 0.06]} position={[0, -0.2, z]} />
      ))}
      {/* profile rails */}
      {[-0.3, 0.3].map((z) => (
        <Box key={z} material={m.steel} size={[L - 0.2, 0.08, 0.1]} position={[0, -0.16, z]} />
      ))}
      {/* end blocks + motor */}
      <Box material={m.graphite} size={[0.3, 0.5, 0.95]} position={[L / 2 + 0.1, -0.2, 0]} />
      <Box material={m.graphite} size={[0.3, 0.5, 0.95]} position={[-L / 2 - 0.1, -0.2, 0]} />
      <group position={[L / 2 + 0.6, -0.2, 0]}>
        <RoundedBox args={[0.8, 0.42, 0.42]} radius={0.04} smoothness={2} material={m.servoBlack} />
        <Box material={m.cablePower} size={[0.12, 0.1, 0.12]} position={[0.1, 0.26, 0]} />
      </group>
      {/* toothed belt (upper run) */}
      <Box material={m.rubber} size={[L, 0.02, 0.2]} position={[0, -0.05, 0]} />
      {/* carriage */}
      <group userData={DYN} ref={carriage}>
        {[-0.3, 0.3].map((z) =>
          [-0.22, 0.22].map((x) => <Box key={`${x}${z}`} material={m.blackOxide} size={[0.34, 0.12, 0.18]} position={[x, -0.08, z]} />)
        )}
        <Box material={m.aluminium} size={[0.95, 0.08, 0.95]} position={[0, 0.02, 0]} />
        <Box material={m.robotPaint} size={[0.5, 0.25, 0.4]} position={[0, 0.18, 0]} />
        {/* chain end bracket */}
        <Box material={m.aluminium} size={[0.08, 0.5, 0.2]} position={[0, 0.1, CHAIN_Z - 0.12]} />
      </group>
      {/* energy chain (cable carrier) */}
      {LINKS > 0 && <instancedMesh userData={DYN} ref={chain} args={[linkGeo, m.polyamide, LINKS]} frustumCulled={false} />}
      {/* chain guide trough */}
      <Box material={m.galvanized} size={[L * 0.55, 0.02, 0.24]} position={[L * 0.27, CHAIN_Y - 0.06, CHAIN_Z]} />
      <LedBank positions={[[L / 2 + 0.26, -0.05, 0.476]]} pattern={() => 1} />
      <Cyl material={m.chrome} r={0.04} h={0.12} axis="z" position={[-L / 2 + 0.2, -0.05, 0.36]} seg={12} />
    </group>
  );
}
