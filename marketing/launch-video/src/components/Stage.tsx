import { createContext, useContext, type ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { easings } from "../easings";
import { color } from "../theme";

/**
 * A scene's camera across its cuts (after the saas-product-demo-video skill's Stage):
 * - enter: arrives from slightly small and soft, leaving the cut at speed and settling;
 * - hold: an even, linear drift so a held frame never sits dead still;
 * - exit: a push that accelerates into the cut, at full speed on the last frame.
 * The cut itself stays one frame, so nothing overlaps between scenes.
 */
type StageInfo = { duration: number; exitFrames: number };
const StageContext = createContext<StageInfo | null>(null);
export const useStage = () => useContext(StageContext);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type StageProps = {
  duration: number;
  children: ReactNode;
  enter?: "push" | "none";
  exit?: "push" | "none";
  /** Total linear drift over the scene, as a scale gain (0.02 = 2%). */
  drift?: number;
};

export const ENTER_FRAMES = 10;
export const EXIT_FRAMES = 10;

export const Stage = ({ duration, children, enter = "push", exit = "push", drift = 0.02 }: StageProps) => {
  const frame = useCurrentFrame();
  const inT = enter === "push" ? easings.arrive(interpolate(frame, [0, ENTER_FRAMES], [0, 1], clamp)) : 1;
  const outT = exit === "push" ? easings.rampIn(interpolate(frame, [duration - EXIT_FRAMES, duration - 1], [0, 1], clamp)) : 0;
  const scale = (0.92 + 0.08 * inT) * (1 + drift * (frame / duration)) * (1 + 0.14 * outT);
  const blur = 3 * (1 - inT) + 5 * outT;
  return (
    <StageContext.Provider value={{ duration, exitFrames: exit === "push" ? EXIT_FRAMES : 0 }}>
      <AbsoluteFill style={{ backgroundColor: color.background, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${scale})`, filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    </StageContext.Provider>
  );
};
