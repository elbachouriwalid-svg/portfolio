"use client";
import { createContext, useContext } from "react";

/**
 * Shared animation settings for every backdrop model.
 * - `still`  : prefers-reduced-motion → models hold a static, well-composed pose.
 * - `lite`   : mobile / low-power tier → fewer moving parts and cheaper updates.
 */
export interface BackdropMotion {
  still: boolean;
  lite: boolean;
}

export const MotionContext = createContext<BackdropMotion>({ still: false, lite: false });

export const useBackdropMotion = () => useContext(MotionContext);

/** Fixed timestamp used to pose models when motion is disabled. */
export const STILL_TIME = 2.4;

/**
 * Shared "process clock" so related equipment moves in step:
 * the valve-terminal solenoid that drives a cylinder switches exactly when
 * that cylinder strokes, safety LEDs follow the same machine cycle, etc.
 */
export const PROCESS_SPEED = 0.6;

/** Solenoid 14 energised (extend) when > 0. */
export const valveSignal = (t: number) => Math.sin(t * PROCESS_SPEED);

/** Cylinder rod position 0..1 — follows the valve with pneumatic lag (dwell at both ends). */
export const strokePosition = (t: number) => Math.tanh(Math.sin(t * PROCESS_SPEED - 0.35) * 3) * 0.5 + 0.5;

/** Linear-axis carriage position -1..1 (smooth point-to-point move with dwell). */
export const axisPosition = (t: number) => Math.tanh(Math.sin(t * 0.32) * 2.2) / Math.tanh(2.2);
