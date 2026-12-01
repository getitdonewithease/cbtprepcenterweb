import type { ReactNode } from "react";
import { Img, interpolate, staticFile } from "remotion";
import { color, easeInOut, shadowSoft } from "../theme";

/** Captures are 1440×900 CSS px taken at 2x. All overlay coordinates use these CSS px. */
export const SCREEN = { width: 1440, height: 900 } as const;

/**
 * The app window in the 16:9 frame: a fixed desktop shape (16:10, same as the captures),
 * centred under the text strip (chapter heading, then the sub-caption). Zooms happen inside it.
 */
export const WINDOW = { left: 376, top: 252, width: 1168, height: 730 } as const;

/** The text strip above the window: the docked chapter heading and the sub-caption row. */
export const STRIP = { headingCentre: 112, subTop: 166, subHeight: 64 } as const;

/** Scale that shows the whole desktop screen in the window. */
export const FULL = WINDOW.width / SCREEN.width;

export type CameraKey = { frame: number; cx: number; cy: number; s: number };

export type Projection = {
  /** CSS px on the screenshot → px inside the window. */
  x: (cssX: number) => number;
  y: (cssY: number) => number;
  s: number;
};

const interpolateKeys = (frame: number, keys: CameraKey[], field: "cx" | "cy" | "s") => {
  if (keys.length === 1) return keys[0][field];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame <= b.frame) {
      return interpolate(frame, [a.frame, b.frame], [a[field], b[field]], {
        easing: easeInOut,
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
  }
  return keys[keys.length - 1][field];
};

export const cameraAt = (frame: number, keys: CameraKey[]) => {
  const s = Math.max(FULL, interpolateKeys(frame, keys, "s"));
  const halfW = WINDOW.width / 2 / s;
  const halfH = WINDOW.height / 2 / s;
  // Keep the view inside the screenshot: never show past its edges.
  const clamp = (v: number, half: number, size: number) => Math.min(size - half, Math.max(half, v));
  const cx = clamp(interpolateKeys(frame, keys, "cx"), halfW, SCREEN.width);
  const cy = clamp(interpolateKeys(frame, keys, "cy"), halfH, SCREEN.height);
  const left = WINDOW.width / 2 - cx * s;
  const top = WINDOW.height / 2 - cy * s;
  const projection: Projection = { x: (v) => left + v * s, y: (v) => top + v * s, s };
  return { s, left, top, projection };
};

type Layer = { src: string; opacity: number };

type ScreenCameraProps = {
  frame: number;
  keys: CameraKey[];
  /** Real screenshots, bottom first; crossfade by opacity. */
  layers: Layer[];
  /** Window entrance offset (px) and opacity. */
  offsetY?: number;
  opacity?: number;
  /** CSS filter on the screenshots only (e.g. greyed-out "old way"). */
  filter?: string;
  children?: (p: Projection) => ReactNode;
};

/** A real desktop screenshot in a fixed 16:10 window, framed by a camera that zooms and pans. */
export const ScreenCamera = ({ frame, keys, layers, offsetY = 0, opacity = 1, filter, children }: ScreenCameraProps) => {
  const { s, left, top, projection } = cameraAt(frame, keys);
  return (
    <div
      style={{
        position: "absolute",
        left: WINDOW.left,
        top: WINDOW.top,
        width: WINDOW.width,
        height: WINDOW.height,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: color.card,
        boxShadow: shadowSoft,
        border: `1px solid ${color.border}`,
        transform: `translateY(${offsetY}px)`,
        opacity,
      }}
    >
      {layers.map((layer) => (
        <Img
          key={layer.src}
          src={staticFile(layer.src)}
          style={{ position: "absolute", left, top, width: SCREEN.width * s, height: SCREEN.height * s, opacity: layer.opacity, filter }}
        />
      ))}
      {children?.(projection)}
    </div>
  );
};

/** A fixed crop of a capture (for the opener's faded fragments). */
export const ScreenCrop = ({
  src,
  crop,
  scale,
  style,
}: {
  src: string;
  crop: { x: number; y: number; w: number; h: number };
  scale: number;
  style?: React.CSSProperties;
}) => (
  <div style={{ position: "absolute", width: crop.w * scale, height: crop.h * scale, overflow: "hidden", borderRadius: 20, ...style }}>
    <Img
      src={staticFile(src)}
      style={{ position: "absolute", left: -crop.x * scale, top: -crop.y * scale, width: SCREEN.width * scale, height: SCREEN.height * scale }}
    />
  </div>
);
