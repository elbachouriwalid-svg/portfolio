"use client";
import { useMemo } from "react";
import { useMaterials } from "../materials";
import { LedBank, ioFlicker } from "../parts";

/**
 * Modular PLC station on a 35 mm DIN rail: power supply, CPU with display
 * and status LEDs, a bank of digital I/O modules whose channel LEDs flicker
 * like a live process — plus a compact variable-frequency drive.
 * Generic anthracite housings, no manufacturer branding.
 */
const IO_COUNT = 6;
const LEDS_PER_IO = 8;

export function PlcRack() {
  const m = useMaterials();

  /* module layout along the rail (x positions + widths) */
  const layout = useMemo(() => {
    const mods: { x: number; w: number; kind: "psu" | "cpu" | "io" }[] = [];
    let x = -1.25;
    const push = (w: number, kind: "psu" | "cpu" | "io") => {
      mods.push({ x: x + w / 2, w, kind });
      x += w + 0.012;
    };
    push(0.3, "psu");
    push(0.4, "cpu");
    for (let i = 0; i < IO_COUNT; i++) push(0.19, "io");
    return mods;
  }, []);

  /* I/O channel LEDs of every module: one instanced draw call, flickering like a live process */
  const ioLeds = useMemo(
    () =>
      layout
        .filter((mod) => mod.kind === "io")
        .flatMap((mod) =>
          Array.from({ length: LEDS_PER_IO }, (_, k) => [mod.x - 0.045, 0.27 - k * 0.055, 0.263] as [number, number, number])
        ),
    [layout]
  );
  const cpuX = layout[1].x;

  return (
    <group>
      {/* DIN rail */}
      <mesh material={m.aluminium} position={[0, 0, -0.27]}>
        <boxGeometry args={[2.9, 0.18, 0.015]} />
      </mesh>
      <mesh material={m.aluminium} position={[0, 0.085, -0.255]}>
        <boxGeometry args={[2.9, 0.012, 0.04]} />
      </mesh>
      <mesh material={m.aluminium} position={[0, -0.085, -0.255]}>
        <boxGeometry args={[2.9, 0.012, 0.04]} />
      </mesh>

      {layout.map((mod, i) => {
        const h = mod.kind === "io" ? 0.78 : 0.82;
        return (
          <group key={i} position={[mod.x, 0, 0]}>
            <mesh material={m.plcHousing}>
              <boxGeometry args={[mod.w, h, 0.5]} />
            </mesh>
            {/* front cover */}
            <mesh material={m.plcFront} position={[0, -0.02, 0.255]}>
              <boxGeometry args={[mod.w - 0.03, h - 0.14, 0.012]} />
            </mesh>
            {/* label strip */}
            <mesh material={m.aluminium} position={[0, h / 2 - 0.05, 0.252]}>
              <boxGeometry args={[mod.w - 0.04, 0.035, 0.006]} />
            </mesh>

            {mod.kind === "psu" && (
              <>
                <mesh material={m.ledGreen} position={[0.08, 0.28, 0.263]}>
                  <boxGeometry args={[0.025, 0.025, 0.006]} />
                </mesh>
                {[-0.08, 0, 0.08].map((x) => (
                  <mesh key={x} material={m.blackOxide} position={[x, -0.3, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.022, 0.022, 0.02, 10]} />
                  </mesh>
                ))}
              </>
            )}

            {mod.kind === "cpu" && (
              <>
                <mesh material={m.screen} position={[0, 0.16, 0.263]}>
                  <boxGeometry args={[0.24, 0.16, 0.006]} />
                </mesh>
                <mesh material={m.ledGreen} position={[-0.12, 0.33, 0.263]}>
                  <boxGeometry args={[0.04, 0.016, 0.006]} />
                </mesh>
                <mesh material={m.ledOff} position={[-0.06, 0.33, 0.263]}>
                  <boxGeometry args={[0.04, 0.016, 0.006]} />
                </mesh>
                {/* ethernet ports */}
                {[-0.07, 0.07].map((x) => (
                  <mesh key={x} material={m.darkGraphite} position={[x, -0.25, 0.263]}>
                    <boxGeometry args={[0.09, 0.08, 0.01]} />
                  </mesh>
                ))}
                <mesh material={m.hoseBlue} position={[-0.07, -0.25, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.018, 0.018, 0.08, 8]} />
                </mesh>
              </>
            )}

          </group>
        );
      })}
      <LedBank positions={ioLeds} pattern={ioFlicker} interval={0.35} />
      {/* CPU maintenance LED (blinking) */}
      <LedBank
        positions={[[cpuX, 0.33, 0.263]]}
        size={[0.04, 0.016, 0.006]}
        colors={["#20262C", "#36C5F0"]}
        pattern={(t) => (Math.sin(t * 3) > 0 ? 1 : 0)}
        interval={0.1}
      />

      {/* Variable-frequency drive mounted beside the rack */}
      <group position={[2.05, -0.15, -0.05]}>
        <mesh material={m.plcHousing}>
          <boxGeometry args={[0.55, 1.25, 0.5]} />
        </mesh>
        {/* heat-sink fins on the side */}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} material={m.aluminium} position={[0.29, -0.5 + i * 0.125, -0.05]}>
            <boxGeometry args={[0.035, 0.05, 0.42]} />
          </mesh>
        ))}
        <mesh material={m.plcFront} position={[0, 0.05, 0.255]}>
          <boxGeometry args={[0.47, 1.05, 0.012]} />
        </mesh>
        {/* operator panel */}
        <mesh material={m.darkGraphite} position={[0, 0.34, 0.27]}>
          <boxGeometry args={[0.3, 0.34, 0.03]} />
        </mesh>
        <mesh material={m.screen} position={[0, 0.4, 0.287]}>
          <boxGeometry args={[0.22, 0.12, 0.004]} />
        </mesh>
        {[-0.07, 0, 0.07].map((x) => (
          <mesh key={x} material={x === 0 ? m.ledCyan : m.aluminium} position={[x, 0.26, 0.29]}>
            <boxGeometry args={[0.045, 0.03, 0.01]} />
          </mesh>
        ))}
        <mesh material={m.ledGreen} position={[0.18, 0.55, 0.263]}>
          <boxGeometry args={[0.025, 0.025, 0.006]} />
        </mesh>
      </group>
    </group>
  );
}
