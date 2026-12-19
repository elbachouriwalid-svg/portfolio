"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "../materials";
import { DYN } from "../parts";
import { PROCESS_SPEED, STILL_TIME, strokePosition, useBackdropMotion } from "../motion";

/** Rounded-square aluminium profile with sensor slots (ISO-style pneumatic barrel). */
function profileGeometry(size: number, length: number) {
  const s = size / 2;
  const r = 0.06;
  const slot = 0.035;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  // bottom edge with a sensor slot
  shape.lineTo(-slot, -s);
  shape.lineTo(-slot, -s + slot);
  shape.lineTo(slot, -s + slot);
  shape.lineTo(slot, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, -slot);
  shape.lineTo(s - slot, -slot);
  shape.lineTo(s - slot, slot);
  shape.lineTo(s, slot);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(slot, s);
  shape.lineTo(slot, s - slot);
  shape.lineTo(-slot, s - slot);
  shape.lineTo(-slot, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, slot);
  shape.lineTo(-s + slot, slot);
  shape.lineTo(-s + slot, -slot);
  shape.lineTo(-s, -slot);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2); // extrude axis → local X
  geo.computeVertexNormals();
  return geo;
}

/**
 * Double-acting pneumatic cylinder (profile barrel, end caps, chrome rod,
 * rod-end clevis, push-in fittings with PU hoses). The rod strokes in and out.
 * Axis = local X, rod exits towards +X.
 */
export function PneumaticCylinder({ speed = PROCESS_SPEED }: { speed?: number }) {
  const m = useMaterials();
  const { still } = useBackdropMotion();
  const rod = useRef<THREE.Group>(null);
  const L = 1.5;
  const barrel = useMemo(() => profileGeometry(0.4, L), []);

  const hoses = useMemo(() => {
    const mk = (x: number, bend: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(x, 0.32, 0),
          new THREE.Vector3(x, 0.6, 0),
          new THREE.Vector3(x + bend * 0.4, 0.85, -0.2),
          new THREE.Vector3(x + bend * 1.2, 0.9, -0.6),
        ]),
        20, 0.03, 8, false
      );
    return [mk(-0.68, -1), mk(0.68, -1.6)];
  }, []);

  useFrame((state) => {
    const t = still ? STILL_TIME : state.clock.elapsedTime;
    // smoothed square-ish wave: dwell at both ends like a real actuator
    const s = speed === PROCESS_SPEED ? strokePosition(t) : Math.tanh(Math.sin(t * speed) * 3) * 0.5 + 0.5;
    if (rod.current) rod.current.position.x = s * 0.55;
  });

  return (
    <group>
      <mesh geometry={barrel} material={m.aluminium} />
      {/* end caps */}
      {[-L / 2 - 0.08, L / 2 + 0.08].map((x) => (
        <mesh key={x} material={m.blackOxide} position={[x, 0, 0]}>
          <boxGeometry args={[0.16, 0.44, 0.44]} />
        </mesh>
      ))}
      {/* cap screws */}
      {[-L / 2 - 0.08, L / 2 + 0.08].flatMap((x) =>
        [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => (
          <mesh key={`${x}-${a}-${b}`} material={m.steel} position={[x + Math.sign(x) * 0.085, a * 0.16, b * 0.16]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.02, 8]} />
          </mesh>
        ))
      )}
      {/* fittings */}
      {[-0.68, 0.68].map((x) => (
        <group key={x} position={[x, 0.24, 0]}>
          <mesh material={m.steel}>
            <cylinderGeometry args={[0.045, 0.045, 0.1, 12]} />
          </mesh>
          <mesh material={m.hoseBlue} position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 12]} />
          </mesh>
        </group>
      ))}
      {hoses.map((g, i) => (
        <mesh key={i} geometry={g} material={m.hoseBlue} />
      ))}

      {/* piston rod + clevis */}
      <group userData={DYN} ref={rod}>
        <mesh material={m.chrome} position={[L / 2 + 0.16 + 0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.9, 24]} />
        </mesh>
        <mesh material={m.steel} position={[L / 2 + 0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 6]} />
        </mesh>
        <mesh material={m.blackOxide} position={[L / 2 + 0.86, 0, 0]}>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
        </mesh>
        <mesh material={m.steel} position={[L / 2 + 0.9, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.26, 12]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Tie-rod hydraulic cylinder: round honed barrel, square heads, four tie rods
 * with nuts, chrome rod and hydraulic port blocks. Axis = local X.
 */
export function HydraulicCylinder({ speed = 0.35 }: { speed?: number }) {
  const m = useMaterials();
  const { still } = useBackdropMotion();
  const rod = useRef<THREE.Group>(null);
  const L = 1.7;

  useFrame((state) => {
    const t = still ? STILL_TIME : state.clock.elapsedTime;
    const s = Math.sin(t * speed) * 0.5 + 0.5;
    if (rod.current) rod.current.position.x = s * 0.7;
  });

  return (
    <group>
      <mesh material={m.graphite} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, L, 40]} />
      </mesh>
      {[-L / 2 - 0.1, L / 2 + 0.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={m.blackOxide}>
            <boxGeometry args={[0.22, 0.62, 0.62]} />
          </mesh>
          {/* port block */}
          <mesh material={m.steel} position={[0, 0.36, 0]}>
            <boxGeometry args={[0.12, 0.1, 0.16]} />
          </mesh>
        </group>
      ))}
      {/* tie rods + nuts */}
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => (
        <group key={`${a}${b}`} position={[0, a * 0.23, b * 0.23]}>
          <mesh material={m.steel} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, L + 0.62, 10]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={m.steel} position={[s * (L / 2 + 0.25), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.05, 0.05, 0.06, 6]} />
            </mesh>
          ))}
        </group>
      ))}
      <group userData={DYN} ref={rod}>
        <mesh material={m.chrome} position={[L / 2 + 0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 1.0, 28]} />
        </mesh>
        <mesh material={m.blackOxide} position={[L / 2 + 1.08, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.14, 24]} />
        </mesh>
      </group>
    </group>
  );
}
