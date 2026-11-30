import { interpolate, useCurrentFrame } from "remotion";
import { color } from "../theme";
import { WINDOW } from "./ScreenCamera";

/** One quiet disclaimer, shown where results could be read as real (not a tag on every scene). */
export const ExampleNote = ({ from, until }: { from: number; until: number }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [from, from + 10, until - 8, until], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (t <= 0) return null;
  return (
    <div style={{ position: "absolute", left: WINDOW.left, top: WINDOW.top + WINDOW.height + 22, fontSize: 36, fontWeight: 600, color: color.mutedForeground, opacity: t }}>
      UI shown with example data.
    </div>
  );
};
