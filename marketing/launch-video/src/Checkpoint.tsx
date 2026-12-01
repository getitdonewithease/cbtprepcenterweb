import { AbsoluteFill, Sequence } from "remotion";
import { OpenerReveal } from "./scenes/OpenerReveal";
import { SpeedChapter } from "./scenes/SpeedChapter";
import { SCENES } from "./timing";
import { color, fontFamily } from "./theme";

/** Opener, reveal and chapter 1: the first review clip (0–18s). */
export const Checkpoint = () => (
  <AbsoluteFill style={{ backgroundColor: color.background, fontFamily }}>
    <Sequence from={SCENES.openerReveal.from} durationInFrames={SCENES.openerReveal.duration}>
      <OpenerReveal />
    </Sequence>
    <Sequence from={SCENES.speed.from} durationInFrames={SCENES.speed.duration}>
      <SpeedChapter />
    </Sequence>
  </AbsoluteFill>
);
