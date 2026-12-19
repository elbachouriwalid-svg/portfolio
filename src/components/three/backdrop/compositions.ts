/**
 * Scene compositions — where each industrial model sits for every route.
 *
 * The backdrop keeps ONE persistent WebGL scene for the whole site; on route
 * change every model glides (damped) from its previous placement to the new
 * one, which gives smooth, continuous transitions between pages.
 *
 * Depth layers (camera z = 10, fov 35°, focus ≈ z −2.6):
 *   FOREGROUND  z ≈ −2.5 … −4    sharp, detailed, 1–2 hero pieces at the edges
 *   MIDGROUND   z ≈ −5 … −9      floating equipment, slightly soft
 *   BACKGROUND  z ≈ −10 … −15    smaller, blurred and dimmed by fog
 *   (+ the instanced parts field at z −14 … −26 and the blueprint floor)
 *
 * Progressive discovery: `reveal` / `depart` are positions in the PAGE PROGRESS
 * (0 = top, 1 = bottom), so they adapt to pages whose length depends on data.
 * A model with `reveal: 0.5` flies in from below half-way down the page; with
 * `depart: 0.8` it leaves upwards at 80 %. Pages too short to scroll show only
 * their hero models.
 * Only models present in the current route are mounted (and only once they are
 * about to be revealed), so the GPU never renders the whole library at once.
 *
 * To re-arrange a page, edit the numbers below — nothing else needs to change.
 */

export type ModelId =
  // robotics
  | "robot"
  | "tooling"
  | "robotController"
  // automation & PLC
  | "plc"
  | "compactPlc"
  | "remoteIo"
  | "hmi"
  | "servoDrives"
  // machine safety
  | "safetyRelays"
  | "estop"
  | "lightCurtain"
  | "doorInterlock"
  // servo & motion
  | "servoAxis"
  | "planetary"
  | "encoder"
  | "linearAxis"
  // electronics
  | "controlBoard"
  | "inverterBoard"
  // electrical control & protection
  | "controlPanel"
  | "cabinet"
  // communication & networking
  | "ethSwitch"
  | "gateway"
  // sensors & instrumentation
  | "sensorStation"
  | "instruments"
  // pneumatics & hydraulics
  | "pneumatic"
  | "hydraulic"
  | "valveTerminal"
  | "frl"
  | "powerPack"
  // mechanical
  | "bearing"
  | "bearingShaft"
  | "rollerBearing"
  | "gears"
  | "motor"
  | "shaftLine"
  // infrastructure
  | "cableTray"
  | "m12Box";

export interface Placement {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  /** Slow continuous spin around local Y (rad/s). */
  spin?: number;
  /** Float amplitude (units). */
  float?: number;
  /** Page progress (0–1) at which the model flies in. */
  reveal?: number;
  /** Page progress (0–1) after which it leaves. */
  depart?: number;
}

export type Composition = Partial<Record<ModelId, Placement>>;

export interface RouteScene {
  desktop: Composition;
  /** Mobile keeps 2–3 models on screen at a time, in the top / bottom bands. */
  mobile: Composition;
  /** Key-light tint for the route (hex). */
  accent: string;
}

/* ── HOME — the full "3D motion universe", discovered while scrolling ── */
const HOME: RouteScene = {
  accent: "#FF6A1A",
  desktop: {
    // hero
    robot: { pos: [5.1, -3.4, -2.6], rot: [0.04, 2.45, 0], scale: 1.22, float: 0.04, depart: 0.24 },
    bearing: { pos: [-6.4, -2.7, -3.5], rot: [1.15, 0, 0.35], scale: 1.05, float: 0.18, depart: 0.26 },
    gears: { pos: [-7.4, 3.6, -10], rot: [0.25, 0.45, 0], scale: 1.05, float: 0.12, depart: 0.52 },
    plc: { pos: [7.6, 3.4, -8.5], rot: [0.1, -0.45, 0], scale: 1.1, float: 0.1, depart: 0.4 },
    pneumatic: { pos: [-1.6, -4.3, -5.5], rot: [0.35, 0.5, 0.12], scale: 0.9, float: 0.16, depart: 0.22 },
    motor: { pos: [0.8, 4.6, -10], rot: [0.3, 0.8, 0], scale: 1.0, float: 0.14, depart: 0.36 },
    cableTray: { pos: [-1.5, 6.4, -14], rot: [0.35, 0.25, 0.04], scale: 1.3, float: 0.05, depart: 0.5 },

    // chapter 2 — automation & motion (vision section)
    servoAxis: { pos: [6.4, -0.6, -4.4], rot: [0.25, -0.6, 0.05], scale: 1.3, float: 0.12, reveal: 0.29, depart: 0.58 },
    safetyRelays: { pos: [-6.9, 0.4, -6.2], rot: [0.08, 0.55, 0], scale: 1.2, float: 0.1, reveal: 0.28, depart: 0.6 },
    gateway: { pos: [-0.5, -4.6, -12.5], rot: [0.25, 0.2, 0], scale: 1.0, float: 0.06, reveal: 0.3, depart: 0.78 },
    planetary: { pos: [7.4, 4.0, -10], rot: [0.2, -0.8, 0.1], scale: 1.0, float: 0.1, reveal: 0.31, depart: 0.8 },

    // chapter 3 — electronics, fluid power, safety
    controlBoard: { pos: [-6.4, -1.0, -4.8], rot: [-0.3, 0.55, 0.15], scale: 1.35, float: 0.14, reveal: 0.5, depart: 0.84 },
    valveTerminal: { pos: [6.5, -1.9, -5.2], rot: [0.3, -0.55, 0.05], scale: 1.3, float: 0.12, reveal: 0.52, depart: 0.86 },
    lightCurtain: { pos: [-8.6, 3.2, -11.5], rot: [0.05, 0.6, 0], scale: 0.95, float: 0.08, reveal: 0.54, depart: 0.92 },
    ethSwitch: { pos: [3.2, 4.6, -12.5], rot: [0.15, -0.3, 0], scale: 1.0, float: 0.1, reveal: 0.56, depart: 0.94 },

    // chapter 4 — sensors, linear motion, HMI
    linearAxis: { pos: [5.6, -2.4, -5.4], rot: [0.32, -0.5, 0.04], scale: 1.15, float: 0.1, reveal: 0.78 },
    sensorStation: { pos: [-6.6, 1.4, -6.0], rot: [0.2, 0.7, 0.05], scale: 1.15, float: 0.12, reveal: 0.8 },
    hmi: { pos: [-7.4, -3.4, -9.5], rot: [0.1, 0.55, 0], scale: 1.0, float: 0.1, reveal: 0.82 },
    rollerBearing: { pos: [7.6, 3.2, -9.5], rot: [0.9, -0.3, 0.3], scale: 1.0, float: 0.14, reveal: 0.83 },
    cabinet: { pos: [0.5, 5.2, -15.5], rot: [0.15, -0.35, 0], scale: 0.9, float: 0.05, reveal: 0.86 },
  },
  mobile: {
    robot: { pos: [1.9, -4.9, -4.5], rot: [0.05, 2.6, 0], scale: 1.0, depart: 0.16 },
    bearing: { pos: [2.2, 4.6, -7], rot: [1.1, 0, 0.3], scale: 0.75, float: 0.12, depart: 0.14 },
    gears: { pos: [-3.0, -0.6, -11], rot: [0.2, 0.3, 0], scale: 0.85, float: 0.1, depart: 0.22 },
    safetyRelays: { pos: [1.6, 4.5, -6.5], rot: [0.1, -0.4, 0], scale: 0.8, float: 0.08, reveal: 0.18, depart: 0.44 },
    servoAxis: { pos: [-1.2, -4.7, -6], rot: [0.25, 0.6, 0.05], scale: 0.85, float: 0.1, reveal: 0.2, depart: 0.46 },
    controlBoard: { pos: [1.5, 4.4, -6], rot: [-0.35, -0.5, 0.2], scale: 0.85, float: 0.1, reveal: 0.46, depart: 0.72 },
    valveTerminal: { pos: [-1.3, -4.8, -6.5], rot: [0.3, 0.5, 0.05], scale: 0.85, float: 0.1, reveal: 0.48, depart: 0.74 },
    sensorStation: { pos: [1.4, 4.4, -6.5], rot: [0.2, -0.6, 0.05], scale: 0.8, float: 0.1, reveal: 0.74 },
    linearAxis: { pos: [-0.8, -4.9, -6.5], rot: [0.32, 0.5, 0.04], scale: 0.75, float: 0.08, reveal: 0.76 },
  },
};

/* ── EXPERTISE — electromechanics, drives, power transmission ── */
const EXPERTISE: RouteScene = {
  accent: "#FF8A3D",
  desktop: {
    motor: { pos: [4.6, 0.3, -2.5], rot: [0.32, -0.75, 0.05], scale: 1.45, float: 0.12, depart: 0.42 },
    gears: { pos: [-7.6, -1.6, -8], rot: [0.2, 0.6, 0.1], scale: 1.1, float: 0.14 },
    bearingShaft: { pos: [7.6, -3.9, -7.5], rot: [0.9, 0.2, 0.9], scale: 0.85, float: 0.15, depart: 0.55 },
    robot: { pos: [-9.2, -5.6, -13], rot: [0, 0.6, 0], scale: 1.4 },
    hydraulic: { pos: [-1.2, 4.9, -11], rot: [0.1, 0.4, -0.15], scale: 1.0, float: 0.12 },
    servoAxis: { pos: [-7.2, 3.4, -9.5], rot: [0.25, 0.7, 0.05], scale: 1.0, float: 0.1 },
    controlPanel: { pos: [8.8, 4.4, -15], rot: [0.1, -0.4, 0], scale: 0.8, float: 0.05 },
    planetary: { pos: [6.2, -1.2, -5.2], rot: [0.25, -0.75, 0.1], scale: 1.0, float: 0.12, reveal: 0.36, depart: 0.8 },
    frl: { pos: [-6.9, -2.4, -6.6], rot: [0.12, 0.6, 0], scale: 1.0, float: 0.12, reveal: 0.42, depart: 0.78 },
    shaftLine: { pos: [6.4, 2.2, -8], rot: [0.3, -0.5, 0.05], scale: 0.95, float: 0.1, reveal: 0.6 },
    servoDrives: { pos: [-6.8, -2.2, -7], rot: [0.1, 0.55, 0], scale: 1.0, float: 0.1, reveal: 0.8 },
    powerPack: { pos: [6.4, -2.6, -6.5], rot: [0.25, -0.6, 0], scale: 0.95, float: 0.1, reveal: 0.82 },
  },
  mobile: {
    motor: { pos: [1.4, 3.9, -4], rot: [0.32, -0.75, 0.05], scale: 0.95, float: 0.1, depart: 0.3 },
    gears: { pos: [-1.8, -4.0, -5], rot: [0.2, 0.6, 0.1], scale: 0.95, float: 0.1, depart: 0.34 },
    planetary: { pos: [1.4, 4.3, -5.5], rot: [0.25, -0.6, 0.1], scale: 0.8, float: 0.1, reveal: 0.32, depart: 0.66 },
    servoAxis: { pos: [-1.2, -4.6, -6], rot: [0.25, 0.6, 0.05], scale: 0.8, float: 0.1, reveal: 0.36, depart: 0.7 },
    powerPack: { pos: [1.2, 4.4, -7], rot: [0.25, -0.5, 0], scale: 0.6, float: 0.08, reveal: 0.68 },
    shaftLine: { pos: [-1.0, -4.7, -6.5], rot: [0.3, 0.5, 0.05], scale: 0.7, float: 0.08, reveal: 0.72 },
  },
};

/* ── TROUBLESHOOTING — control, safety, diagnostics ── */
const TROUBLESHOOTING: RouteScene = {
  accent: "#3AA8FF",
  desktop: {
    plc: { pos: [4.2, 1.1, -3], rot: [0.12, -0.5, 0], scale: 1.25, float: 0.08, depart: 0.55 },
    robot: { pos: [-8.0, -5.0, -9.5], rot: [0.04, 0.9, 0], scale: 1.25 },
    bearing: { pos: [6.8, -3.2, -6.5], rot: [1.2, 0, -0.4], scale: 0.9, float: 0.15, depart: 0.6 },
    gears: { pos: [2.8, 5.6, -12.5], rot: [0.4, 0.2, 0], scale: 1.1, float: 0.1 },
    safetyRelays: { pos: [-7.4, 1.2, -7.8], rot: [0.08, 0.6, 0], scale: 1.0, float: 0.1 },
    ethSwitch: { pos: [-6.0, 4.6, -12.5], rot: [0.15, 0.4, 0], scale: 1.0, float: 0.08 },
    m12Box: { pos: [8.4, -4.8, -12], rot: [0.3, -0.5, 0.05], scale: 0.9, float: 0.08 },
    hmi: { pos: [6.6, -1.2, -5.6], rot: [0.1, -0.6, 0], scale: 1.0, float: 0.1, reveal: 0.3 },
    estop: { pos: [-6.4, -2.6, -6.2], rot: [0.2, 0.5, 0.1], scale: 0.9, float: 0.14, reveal: 0.4 },
    cabinet: { pos: [7.8, 2.2, -11], rot: [0.1, -0.5, 0], scale: 0.85, float: 0.05, reveal: 0.55 },
    instruments: { pos: [-6.6, 2.8, -8.5], rot: [0.25, 0.5, 0.05], scale: 0.9, float: 0.1, reveal: 0.7 },
    doorInterlock: { pos: [6.2, -2.8, -7.5], rot: [0.1, -0.5, 0], scale: 0.9, float: 0.08, reveal: 0.85 },
  },
  mobile: {
    plc: { pos: [0.6, 4.4, -5], rot: [0.12, -0.35, 0], scale: 0.85, float: 0.06, depart: 0.3 },
    bearing: { pos: [-1.6, -4.3, -4.5], rot: [1.2, 0, -0.4], scale: 0.75, float: 0.1, depart: 0.34 },
    safetyRelays: { pos: [1.2, 4.4, -6], rot: [0.08, -0.4, 0], scale: 0.8, float: 0.08, reveal: 0.32, depart: 0.66 },
    estop: { pos: [-1.3, -4.5, -5.5], rot: [0.2, 0.5, 0.1], scale: 0.8, float: 0.1, reveal: 0.36, depart: 0.7 },
    hmi: { pos: [1.0, 4.4, -6.5], rot: [0.1, -0.5, 0], scale: 0.7, float: 0.08, reveal: 0.68 },
    m12Box: { pos: [-1.0, -4.6, -6.5], rot: [0.3, 0.5, 0.05], scale: 0.7, float: 0.08, reveal: 0.72 },
  },
};

/* ── ACADEMIC — fundamentals: mechanics, electronics, power electronics ── */
const ACADEMIC: RouteScene = {
  accent: "#FFB35C",
  desktop: {
    bearing: { pos: [4.8, 0.6, -2.6], rot: [1.0, 0.15, 0.5], scale: 1.5, float: 0.12, depart: 0.5 },
    gears: { pos: [-7.6, -2.9, -8.5], rot: [0.3, 0.5, 0.2], scale: 1.1, float: 0.14 },
    hydraulic: { pos: [-6.6, 4.2, -10.5], rot: [0.15, 0.6, 0.15], scale: 1.0, float: 0.12 },
    motor: { pos: [7.4, -3.8, -8.5], rot: [0.3, -0.7, 0], scale: 1.1, float: 0.12, depart: 0.6 },
    encoder: { pos: [7.8, 3.6, -9], rot: [0.2, -0.6, 0.1], scale: 1.0, float: 0.12 },
    controlBoard: { pos: [-7.0, 0.8, -7.2], rot: [-0.35, 0.6, 0.15], scale: 1.0, float: 0.12, reveal: 0.35 },
    planetary: { pos: [6.4, -1.2, -5.6], rot: [0.2, -0.7, 0.1], scale: 1.0, float: 0.12, reveal: 0.5 },
    inverterBoard: { pos: [-6.8, -2.0, -6.6], rot: [-0.3, 0.55, 0.15], scale: 0.95, float: 0.12, reveal: 0.68 },
    rollerBearing: { pos: [6.8, 2.0, -7.2], rot: [0.9, -0.3, 0.3], scale: 1.0, float: 0.14, reveal: 0.8 },
  },
  mobile: {
    bearing: { pos: [1.4, 4.2, -4], rot: [1.0, 0.15, 0.5], scale: 0.95, float: 0.1, depart: 0.3 },
    gears: { pos: [-1.6, -4.3, -5], rot: [0.3, 0.5, 0.2], scale: 0.9, float: 0.1, depart: 0.34 },
    controlBoard: { pos: [1.3, 4.3, -5.5], rot: [-0.35, -0.5, 0.15], scale: 0.85, float: 0.1, reveal: 0.32, depart: 0.66 },
    planetary: { pos: [-1.2, -4.5, -5.5], rot: [0.2, 0.6, 0.1], scale: 0.8, float: 0.1, reveal: 0.36, depart: 0.7 },
    rollerBearing: { pos: [1.3, 4.4, -5.5], rot: [0.9, -0.3, 0.3], scale: 0.8, float: 0.1, reveal: 0.68 },
    inverterBoard: { pos: [-1.1, -4.6, -6], rot: [-0.3, 0.5, 0.15], scale: 0.75, float: 0.1, reveal: 0.72 },
  },
};

/* ── LIBRARY — documentation of automation & fluid power ── */
const LIBRARY: RouteScene = {
  accent: "#3AA8FF",
  desktop: {
    pneumatic: { pos: [5.2, -0.9, -3.2], rot: [0.35, -0.6, 0.15], scale: 1.25, float: 0.14, depart: 0.55 },
    hydraulic: { pos: [6.6, -4.0, -6], rot: [0.2, -0.3, -0.2], scale: 1.1, float: 0.12, depart: 0.65 },
    plc: { pos: [-8.0, 3.4, -10.5], rot: [0.12, 0.5, 0], scale: 1.0, float: 0.08 },
    bearing: { pos: [-7.4, -3.6, -8], rot: [1.25, 0, 0.3], scale: 0.95, float: 0.15 },
    valveTerminal: { pos: [-6.8, 0.2, -6.4], rot: [0.3, 0.55, 0.05], scale: 1.0, float: 0.12 },
    frl: { pos: [7.6, 3.4, -9.5], rot: [0.12, -0.6, 0], scale: 0.95, float: 0.1 },
    compactPlc: { pos: [6.4, 0.8, -6], rot: [0.12, -0.55, 0], scale: 1.0, float: 0.1, reveal: 0.4 },
    remoteIo: { pos: [6.2, -3.0, -7.5], rot: [0.12, -0.6, 0], scale: 1.0, float: 0.1, reveal: 0.62 },
    cableTray: { pos: [1.0, 5.8, -13.5], rot: [0.35, -0.2, 0.04], scale: 1.2, float: 0.05, reveal: 0.5 },
    gateway: { pos: [-1.0, -4.8, -12], rot: [0.25, 0.3, 0], scale: 0.85, float: 0.08, reveal: 0.75 },
  },
  mobile: {
    pneumatic: { pos: [0.6, 4.2, -4.5], rot: [0.35, -0.6, 0.15], scale: 0.85, float: 0.1, depart: 0.3 },
    hydraulic: { pos: [-0.8, -4.4, -5.5], rot: [0.2, -0.3, -0.2], scale: 0.8, float: 0.1, depart: 0.34 },
    valveTerminal: { pos: [1.2, 4.4, -6], rot: [0.3, -0.5, 0.05], scale: 0.8, float: 0.1, reveal: 0.32, depart: 0.66 },
    compactPlc: { pos: [-1.2, -4.6, -6], rot: [0.12, 0.5, 0], scale: 0.8, float: 0.1, reveal: 0.36, depart: 0.7 },
    frl: { pos: [1.2, 4.3, -6], rot: [0.12, -0.5, 0], scale: 0.8, float: 0.1, reveal: 0.68 },
    remoteIo: { pos: [-1.1, -4.6, -6.5], rot: [0.12, 0.5, 0], scale: 0.75, float: 0.1, reveal: 0.72 },
  },
};

/* ── LOISIRS — the playful side: robotics & motion ── */
const LOISIRS: RouteScene = {
  accent: "#FF6A1A",
  desktop: {
    gears: { pos: [5.6, 0.7, -4.6], rot: [0.3, -0.65, 0.1], scale: 1.12, float: 0.14, depart: 0.55 },
    robot: { pos: [-8.4, -5.0, -9.5], rot: [0.04, 0.75, 0], scale: 1.2 },
    bearing: { pos: [6.4, -3.4, -6.5], rot: [1.15, 0, -0.5], scale: 0.9, float: 0.15, depart: 0.6 },
    motor: { pos: [-6.8, 4.4, -11], rot: [0.3, 0.6, 0], scale: 1.0, float: 0.12 },
    tooling: { pos: [-6.4, -0.4, -6.2], rot: [0.15, 0.6, 0.05], scale: 1.0, float: 0.14, spin: 0.12 },
    linearAxis: { pos: [3.4, 5.4, -13.5], rot: [0.35, -0.3, 0.03], scale: 1.0, float: 0.06 },
    robotController: { pos: [6.8, -1.4, -6.8], rot: [0.1, -0.55, 0], scale: 0.9, float: 0.08, reveal: 0.42 },
    doorInterlock: { pos: [-7.2, -2.4, -7.6], rot: [0.1, 0.6, 0], scale: 0.9, float: 0.08, reveal: 0.6 },
    encoder: { pos: [7.4, 2.8, -8.5], rot: [0.2, -0.6, 0.1], scale: 1.0, float: 0.12, reveal: 0.75 },
  },
  mobile: {
    gears: { pos: [1.4, 4.3, -4.5], rot: [0.25, -0.5, 0.1], scale: 1.0, float: 0.1, depart: 0.3 },
    robot: { pos: [-1.6, -4.6, -4.5], rot: [0.04, 0.75, 0], scale: 0.85, depart: 0.34 },
    tooling: { pos: [1.2, 4.4, -5.5], rot: [0.15, -0.5, 0.05], scale: 0.85, float: 0.1, spin: 0.12, reveal: 0.32, depart: 0.68 },
    robotController: { pos: [-1.0, -4.6, -6.5], rot: [0.1, 0.5, 0], scale: 0.7, float: 0.08, reveal: 0.36 },
    encoder: { pos: [1.2, 4.4, -5.5], rot: [0.2, -0.6, 0.1], scale: 0.85, float: 0.1, reveal: 0.7 },
  },
};
/** Dev helper: a single model, centred and slowly turning (used by `?backdrop=<id>`). */
export function inspectScene(id: ModelId): RouteScene {
  const p: Placement = { pos: [0, 0, -1], rot: [0.25, -0.5, 0], scale: 1.3, float: 0.05, spin: 0.15 };
  return { accent: "#FF6A1A", desktop: { [id]: p }, mobile: { [id]: p } };
}

export function sceneForPath(pathname: string): RouteScene {
  if (pathname.startsWith("/expertise")) return EXPERTISE;
  if (pathname.startsWith("/troubleshooting")) return TROUBLESHOOTING;
  if (pathname.startsWith("/academic")) return ACADEMIC;
  if (pathname.startsWith("/library")) return LIBRARY;
  if (pathname.startsWith("/loisirs")) return LOISIRS;
  return HOME;
}
