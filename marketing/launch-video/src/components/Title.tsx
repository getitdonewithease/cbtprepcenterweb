import type { CSSProperties } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { easings } from "../easings";
import { useStage } from "./Stage";

/**
 * The one text move for every caption and headline in the film (after the skill's Title,
 * display-size variant): words rise out of their line's edge on a slight tilt, and leave
 * together, down and tilted the other way, just before the scene's exit or at `exitAt`.
 * Each line is its own mask: break lines with "\n" (no wrapping). One weight, no coloured word.
 */
type TitleProps = {
  text: string;
  /** Frame the first word starts rising. Omit: present on frame 0 (the cut lands on it). */
  enterAt?: number;
  /** Frame the words start leaving. Default: before the Stage's exit; "never": stay to the cut. */
  exitAt?: number | "never";
  style?: CSSProperties;
  align?: "left" | "center";
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RISE = 17;
const WORD_GAP = 2.2;
const LINE_GAP = 9;
const EXIT = 11;

export const Title = ({ text, enterAt, exitAt, style, align = "left" }: TitleProps) => {
  const frame = useCurrentFrame();
  const stage = useStage();
  // Default: leave as the Stage's push exit starts, so words go with the camera, not before it.
  const leaveAt = exitAt === "never" ? null : exitAt ?? (stage && stage.exitFrames > 0 ? stage.duration - stage.exitFrames - 4 : null);
  const lines = text.split("\n").map((l) => l.split(" ").filter(Boolean));

  return (
    <div style={{ textAlign: align, ...style }}>
      {lines.map((words, li) => {
        const out = leaveAt === null ? 0 : easings.rampIn(interpolate(frame, [leaveAt + li * 1.2, leaveAt + li * 1.2 + EXIT], [0, 1], clamp));
        return (
          <div
            key={li}
            style={{
              overflow: "hidden",
              padding: "0.12em 40px 0.3em 14px",
              margin: "-0.12em -40px -0.3em -14px",
              perspective: 1100,
              whiteSpace: "nowrap",
            }}
          >
            {words.map((w, wi) => {
              const start = enterAt === undefined ? -Infinity : enterAt + li * LINE_GAP + wi * WORD_GAP;
              const p = enterAt === undefined ? 1 : easings.maskReveal(interpolate(frame, [start, start + RISE], [0, 1], clamp));
              const y = (1 - p) * 118 + out * 118;
              const tilt = (1 - p) * -52 + out * 40;
              return (
                <span
                  key={wi}
                  style={{
                    display: "inline-block",
                    marginRight: wi === words.length - 1 ? 0 : "0.25em",
                    transform: `translateY(${y.toFixed(2)}%) rotateX(${tilt.toFixed(2)}deg)`,
                    transformOrigin: "50% 100%",
                    visibility: p <= 0 ? "hidden" : "visible",
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
