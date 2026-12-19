import type { ModelId } from "./compositions";

/**
 * Optional manufacturer CAD models.
 *
 * Every model ships as a lightweight procedural version (no download, no
 * licence issue). If you obtain an official CAD file whose licence allows
 * web display — e.g. from a manufacturer's download portal — convert it to
 * GLB, compress it, drop it in /public/models and set `glb` below. It will be
 * loaded lazily and replace the procedural model; the procedural one stays
 * as the loading / error fallback.
 *
 * Recommended pipeline (see docs/3d-models.md):
 *   STEP → GLB (CAD Assistant / Blender)  →  npx gltf-transform optimize in.glb out.glb --compress meshopt
 *
 * `fit` scales the GLB so its largest dimension matches the procedural model.
 * Keep `label` honest: only name a manufacturer reference if the file really is it.
 */
export interface ModelSource {
  glb: string | null;
  label: string;
  fit: number;
  /** Extra rotation applied to the GLB (CAD exports are often Z-up). */
  rotation?: [number, number, number];
}

const gen = (label: string, fit: number): ModelSource => ({ glb: null, label: `${label} (générique)`, fit });

export const MODEL_SOURCES: Record<ModelId, ModelSource> = {
  // robotics
  robot: gen("Robot industriel 6 axes", 3.4),
  tooling: gen("Changeur d'outil + pince pneumatique parallèle", 2.2),
  robotController: gen("Armoire de commande robot + pupitre de programmation", 2.6),
  // automation & PLC
  plc: gen("Station automate modulaire + variateur", 4.4),
  compactPlc: gen("Automate compact + modules de signaux", 1.9),
  remoteIo: gen("Station d'E/S déportées", 2.3),
  hmi: gen("Pupitre opérateur IHM", 2.0),
  servoDrives: gen("Variateurs servo multi-axes", 1.8),
  // machine safety
  safetyRelays: gen("Relais de sécurité + contrôleur de sécurité configurable", 2.2),
  estop: gen("Boîtier d'arrêt d'urgence", 1.2),
  lightCurtain: gen("Barrière immatérielle de sécurité", 2.8),
  doorInterlock: gen("Interrupteur de sécurité de porte à languette", 2.3),
  // servo & motion
  servoAxis: gen("Servomoteur + réducteur planétaire", 2.6),
  planetary: gen("Réducteur planétaire (vue en coupe)", 3.8),
  encoder: gen("Codeur rotatif optique", 2.0),
  linearAxis: gen("Axe linéaire à courroie + chaîne porte-câbles", 5.4),
  // electronics
  controlBoard: gen("Carte électronique de commande", 2.2),
  inverterBoard: gen("Étage de puissance d'onduleur", 2.3),
  // electrical
  controlPanel: gen("Platine de commande (disjoncteurs, contacteurs, borniers)", 3.6),
  cabinet: gen("Armoire électrique", 5.0),
  // networking
  ethSwitch: gen("Switch Ethernet industriel", 1.4),
  gateway: gen("Passerelle PROFIBUS ↔ PROFINET + câblage", 6.0),
  // sensors
  sensorStation: gen("Capteur inductif + capteur photoélectrique sur roue dentée", 3.2),
  instruments: gen("Instrumentation de process (pression, température, débit, niveau)", 5.2),
  // pneumatics & hydraulics
  pneumatic: gen("Vérin pneumatique ISO à profil", 3.0),
  hydraulic: gen("Vérin hydraulique à tirants", 3.4),
  valveTerminal: gen("Terminal de distributeurs pneumatiques", 2.6),
  frl: gen("Unité de traitement d'air FRL", 2.0),
  powerPack: gen("Centrale hydraulique", 3.4),
  // mechanical
  bearing: gen("Roulement à billes à gorge profonde", 2.0),
  bearingShaft: gen("Roulement sur arbre claveté", 2.4),
  rollerBearing: gen("Roulement à rouleaux cylindriques", 2.5),
  gears: gen("Train d'engrenages droits", 4.4),
  motor: gen("Motoréducteur à engrenages hélicoïdaux", 2.4),
  shaftLine: gen("Ligne d'arbre : paliers, accouplement à crabots, poulie", 4.2),
  // infrastructure
  cableTray: gen("Chemin de câbles en fil", 5.0),
  m12Box: gen("Boîtier de distribution M12", 2.2),
};
