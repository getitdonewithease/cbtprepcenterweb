// Named easings, taken from the saas-product-demo-video skill's scaffold (MIT, noamdorr).
import { Easing } from "remotion";

export const easings = {
  /** Fast start, long settle: cards landing, the landing of a pull-back. */
  slowInLand: Easing.bezier(0.2, 0.9, 0.1, 1),
  /** Gentle: subtle moves, dissolves. */
  soft: Easing.bezier(0.25, 0.46, 0.45, 0.94),
  /** Quick and smooth: words rising out of a line mask. */
  maskReveal: Easing.bezier(0.33, 1, 0.68, 1),
  /** Gathers speed: an exit that is at full speed on the cut. */
  rampIn: Easing.bezier(0.45, 0, 0.85, 0.6),
  /** Leaves the cut at speed and settles: an entrance. */
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
};
