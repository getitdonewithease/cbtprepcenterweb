import { useId } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { LOGO } from "../brand/logo";
import { easings } from "../easings";

/**
 * The film's one signature move, "arrive at the doorway", built from the real Threshold logo:
 * 1. the arch grows up from its two feet (the doorway is built),
 * 2. the dot (you) drops into the doorway and settles with a 4% overshoot,
 * 3. the letters of the wordmark rise into place one after another.
 * Ends on the exact logo from design-system/fasiti/logo/final. No tile or background behind it.
 */
type LogoBuildProps = {
  layout: "horizontal" | "stacked";
  /** Rendered height in px. */
  height: number;
  /** Frame the build starts. Omit: the finished logo, no animation. */
  startAt?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// Arch bounds in symbol units (from its path): x 40-216, top of the curve y 37, feet at y 213.
const ARCH = { x: 40, top: 37, feet: 213, w: 176 };
const ARCH_FRAMES = 15;
const DOT_AT = 11;
const LETTERS_AT = 17;
const LETTER_GAP = 2.2;
const LETTER_RISE = 14;

/** Frames from the build's start to the dot landing in the doorway (its lowest point): the hit. */
export const LOGO_DOT_LANDS = DOT_AT + 7;

export const LOGO_BUILD_FRAMES = LETTERS_AT + LETTER_GAP * (LOGO.letters.length - 1) + LETTER_RISE;

export const LogoBuild = ({ layout, height, startAt }: LogoBuildProps) => {
  const frame = useCurrentFrame();
  const id = useId().replace(/:/g, "");
  const lockup = LOGO[layout];
  const [, , vbW, vbH] = lockup.viewBox;
  const f = startAt === undefined ? Infinity : frame - startAt;

  // 1. The arch rises from its feet.
  const arch = easings.arrive(interpolate(f, [0, ARCH_FRAMES], [0, 1], clamp));
  const archH = (ARCH.feet - ARCH.top + 2) * arch;
  // 2. The dot drops in and settles (4% of the arch height past its rest, then back).
  const dotY = interpolate(f, [DOT_AT, DOT_AT + 7, DOT_AT + 11], [-64, 4, 0], { ...clamp, easing: easings.soft });
  const dotOpacity = interpolate(f, [DOT_AT, DOT_AT + 3], [0, 1], clamp);

  return (
    <svg viewBox={`0 0 ${vbW} ${vbH}`} height={height} width={(height * vbW) / vbH} style={{ overflow: "visible" }} role="img" aria-label="Fasiti">
      <defs>
        <clipPath id={`arch-${id}`}>
          <rect x={ARCH.x - 2} y={ARCH.feet + 2 - archH} width={ARCH.w + 4} height={archH} />
        </clipPath>
        <clipPath id={`word-${id}`}>
          <rect x={-10} y={-12} width={420} height={128} />
        </clipPath>
      </defs>

      <g transform={`translate(${lockup.symbol.x} ${lockup.symbol.y}) scale(${lockup.symbol.s})`} fill={LOGO.symbolFill}>
        <path d={LOGO.arch} clipPath={`url(#arch-${id})`} />
        <circle cx={LOGO.dot.cx} cy={LOGO.dot.cy + dotY} r={LOGO.dot.r} opacity={dotOpacity} />
      </g>

      <g transform={`translate(${lockup.wordmark.x} ${lockup.wordmark.y}) scale(${lockup.wordmark.s})`} fill={LOGO.wordmarkFill}>
        <g clipPath={`url(#word-${id})`}>
          {LOGO.letters.map((d, i) => {
            const start = LETTERS_AT + i * LETTER_GAP;
            const p = easings.maskReveal(interpolate(f, [start, start + LETTER_RISE], [0, 1], clamp));
            return <path key={i} d={d} transform={`translate(0 ${((1 - p) * 118).toFixed(2)})`} />;
          })}
        </g>
      </g>
    </svg>
  );
};
