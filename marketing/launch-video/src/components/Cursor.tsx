import { interpolate } from "remotion";
import { easeInOut, easeOut } from "../theme";

type Point = { x: number; y: number };

type CursorProps = {
  frame: number;
  /** Where it comes from and the click target (the arrow tip), in card px. */
  from: Point;
  to: Point;
  /** Lifecycle frames: appear, arrive, press, release, gone. */
  appear: number;
  arrive: number;
  press: number;
  release: number;
  gone: number;
};

const TIP = { x: 4, y: 3 };

/** Pointer with a lifecycle: enters, travels, presses, then fades out (no stale cursor). */
export const Cursor = ({ frame, from, to, appear, arrive, press, release, gone }: CursorProps) => {
  if (frame < appear || frame > gone) return null;
  const t = interpolate(frame, [appear, arrive], [0, 1], { easing: easeInOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const opacity = interpolate(frame, [appear, appear + 5, release + 4, gone], [0, 1, 1, 0], {
    easing: easeOut,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const down = frame >= press && frame < release;
  const scale = interpolate(frame, [press, press + 3], [1, 0.88], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <svg
      width={44}
      height={52}
      viewBox="0 0 22 26"
      style={{
        position: "absolute",
        left: x - TIP.x * 2,
        top: y - TIP.y * 2,
        opacity,
        transform: `scale(${down ? scale : 1})`,
        transformOrigin: `${TIP.x * 2}px ${TIP.y * 2}px`,
        filter: "drop-shadow(0 2px 3px hsl(222 47% 11% / 0.35))",
      }}
    >
      <path d="M4 3 L4 21 L8.6 16.6 L11.8 23.4 L14.6 22.1 L11.5 15.5 L17.8 15.3 Z" fill="#fff" stroke="hsl(222 47% 11%)" strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  );
};
