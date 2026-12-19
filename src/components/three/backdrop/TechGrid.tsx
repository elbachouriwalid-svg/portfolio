"use client";
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useBackdropMotion } from "./motion";

/* ════════════════════════════════════════════════════════════════
   TECHNICAL ENVIRONMENT — a perspective blueprint floor (major /
   minor grid + measurement ticks) that fades with distance, with a
   slow scan line sweeping across it. Pure shader, one draw call.
════════════════════════════════════════════════════════════════ */

const vert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uAccent;
  varying vec3 vWorld;

  float grid(vec2 p, float size, float width) {
    vec2 q = p / size;
    vec2 fw = fwidth(q);
    vec2 g = abs(fract(q - 0.5) - 0.5) / fw;
    float line = 1.0 - min(min(g.x, g.y) / width, 1.0);
    // anti-moiré: towards the horizon cells shrink to a few pixels and the lines alias
    // (they "crawl" / shimmer while the camera moves) → fade them out before that happens
    float lod = 1.0 - smoothstep(0.08, 0.3, max(fw.x, fw.y));
    return line * lod;
  }

  void main() {
    vec2 p = vWorld.xz;
    float minor = grid(p, 0.5, 1.0) * 0.35;
    float major = grid(p, 2.5, 1.4);
    // distance fade (towards the horizon and the sides)
    float d = length(vec2(p.x * 0.55, p.y + 4.0));
    float fade = smoothstep(22.0, 4.0, d);
    // scan line moving away from the viewer
    float scanZ = mod(uTime * 1.6, 30.0) - 26.0;
    float scan = exp(-pow((p.y - scanZ) * 1.6, 2.0));
    vec3 col = uColor * (minor + major) + uAccent * scan * (0.35 + major);
    float a = (minor * 0.5 + major * 0.8 + scan * 0.5) * fade;
    gl_FragColor = vec4(col, a * 0.55);
  }
`;

export function TechGrid({ accent }: { accent: string }) {
  const { still } = useBackdropMotion();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#2B4A6B") },
          uAccent: { value: new THREE.Color(accent) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    mat.uniforms.uTime.value = still ? 6 : state.clock.elapsedTime;
    target.set(accent);
    (mat.uniforms.uAccent.value as THREE.Color).lerp(target, 1 - Math.exp(-dt * 2));
  });

  return (
    <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, -6.2, -8]} renderOrder={-1}>
      <planeGeometry args={[60, 40, 1, 1]} />
    </mesh>
  );
}
