import { Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

// Light theme tokens copied from design-system/fasiti/MASTER.md (.fasiti-theme in src/index.css).
export const color = {
  background: "hsl(228 33% 97%)",
  foreground: "hsl(222 47% 11%)",
  card: "hsl(0 0% 100%)",
  primary: "hsl(17 88% 40%)",
  primaryForeground: "hsl(0 0% 100%)",
  muted: "hsl(220 30% 94%)",
  mutedForeground: "hsl(215 19% 35%)",
  border: "hsl(220 24% 88%)",
  brandOrange: "hsl(21 90% 48%)",
  brandText: "hsl(17 88% 40%)",
};

export const shadowSoft = "0 1px 2px hsl(222 47% 11% / 0.06), 0 12px 32px -14px hsl(222 47% 11% / 0.2)";

export const { fontFamily } = loadFont("normal", { weights: ["400", "600", "700", "800"], subsets: ["latin"] });

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** UI entrances (MASTER.md brand ease). */
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
/** Camera moves and on-screen movement. */
export const easeInOut = Easing.bezier(0.77, 0, 0.175, 1);

export const sec = (s: number) => Math.round(s * FPS);
