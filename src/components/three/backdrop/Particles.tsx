"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useBackdropMotion } from "./motion";

/**
 * GPU-animated dust / spark particles. All motion happens in the vertex
 * shader (one uniform update per frame), so the CPU cost is constant.
 */
const vert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  attribute float aWarm;
  varying float vWarm;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float h = 18.0;
    p.y = mod(p.y + uTime * (0.12 + aSeed * 0.25) + 9.0, h) - 9.0;
    p.x += sin(uTime * 0.25 + aSeed * 40.0) * 0.35;
    p.z += cos(uTime * 0.2 + aSeed * 25.0) * 0.25;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = (14.0 + aSeed * 26.0) * uPixelRatio / -mv.z;
    // anti-flicker: sub-pixel points pop on / off as they cross pixels. Keep a 1.5 px minimum
    // and lower the alpha by the area ratio, so the average brightness stays the same.
    float minSize = 1.5 * uPixelRatio;
    float k = clamp(size / minSize, 0.0, 1.0);
    gl_PointSize = max(size, minSize);
    vWarm = aWarm;
    vAlpha = smoothstep(9.0, 6.0, abs(p.y)) * (0.35 + aSeed * 0.65) * k * k;
  }
`;

const frag = /* glsl */ `
  varying float vWarm;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 warm = vec3(1.0, 0.48, 0.12);   // signal orange
    vec3 cool = vec3(0.35, 0.68, 1.0);   // electric blue
    gl_FragColor = vec4(mix(cool, warm, vWarm), a * vAlpha * 0.55);
  }
`;

export function Particles({ count = 420 }: { count?: number }) {
  const { still } = useBackdropMotion();
  const mat = useRef<THREE.ShaderMaterial>(null);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const warm = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 2] = -Math.random() * 16 + 3;
      seed[i] = Math.random();
      warm[i] = Math.random() < 0.28 ? 1 : 0;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aWarm", new THREE.BufferAttribute(warm, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 } }),
    []
  );

  useFrame((state) => {
    if (!mat.current) return;
    mat.current.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    if (!still) mat.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
