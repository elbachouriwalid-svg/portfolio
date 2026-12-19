"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom, DepthOfField, Vignette } from "@react-three/postprocessing";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";

import { MotionContext, type BackdropMotion } from "./motion";
import { useMaterials } from "./materials";
import { LED_MATERIAL } from "./parts";
import { inputState } from "./inputState";
import { type Composition, type ModelId, type RouteScene } from "./compositions";
import { ModelSlot } from "./ModelSlot";
import { Particles } from "./Particles";
import { BackgroundField } from "./BackgroundField";
import { TechGrid } from "./TechGrid";
import { RobotArm } from "./models/RobotArm";
import { BallBearing } from "./models/BallBearing";
import { GearTrain } from "./models/GearTrain";
import { GearMotor } from "./models/GearMotor";
import { PlcRack } from "./models/PlcRack";
import { PneumaticCylinder, HydraulicCylinder } from "./models/Cylinders";
import { RobotTooling, RobotController } from "./models/Robotics";
import { CompactPlc, RemoteIoStation, HmiPanel, ServoDriveRack } from "./models/Automation";
import { SafetyRelays, EmergencyStop, LightCurtain, DoorInterlock } from "./models/Safety";
import { ServoAxis, PlanetaryGearbox, RotaryEncoder, LinearAxis } from "./models/MotionControl";
import { ControlBoard, InverterBoard } from "./models/Electronics";
import { ControlPanel, ElectricalCabinet } from "./models/Electrical";
import { EthernetSwitch, FieldbusGateway } from "./models/Networking";
import { SensorStation, ProcessInstruments } from "./models/Sensors";
import { ValveTerminal, FrlUnit, HydraulicPowerPack } from "./models/Fluid";
import { RollerBearing, ShaftLine } from "./models/Mechanical";
import { CableTray, M12IoBox } from "./models/Infrastructure";

/** The whole library. Each entry is only instantiated when a route composition uses it. */
const LIBRARY: Record<ModelId, () => ReactNode> = {
  robot: () => <RobotArm />,
  tooling: () => <RobotTooling />,
  robotController: () => <RobotController />,
  plc: () => <PlcRack />,
  compactPlc: () => <CompactPlc />,
  remoteIo: () => <RemoteIoStation />,
  hmi: () => <HmiPanel />,
  servoDrives: () => <ServoDriveRack />,
  safetyRelays: () => <SafetyRelays />,
  estop: () => <EmergencyStop />,
  lightCurtain: () => <LightCurtain />,
  doorInterlock: () => <DoorInterlock />,
  servoAxis: () => <ServoAxis />,
  planetary: () => <PlanetaryGearbox />,
  encoder: () => <RotaryEncoder />,
  linearAxis: () => <LinearAxis />,
  controlBoard: () => <ControlBoard />,
  inverterBoard: () => <InverterBoard />,
  controlPanel: () => <ControlPanel />,
  cabinet: () => <ElectricalCabinet />,
  ethSwitch: () => <EthernetSwitch />,
  gateway: () => <FieldbusGateway />,
  sensorStation: () => <SensorStation />,
  instruments: () => <ProcessInstruments />,
  pneumatic: () => <PneumaticCylinder />,
  hydraulic: () => <HydraulicCylinder />,
  valveTerminal: () => <ValveTerminal />,
  frl: () => <FrlUnit />,
  powerPack: () => <HydraulicPowerPack />,
  bearing: () => <BallBearing />,
  bearingShaft: () => <BallBearing withShaft speed={0.45} />,
  rollerBearing: () => <RollerBearing />,
  gears: () => <GearTrain />,
  motor: () => <GearMotor />,
  shaftLine: () => <ShaftLine />,
  cableTray: () => <CableTray />,
  m12Box: () => <M12IoBox />,
};
const MODEL_IDS = Object.keys(LIBRARY) as ModelId[];

/* graphite — must match --color-bg-primary in globals.css */
const BG = "#07090C";
const damp = THREE.MathUtils.damp;

/* ── Neutral studio environment for realistic metal reflections (no HDR download) ── */
function StudioEnvironment({ intensity = 0.55 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

/* ── Lighting: warm key, route-tinted moving rim, cool counter-light ── */
function Lights({ accent, still }: { accent: string; still: boolean }) {
  const rim = useRef<THREE.PointLight>(null);
  const cool = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Color(accent), [accent]);
  useFrame((state, dt) => {
    const t = still ? 0 : state.clock.elapsedTime;
    if (rim.current) {
      rim.current.color.lerp(target, 1 - Math.exp(-dt * 2));
      rim.current.position.set(-6 + Math.sin(t * 0.18) * 2.5, 2.5 + Math.cos(t * 0.23) * 1.5, 2.5);
    }
    if (cool.current) cool.current.position.set(7 + Math.cos(t * 0.15) * 1.5, -2 + Math.sin(t * 0.2), 1.5);
  });
  return (
    <>
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#9FB6D6", "#1A0F08", 0.35]} />
      <directionalLight position={[5, 8, 6]} intensity={2.1} color="#FFF1E2" />
      <pointLight ref={rim} intensity={42} distance={26} decay={2} color={accent} />
      <pointLight ref={cool} intensity={26} distance={24} decay={2} color="#3AA8FF" />
    </>
  );
}

/* ── Camera rig: mouse parallax + scroll dolly ── */
function Rig({ still, lite }: { still: boolean; lite: boolean }) {
  const { camera } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, dt) => {
    const s = Math.min(inputState.scroll, 2.5);
    const t = state.clock.elapsedTime;
    const px = still ? 0 : lite ? Math.sin(t * 0.15) * 0.25 : inputState.px;
    const py = still ? 0 : lite ? Math.cos(t * 0.12) * 0.15 : inputState.py;
    const tx = px * 0.6;
    const ty = py * 0.35 - s * 0.35;
    const tz = 10 + s * 0.5;
    if (still) {
      camera.position.set(tx, ty, tz);
    } else {
      camera.position.x = damp(camera.position.x, tx, 2.2, dt);
      camera.position.y = damp(camera.position.y, ty, 2.2, dt);
      camera.position.z = damp(camera.position.z, tz, 2.2, dt);
    }
    look.set(0, -s * 0.3, 0);
    camera.lookAt(look);
  });
  return null;
}

/* ── Places one model, gliding between route compositions ── */
const smooth = THREE.MathUtils.smoothstep;
/** At most one model is instantiated per ~90 ms, so a chapter never mounts in a single heavy frame. */
let lastMount = 0;

/** Mount a staged model a little before it is revealed (page progress). */
const PRELOAD = 0.22;
/** Width of the fly-in / fly-out transitions (page progress). */
const EDGE = 0.1;

function Placed({ id, comp, still, render }: { id: ModelId; comp: Composition; still: boolean; render: () => ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const ready = useRef(false);
  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const seed = useMemo(() => (id.length * 1.37 + id.charCodeAt(0) * 0.11) % 6.28, [id]);

  const setMounted = (v: boolean) => {
    if (activeRef.current === v) return;
    activeRef.current = v;
    if (!v) ready.current = false;
    setActive(v);
  };

  useFrame((state, dt) => {
    const g = ref.current;
    const p = comp[id];
    const s = still ? 0 : Math.min(inputState.scroll, 8);
    const pr = still ? 0 : inputState.progress;

    // lazy mounting: only what the current route needs, when it is about to appear
    if (p && !activeRef.current && (p.reveal === undefined || pr > p.reveal - PRELOAD) && (p.depart === undefined || pr < p.depart + EDGE)) {
      const now = performance.now();
      if (now - lastMount < 90) return;
      lastMount = now;
      setMounted(true);
      return;
    }
    if (!g || !activeRef.current) return;

    const t = state.clock.elapsedTime;
    const lambda = 1.6;

    // presence along the page: fly in from below at `reveal`, leave upwards after `depart`
    const enter = p?.reveal === undefined ? 1 : smooth(pr, p.reveal - EDGE, p.reveal);
    const leave = p?.depart === undefined ? 1 : 1 - smooth(pr, p.depart, p.depart + EDGE);
    const presence = p ? enter * leave : 0;

    if (!p || presence < 0.001) {
      // leaving (route change or scrolled past): drift outward + shrink, then unmount
      if (!ready.current) {
        g.scale.setScalar(0);
        g.visible = false;
        if (!p) setMounted(false);
        return;
      }
      const sc = still ? 0 : damp(g.scale.x, 0, 3, dt);
      g.scale.setScalar(sc);
      if (!still) {
        if (!p) {
          g.position.x = damp(g.position.x, g.position.x * 1.25, 1, dt);
          g.position.z = damp(g.position.z, g.position.z - 3, 1, dt);
        } else {
          g.position.y = damp(g.position.y, g.position.y + (leave < 1 ? 3 : -3), 1, dt);
        }
      }
      g.visible = sc > 0.01;
      // Unmount only on route change. A model scrolled past stays mounted (invisible → not drawn):
      // destroying and rebuilding it when scrolling back up caused visible hitches.
      if (!g.visible && !p) setMounted(false);
      return;
    }

    // scroll drift relative to the model's own chapter
    // (staged models drift from the moment they arrive, ≈ 3 screens per page)
    const ls = p.reveal === undefined ? Math.min(s, 2.5) : THREE.MathUtils.clamp((pr - p.reveal) * 3, -0.5, 2.5);
    const floatY = still ? 0 : Math.sin(t * 0.55 + seed) * (p.float ?? 0.1);
    const tx = p.pos[0] * (1 + ls * 0.08);
    const ty = p.pos[1] + floatY + ls * 0.55 - (1 - enter) * 3.2 + (1 - leave) * 3.2;
    const tz = p.pos[2] - ls * 1.1;
    const rx = p.rot[0] + (still ? 0 : Math.sin(t * 0.3 + seed) * 0.04);
    const ry = p.rot[1] + ls * 0.35 * (p.pos[0] > 0 ? -1 : 1) + (still ? 0 : (p.spin ?? 0) * t) + (1 - enter) * 0.6;
    const rz = p.rot[2] + (still ? 0 : Math.cos(t * 0.25 + seed) * 0.03);
    // grows in from nothing (no pop), slightly smaller while still travelling
    const ts = p.scale * (0.35 + 0.65 * presence) * Math.min(presence * 4, 1);

    if (!ready.current || still) {
      g.position.set(tx, ty, tz);
      g.rotation.set(rx, ry, rz);
      g.scale.setScalar(ts);
      ready.current = true;
    } else {
      g.position.x = damp(g.position.x, tx, lambda, dt);
      g.position.y = damp(g.position.y, ty, lambda, dt);
      g.position.z = damp(g.position.z, tz, lambda, dt);
      g.rotation.x = damp(g.rotation.x, rx, lambda, dt);
      g.rotation.y = damp(g.rotation.y, ry, lambda, dt);
      g.rotation.z = damp(g.rotation.z, rz, lambda, dt);
      g.scale.setScalar(damp(g.scale.x, ts, lambda * 1.4, dt));
    }
    g.visible = true;
  });

  return (
    <group ref={ref} visible={false} scale={0}>
      {/* not keyed on the quality tier: a tier change must not remount (= blink) the models */}
      {active && <ModelSlot id={id}>{render()}</ModelSlot>}
    </group>
  );
}
/** Dev-only: exposes per-frame renderer stats on `window.__backdropStats` (all passes summed). */
function PerfProbe() {
  const { gl } = useThree();
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  useFrame((state) => {
    const r = gl.info.render;
    (window as unknown as { __backdropStats: object }).__backdropStats = {
      calls: r.calls,
      triangles: r.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
      dpr: gl.getPixelRatio(),
      clock: state.clock.elapsedTime,
    };
    gl.info.reset();
  }, -1000);
  return null;
}

function Invalidator({ dep }: { dep: unknown }) {
  const { invalidate } = useThree();
  useEffect(() => {
    // a few frames so damped values settle when rendering on demand
    let n = 0;
    const id = setInterval(() => {
      invalidate();
      if (++n > 3) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [dep, invalidate]);
  return null;
}

/**
 * Frame pacing. The scene renders on an even divisor of the display refresh:
 * ≈ 60 fps on desktop (a 120/144 Hz screen no longer renders 2–2.4× more
 * frames than needed) and ≈ 30 fps in lite mode (mobile / weak GPU).
 * Rendering stops by itself when the tab is hidden.
 */
function FrameDriver({ target }: { target: number }) {
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  /* monotonic clock shared by the loop and forced renders (never feeds a negative delta) */
  const lastT = useRef(0);
  const render = useCallback(
    (ms: number) => {
      const t = Math.max(ms / 1000, lastT.current); // R3F's clock is in SECONDS
      lastT.current = t;
      advance(t);
    },
    [advance]
  );

  /* Anti-flash: resizing the canvas (window resize, DPR step) clears its drawing buffer.
     Redraw immediately, in the same task, so the browser never composites an empty frame —
     even in lite mode, where the regular loop only renders every other display frame. */
  useLayoutEffect(() => {
    render(performance.now());
  }, [size.width, size.height, dpr, render]);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let n = 0;
    let skip = 1;
    const samples: number[] = [];
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (last && samples.length < 30) {
        samples.push(now - last);
        if (samples.length === 30) {
          const sorted = [...samples].sort((a, b) => a - b);
          const hz = 1000 / sorted[15];
          skip = Math.max(1, Math.round(hz / target));
        }
      }
      last = now;
      if (++n % skip === 0) render(now);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [render, target]);
  return null;
}

/**
 * Shader warm-up: compiles every shared material (plain + instanced variants,
 * plus textured templates) in the background right after start-up, with the
 * real lights / fog / environment, so models that fly in later never cause a
 * compile stall (the cause of the small hitches while scrolling).
 */
function ShaderWarmup({ effects }: { effects: boolean }) {
  const { gl, scene, camera } = useThree();
  const m = useMaterials();
  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (cancelled) return;
      const group = new THREE.Group();
      const geo = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      tex.needsUpdate = true;
      const templates: THREE.Material[] = [
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex }),
      ];
      const mats = [...Object.values(m), ...templates];
      mats.forEach((mat) => {
        group.add(new THREE.Mesh(geo, mat));
        group.add(new THREE.InstancedMesh(geo, mat, 1));
      });
      const leds = new THREE.InstancedMesh(geo, LED_MATERIAL, 1);
      leds.setColorAt(0, new THREE.Color());
      group.add(leds);
      // compile for the same target the frames are rendered into (composer buffer vs screen)
      const rt = effects ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
      const prev = gl.getRenderTarget();
      gl.setRenderTarget(rt);
      const done = gl.compileAsync(group, camera, scene);
      gl.setRenderTarget(prev);
      done.finally(() => {
        geo.dispose();
        tex.dispose();
        templates.forEach((t) => t.dispose());
        rt?.dispose();
      });
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [gl, scene, camera, m, effects]);
  return null;
}

function Effects({ lite }: { lite: boolean }) {
  if (lite) return null;
  return (
    <EffectComposer multisampling={0}>
      <DepthOfField worldFocusDistance={12.6} worldFocusRange={3.6} bokehScale={4.2} />
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.75} />
      <Vignette eskil={false} offset={0.28} darkness={0.72} />
    </EffectComposer>
  );
}

export interface SceneProps {
  scene: RouteScene;
  mobile: boolean;
  still: boolean;
  /** Called when the GPU drops the WebGL context (driver reset, tab backgrounded…). */
  onContextLost?: () => void;
}

export default function IndustrialScene3D({ scene, mobile, still, onContextLost }: SceneProps) {
  const [degraded, setDegraded] = useState(false);
  const lite = mobile || degraded;
  const motion: BackdropMotion = useMemo(() => ({ still, lite }), [still, lite]);
  const comp = mobile ? scene.mobile : scene.desktop;
  const targetFps = lite ? 30 : 60;

  /* adaptive resolution — DECLINE ONLY: start at the screen's own ratio (capped) and step down
     if the machine is too slow; never step back up. Every DPR change reallocates the canvas and
     the post-processing buffers, so an up/down oscillation was a source of visible flashes.
     The lite tier is used only if the minimum resolution is still too slow. */
  const deviceDpr = typeof window === "undefined" ? 1 : Math.max(window.devicePixelRatio || 1, 1);
  const maxDpr = Math.min(deviceDpr, lite ? 1.25 : 1.75);
  const [dpr, setDpr] = useState(maxDpr);
  useEffect(() => setDpr((d) => Math.min(d, maxDpr)), [maxDpr]);
  const dprRef = useRef(dpr);
  dprRef.current = dpr;
  const lowStreak = useRef(0);
  const decline = () => {
    if (dprRef.current > 1) {
      setDpr(Math.max(dprRef.current - 0.25, 1));
      return;
    }
    // already at minimum resolution: switch to the lite tier only if it stays too slow
    if (++lowStreak.current >= 2) setDegraded(true);
  };
  /* ignore start-up hitches (hydration, first compiles): measure only once the page has settled */
  const [monitor, setMonitor] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setMonitor(true), 5000);
    return () => window.clearTimeout(id);
  }, []);


  return (
    <Canvas
      dpr={dpr}
      frameloop={still ? "demand" : "never"}
      camera={{ position: [0, 0, 10], fov: 35, near: 0.5, far: 60 }}
      // antialias is useless here: frames go through the post-processing buffers (multisampling 0),
      // and in lite mode the low DPR + fog keep edges soft — so no MSAA buffer is allocated
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false, depth: true }}
      style={{ position: "absolute", inset: 0 }}
      // resizes are debounced (each one reallocates GPU buffers); scroll never triggers a re-measure
      resize={{ scroll: false, debounce: { scroll: 0, resize: 150 } }}
      aria-hidden
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            onContextLost?.();
          },
          { once: true }
        );
      }}
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 11, 30]} />
      {monitor && !still && (
        <PerformanceMonitor
          bounds={() => [targetFps * 0.82, targetFps * 0.97]}
          // drei counts EVERY incline/decline as a flip-flop: a steady 60 fps would
          // trigger its fallback after a few seconds, so tier changes are decided by `decline` only
          flipflops={Infinity}
          onIncline={() => {
            lowStreak.current = 0;
          }}
          onDecline={decline}
        />
      )}
      {!still && <FrameDriver target={targetFps} />}
      <ShaderWarmup effects={!lite} />
      <MotionContext.Provider value={motion}>
        <StudioEnvironment />
        <Lights accent={scene.accent} still={still} />
        <Rig still={still} lite={mobile} />
        <TechGrid accent={scene.accent} />
        {MODEL_IDS.map((id) => (
          <Placed key={id} id={id} comp={comp} still={still} render={LIBRARY[id]} />
        ))}
        <BackgroundField count={lite ? 24 : 72} />
        <Particles count={lite ? 140 : 420} />
        {still && <Invalidator dep={comp} />}
        <Effects lite={lite} />
        {process.env.NODE_ENV !== "production" && <PerfProbe />}
      </MotionContext.Provider>
    </Canvas>
  );
}
