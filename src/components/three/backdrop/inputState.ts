/**
 * Mutable, non-React input state shared between DOM listeners and the
 * render loop (avoids re-rendering React on every scroll / mouse event).
 */
export const inputState = {
  /** Normalised pointer, -1..1 on both axes (y up). */
  px: 0,
  py: 0,
  /** Scroll position expressed in viewport heights (0 = top of page). */
  scroll: 0,
  /**
   * Page progress 0..1 (0 = top, 1 = bottom). Stays 0 on pages that can barely
   * scroll, so they keep their hero composition.
   */
  progress: 0,
};
