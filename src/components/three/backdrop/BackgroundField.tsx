"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMaterials } from "./materials";
import { useBackdropMotion } from "./motion";
import { inputState } from "./inputState";
import { hash } from "./parts";
import { spurGear } from "./models/GearTrain";

/* ════════════════════════════════════════════════════════════════
   BACKGROUND LAYER — a field of small industrial parts far behind
   the content (hex nuts, washers, small gears, terminal blocks,
   chips, M12 heads, bolts, relays). Each kind is ONE instanced draw
   call; fog + depth of field make them soft and dim, so they add
   depth without drawing the eye.
════════════════════════════════════════════════════════════════ */

interface Kind {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
}

function hexNut() {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    i ? s.lineTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2) : s.moveTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2);
  }
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, 0.1, 0, Math.PI * 2, true);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -0.07);
  return g;
}

export function BackgroundField({ count = 70 }: { count?: number }) {
  const m = useMaterials();
  const { still } = useBackdropMotion();
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const group = useRef<THREE.Group>(null);

  const kinds: Kind[] = useMemo(
    () => [
      { geo: hexNut(), mat: m.steel },
      { geo: new THREE.TorusGeometry(0.16, 0.04, 8, 24), mat: m.steel },
      { geo: spurGear(14, 0.05, 0.1, 0.08), mat: m.steelLathe },
      { geo: new THREE.BoxGeometry(0.1, 0.5, 0.42), mat: m.terminalGrey },
      { geo: new THREE.BoxGeometry(0.4, 0.4, 0.06), mat: m.servoBlack },
      { geo: new THREE.CylinderGeometry(0.09, 0.09, 0.32, 14), mat: m.chrome },
      { geo: new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mat: m.blackOxide },
      { geo: new THREE.BoxGeometry(0.18, 0.5, 0.4), mat: m.safetyYellow },
      { geo: new THREE.BoxGeometry(0.5, 0.32, 0.03), mat: m.pcbGreen },
    ],
    [m]
  );
  useEffect(() => () => kinds.forEach((k) => k.geo.dispose()), [kinds]);

  /* stable pseudo-random distribution in a deep slab behind the content */
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        kind: i % kinds.length,
        x: (hash(i * 1.7) - 0.5) * 34,
        y: (hash(i * 3.1) - 0.5) * 20,
        z: -14 - hash(i * 5.3) * 12,
        rx: hash(i * 7.7) * 6.28,
        ry: hash(i * 9.1) * 6.28,
        sx: (hash(i * 2.3) - 0.5) * 0.35,
        sy: (hash(i * 4.9) - 0.5) * 0.35,
        drift: 0.05 + hash(i * 6.1) * 0.12,
        s: 0.7 + hash(i * 8.3) * 1.1,
      })),
    [count, kinds.length]
  );
  const byKind = useMemo(() => kinds.map((_, k) => items.filter((it) => it.kind === k)), [items, kinds]);
  const o = useMemo(() => new THREE.Object3D(), []);

  const place = (t: number) => {
    byKind.forEach((list, k) => {
      const mesh = refs.current[k];
      if (!mesh) return;
      list.forEach((it, i) => {
        // slow upward drift, wrapped — like dust in a factory light shaft
        const y = ((it.y + t * it.drift + 10) % 20 + 20) % 20 - 10;
        o.position.set(it.x, y, it.z);
        o.rotation.set(it.rx + t * it.sx, it.ry + t * it.sy, 0);
        o.scale.setScalar(it.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };

  useEffect(() => {
    place(2.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byKind]);

  useFrame((state) => {
    if (still) return;
    place(state.clock.elapsedTime);
    // deeper layer = less parallax
    if (group.current) {
      group.current.position.x = -inputState.px * 0.6;
      group.current.position.y = Math.min(inputState.scroll, 4) * 0.9;
    }
  });

  return (
    <group ref={group}>
      {kinds.map((k, i) => (
        <instancedMesh
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          args={[k.geo, k.mat, Math.max(byKind[i].length, 1)]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
