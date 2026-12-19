import * as THREE from "three";

/**
 * Shared PBR materials for the industrial backdrop.
 * Created once (module scope, client only) and reused by every model so the
 * GPU only compiles a handful of shader programs.
 *
 * Colours are generic industrial finishes — no manufacturer branding.
 */

let cache: ReturnType<typeof build> | null = null;

function build() {
  return {
    /** Royal / electric-blue robot paint (clear-coated) — Technology Blue identity. */
    robotPaint: new THREE.MeshPhysicalMaterial({
      color: "#1E5FD0",
      metalness: 0.3,
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
    }),
    /** Anthracite cast housings, joint caps, bases. */
    graphite: new THREE.MeshStandardMaterial({ color: "#2A2F36", metalness: 0.55, roughness: 0.45 }),
    darkGraphite: new THREE.MeshStandardMaterial({ color: "#16191E", metalness: 0.4, roughness: 0.6 }),
    /** Machined / ground steel (bearing races, shafts, gears). */
    steel: new THREE.MeshStandardMaterial({ color: "#B4BAC3", metalness: 1, roughness: 0.28 }),
    /** Same finish, double-sided for lathed / extruded profiles. */
    steelLathe: new THREE.MeshStandardMaterial({ color: "#B4BAC3", metalness: 1, roughness: 0.26, side: THREE.DoubleSide }),
    /** Polished chrome (piston rods, balls). */
    chrome: new THREE.MeshStandardMaterial({ color: "#E6EAEF", metalness: 1, roughness: 0.08 }),
    /** Anodised aluminium profile. */
    aluminium: new THREE.MeshStandardMaterial({ color: "#A7AFB9", metalness: 0.85, roughness: 0.35 }),
    /** Black oxide / blued steel. */
    blackOxide: new THREE.MeshStandardMaterial({ color: "#1C1F24", metalness: 0.8, roughness: 0.35 }),
    /** Painted motor frame (dark steel blue-grey). */
    motorPaint: new THREE.MeshStandardMaterial({ color: "#34414E", metalness: 0.45, roughness: 0.42 }),
    /** Gearbox casting. */
    gearboxPaint: new THREE.MeshStandardMaterial({ color: "#4A535E", metalness: 0.5, roughness: 0.5 }),
    /** PLC module plastic housing. */
    plcHousing: new THREE.MeshStandardMaterial({ color: "#2B3036", metalness: 0.15, roughness: 0.55 }),
    plcFront: new THREE.MeshStandardMaterial({ color: "#3C434B", metalness: 0.2, roughness: 0.5 }),
    /** Brass / bronze cage. */
    brass: new THREE.MeshStandardMaterial({ color: "#B08A4A", metalness: 1, roughness: 0.3 }),
    /** Pneumatic tubing (generic blue PU hose). */
    hoseBlue: new THREE.MeshStandardMaterial({ color: "#1F6FD1", metalness: 0.05, roughness: 0.45 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#0E1013", metalness: 0, roughness: 0.85 }),
    /** Emissive accents (LEDs, status strips). */
    ledGreen: new THREE.MeshBasicMaterial({ color: "#36F59A", toneMapped: false }),
    ledCyan: new THREE.MeshBasicMaterial({ color: "#36C5F0", toneMapped: false }),
    ledBlue: new THREE.MeshBasicMaterial({ color: "#36C5F0", toneMapped: false }),
    ledOff: new THREE.MeshBasicMaterial({ color: "#20262C" }),
    screen: new THREE.MeshBasicMaterial({ color: "#1C6FB8", toneMapped: false }),
    ledRed: new THREE.MeshBasicMaterial({ color: "#FF3B3B", toneMapped: false }),
    ledYellow: new THREE.MeshBasicMaterial({ color: "#FFD23A", toneMapped: false }),

    /* ── Extended library finishes (real-world colour conventions) ── */
    /** Safety equipment yellow (safety relays / controllers, E-stop enclosures). */
    safetyYellow: new THREE.MeshStandardMaterial({ color: "#F2C200", metalness: 0.05, roughness: 0.45 }),
    /** Emergency-stop red (IEC 60947-5-5). */
    estopRed: new THREE.MeshPhysicalMaterial({ color: "#C8102E", metalness: 0.05, roughness: 0.3, clearcoat: 0.8 }),
    /** PROFIBUS DP cable sheath — violet. */
    profibusViolet: new THREE.MeshStandardMaterial({ color: "#6B2C91", metalness: 0.05, roughness: 0.5 }),
    /** PROFINET / industrial Ethernet cable sheath — green. */
    profinetGreen: new THREE.MeshStandardMaterial({ color: "#2E9E4F", metalness: 0.05, roughness: 0.5 }),
    /** Fibre-optic patch cable — aqua (OM3 / OM4 multimode convention). */
    fiberAqua: new THREE.MeshStandardMaterial({ color: "#2FB8C9", metalness: 0.05, roughness: 0.45 }),
    /** PCB solder mask, gold contacts, copper. */
    pcbGreen: new THREE.MeshStandardMaterial({ color: "#1C5A3A", metalness: 0.1, roughness: 0.55 }),
    gold: new THREE.MeshStandardMaterial({ color: "#D9A441", metalness: 1, roughness: 0.25 }),
    copper: new THREE.MeshStandardMaterial({ color: "#B8733D", metalness: 1, roughness: 0.3 }),
    /** Light-grey modular devices (MCBs, terminal blocks, remote I/O bases). */
    lightPlastic: new THREE.MeshStandardMaterial({ color: "#C9CED4", metalness: 0.05, roughness: 0.5 }),
    terminalGrey: new THREE.MeshStandardMaterial({ color: "#8E959E", metalness: 0.05, roughness: 0.55 }),
    terminalBlue: new THREE.MeshStandardMaterial({ color: "#2C6FD6", metalness: 0.05, roughness: 0.5 }),
    peGreenYellow: new THREE.MeshStandardMaterial({ color: "#7DB52F", metalness: 0.05, roughness: 0.5 }),
    /** Enclosure steel (light-grey cabinet paint, slightly darkened for the night scene). */
    cabinetGrey: new THREE.MeshStandardMaterial({ color: "#8F969E", metalness: 0.35, roughness: 0.55 }),
    galvanized: new THREE.MeshStandardMaterial({ color: "#9AA3AC", metalness: 0.9, roughness: 0.45 }),
    /** Slotted wiring duct. */
    ductGrey: new THREE.MeshStandardMaterial({ color: "#6E757D", metalness: 0.05, roughness: 0.7 }),
    /** Wire colours (IEC 60445). */
    wireBlue: new THREE.MeshStandardMaterial({ color: "#2457B8", metalness: 0, roughness: 0.5 }),
    wireBrown: new THREE.MeshStandardMaterial({ color: "#6A3E22", metalness: 0, roughness: 0.5 }),
    wireBlack: new THREE.MeshStandardMaterial({ color: "#111214", metalness: 0, roughness: 0.5 }),
    wireRed: new THREE.MeshStandardMaterial({ color: "#B3211E", metalness: 0, roughness: 0.5 }),
    /** Servo power cable: graphite-blue sheath (signal cables stay PROFINET green). */
    cablePower: new THREE.MeshStandardMaterial({ color: "#1C2C44", metalness: 0.1, roughness: 0.45 }),
    /** Servo motors / drives: black powder coat. */
    servoBlack: new THREE.MeshStandardMaterial({ color: "#141619", metalness: 0.5, roughness: 0.42 }),
    /** Transparent polycarbonate bowls (FRL). */
    polycarbonate: new THREE.MeshPhysicalMaterial({ color: "#CFE3F2", metalness: 0, roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false }),
    oilAmber: new THREE.MeshStandardMaterial({ color: "#C98A1B", metalness: 0, roughness: 0.2, transparent: true, opacity: 0.6 }),
    /** Polyurethane coupling spider (98 Sh A red). */
    spiderRed: new THREE.MeshStandardMaterial({ color: "#B3261E", metalness: 0, roughness: 0.6 }),
    /** Cable-carrier / connector black polyamide. */
    polyamide: new THREE.MeshStandardMaterial({ color: "#1B1D21", metalness: 0.05, roughness: 0.7 }),
    /** Light-curtain beam (artistic, very faint). */
    beam: new THREE.MeshBasicMaterial({ color: "#FF3B3B", transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    /** Data pulses travelling along network cables. */
    pulseGreen: new THREE.MeshBasicMaterial({ color: "#7CFFB0", toneMapped: false }),
    pulseViolet: new THREE.MeshBasicMaterial({ color: "#D69BFF", toneMapped: false }),
    pulseIce: new THREE.MeshBasicMaterial({ color: "#B9E8FF", toneMapped: false }),
  };
}

export function useMaterials() {
  if (!cache) cache = build();
  return cache;
}

export type IndustrialMaterials = ReturnType<typeof build>;
