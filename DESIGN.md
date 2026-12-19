# Industrial 3D Experience: design notes

## Art direction
- **Background (unchanged)**: graphite / near-black (`#07090C`, `#0B0E13`, `#0F1318`), brushed-metal
  panels (`.panel-steel`, `.metal-brushed`), warm key light + blue counter-light in the 3D scene.
- **Accents — blue + orange, split by role**:
  - Orange `#FF6A1A` / `#FF8A3D` = emphasis & action: primary buttons, section labels (◆), key
    figures, hero name, title markers, CV card, certifications, processes.
  - Blue `#1677FF` / `#36C5F0` / `#5AA9FF` = interaction & data: navigation pill, links, icons,
    card borders, filters, focus ring, gauges, info badges, typed subtitle, contact card.
  - Shared: scroll progress, card signal line, hatch band, HUD corners (orange ↖ / blue ↘), loader.
- **Kept on purpose**: the incident severity code (red / orange / yellow / green), status LEDs, and
  real product colours on 3D components.- **Type**: Barlow Condensed (display, nameplate feel, uppercase headings), Inter (body),
  JetBrains Mono (labels, readouts, boot sequence). Loaded via `next/font` in `layout.tsx`.
- **Technical details**: blueprint grid, HUD corner brackets (`.hud-corners`), indexed
  section labels (`01 ── ◆ LABEL`), instrument-style stat tiles, scroll progress line.

## 3D backdrop (`src/components/three/backdrop/`)
| File | Role |
|---|---|
| `IndustrialBackdrop.tsx` | Fixed layer behind every public page (hidden on `/admin`). WebGL detection, mobile/lite mode, reduced motion, context-loss recovery, scroll/pointer listeners. |
| `Scene.tsx` | R3F canvas: studio environment (no HDR download), dynamic lights, camera rig (mouse parallax + scroll dolly), depth of field + bloom + vignette (desktop only), adaptive degrade via `PerformanceMonitor`. |
| `compositions.ts` | **Where each model sits on each page** (desktop + mobile), in depth layers, with optional `reveal` / `depart` (page progress 0–1) for scroll "chapters". Edit numbers here to re-compose; models glide between compositions on navigation. |
| `models/*` | 37 procedural models in 11 families (list below). |
| `parts.tsx` | Shared building blocks: DIN rail, cables with travelling data pulses, instanced LED banks, instanced static parts. |
| `motion.ts` | Shared process clock: valve signal → cylinder stroke, linear-axis profile, so linked equipment moves in step. |
| `BackgroundField.tsx` | Far layer: ~70 small parts (nuts, gears, terminals, chips…) in 9 instanced draw calls, drifting in fog. |
| `TechGrid.tsx` | Blueprint floor (shader grid + scan line), tinted by the page accent. |
| `models.config.ts` | Optional manufacturer GLB per model (see `docs/3d-models.md`). |
| `BlueprintFallback.tsx` | Static SVG shown when WebGL is unavailable. |

### Model library ("Industrial Engineering – 3D Motion Universe")
All models are generic and labelled as such in `models.config.ts`. No manufacturer name or logo appears on them.
| Family | Models (file) |
|---|---|
| Robotics | 6-axis robot (`RobotArm`), tool changer + parallel gripper, robot controller + teach pendant (`Robotics`) |
| Automation | modular PLC + VFD (`PlcRack`), compact PLC, distributed I/O station, HMI with live process mimic, servo drive line-up (`Automation`) |
| Machine safety | safety relays + configurable safety controller (yellow), E-stop station, light curtain with sequential beam scan, guard door + tongue interlock (`Safety`) |
| Servo & motion | servo motor + planetary gearbox, planetary cut-away (Willis kinematics), optical encoder, belt linear axis + energy chain (`MotionControl`) |
| Electronics | control board, inverter power stage (`Electronics`) |
| Electrical | control panel (MCBs, contactor-starters, overload relays, 24 V PSU, fuses, terminals), open electrical cabinet (`Electrical`) |
| Networking | industrial Ethernet switch, PROFIBUS ↔ PROFINET gateway with violet / green cabling (`Networking`) |
| Sensors | inductive + photoelectric sensors on a toothed wheel, process instruments (`Sensors`) |
| Fluid power | ISO + tie-rod cylinders (`Cylinders`), valve terminal, FRL unit, hydraulic power pack (`Fluid`) |
| Mechanical | ball bearing, gear train, gear-motor, cylindrical roller bearing, shaft line with jaw coupling (`BallBearing`, `GearTrain`, `GearMotor`, `Mechanical`) |
| Infrastructure | wire-mesh cable tray, M12 distribution box (`Infrastructure`) |

Colour conventions are kept where they help recognition: yellow safety devices, violet PROFIBUS, green PROFINET / Ethernet, orange fibre and servo power (DESINA), blue pneumatic tubing, IEC 60445 wire colours, metallic grey mechanics.

Motion is kept technically plausible: gears mesh at their ratios, planetary speeds follow the Willis equation, rollers roll without slip, the energy-chain bend sits half-way between fixed point and carriage, sensors switch exactly when a tooth passes, valve LEDs and cylinders share one process clock, and safety LEDs follow the guard-door cycle.

Dev tool: open any page with `?backdrop=<modelId>` (dev server only) to see one model centred.

### Performance budget
- Static parts of every model are merged into one mesh per material at mount (`<Static>` in `parts.tsx`); animated nodes carry `userData={DYN}`. Cable pulses and LEDs are instanced. ≈ 120–145 draw calls on the busiest desktop scenes (was 260–300).
- Frame pacing (`FrameDriver`): ≈ 60 fps on desktop whatever the screen refresh, ≈ 30 fps in lite mode. Clock is advanced in seconds.
- Adaptive quality: DPR steps between 1 and the screen's own ratio (max 1.75) after a 5 s settling period; lite tier only after two slow measurements at DPR 1.
- Shader warm-up compiles all shared materials in the background at start-up (no compile hitch when a chapter appears). Models mount one at a time (≥ 90 ms apart).
- The 3D bundle is created when the browser is idle. Header particle canvases pause off-screen. No `backdrop-filter` / `mix-blend-mode` over the live canvas except sticky bars and modals.
- Dev: `window.__backdropStats` gives draw calls, triangles, DPR and clock.
- Three.js and the models are code-split (`next/dynamic`, `ssr: false`), loaded after first paint, ~175 KB gzip.
- Only the models of the current page are mounted, and staged ones only shortly before they appear; models scrolled past or from the previous page are unmounted.
- Repeated parts (LEDs, terminals, fins, chain links, rollers, background parts) are instanced.
- Desktop: DPR ≤ 1.75, post-processing on. Mobile / low FPS: DPR ≤ 1.25, no post-processing, no antialias, fewer particles, background parts and segments, no data pulses or light-curtain beams, 2–3 models on screen at a time.
- `prefers-reduced-motion`: render on demand only (static pose), CSS animations disabled, 2D particles skipped.

### Rendering stability (anti-flicker rules)
- Never put `backdrop-filter`, `mix-blend-mode` or an animated `filter` over the live canvas: they are recomputed every 3D frame and toggling them creates / destroys GPU layers (flash). Use a denser tint instead.
- Scroll-driven visuals write `opacity` / `transform` directly on their own layer (see the scrim in `IndustrialBackdrop.tsx`); never set CSS variables on `<html>` per frame, never read layout (`scrollHeight`…) in the scroll path.
- The backdrop has a fixed `100lvh` height: the mobile address bar must not resize the canvas.
- Any canvas resize is redrawn in the same task (`FrameDriver`); DPR only steps down; resizes are debounced; models are never remounted by a quality change or by scrolling back.
- Shader details: floor-grid lines fade before they alias (anti-moiré), particles have a 1.5 px minimum size with alpha compensation.
### Readability rules
Models stay at the edges or deep in fog; a left-hand reading veil plus a scroll-driven
scrim (`--scene-dim`) darken the scene behind content. Keep new placements away from the
left half of the viewport, where page titles sit.
