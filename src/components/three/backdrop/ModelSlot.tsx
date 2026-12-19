"use client";
import { Component, Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { MODEL_SOURCES } from "./models.config";
import type { ModelId } from "./compositions";
import { Static } from "./parts";

/** Falls back to the procedural model if a configured GLB fails to load. */
class SlotBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("[IndustrialBackdrop] GLB failed to load, using procedural model.", err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GlbModel({ url, fit, rotation }: { url: string; fit: number; rotation?: [number, number, number] }) {
  // draco + meshopt decoders enabled — compressed files load transparently
  const { scene } = useGLTF(url, true, true);
  const object = useMemo(() => {
    const clone = scene.clone(true);
    if (rotation) clone.rotation.set(...rotation);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = fit / Math.max(size.x, size.y, size.z, 1e-6);
    const wrap = new THREE.Group();
    clone.position.sub(center);
    wrap.add(clone);
    wrap.scale.setScalar(s);
    return wrap;
  }, [scene, fit, rotation]);
  return <primitive object={object} />;
}

/**
 * Renders the manufacturer GLB configured for `id` (if any), otherwise the
 * procedural model passed as children.
 */
export function ModelSlot({ id, children }: { id: ModelId; children: ReactNode }) {
  const src = MODEL_SOURCES[id];
  // procedural models: static parts are merged into one mesh per material (see parts.tsx)
  if (!src.glb) return <Static>{children}</Static>;
  return (
    <SlotBoundary fallback={children}>
      <Suspense fallback={children}>
        <GlbModel url={src.glb} fit={src.fit} rotation={src.rotation} />
      </Suspense>
    </SlotBoundary>
  );
}
