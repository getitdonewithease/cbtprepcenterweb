import type { ReactNode } from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { color, easeInOut, easeOut } from "../theme";
import { STRIP } from "./ScreenCamera";
import { Title } from "./Title";

/**
 * Read, then watch. A chapter opens on its card(s) alone in the centre; the last card then
 * glides up and docks above the app window as the chapter's heading, and the demo arrives
 * under it. Sub-captions (SubCaption) change beneath the heading as the demo goes on.
 */
export const DOCK_FRAMES = 14;
// Title timing (components/Title.tsx): words start 2.2 frames apart and take 17 frames to land.
const landOf = (text: string) => 2 + 2.2 * (text.split(" ").length - 1) + 17;
/** A card that leaves rests 1s after its last word lands; the last card rests 0.4s, then docks. */
const LEAVING_REST = 30;
const LAST_REST = 12;
const EXIT_FRAMES = 11;
const cardFrames = (text: string, last: boolean) =>
  Math.ceil(landOf(text) + (last ? LAST_REST : LEAVING_REST + EXIT_FRAMES));
const cardStarts = (cards: string[]) => {
  let at = 0;
  return cards.map((text, i) => {
    const from = at;
    at += cardFrames(text, i === cards.length - 1);
    return from;
  });
};
/** Frames before the demo starts, for a chapter with these centre cards. */
export const introFrames = (cards: string[]) => cards.reduce((n, text, i) => n + cardFrames(text, i === cards.length - 1), 0) + DOCK_FRAMES;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CENTRE_SIZE = 120;
const DOCKED_SCALE = 0.5;

export const ChapterHeading = ({ cards }: { cards: string[] }) => {
  const frame = useCurrentFrame();
  const starts = cardStarts(cards);
  const dockAt = introFrames(cards) - DOCK_FRAMES;
  const d = easeInOut(interpolate(frame, [dockAt - 4, dockAt - 4 + DOCK_FRAMES], [0, 1], clamp));
  const y = interpolate(d, [0, 1], [540, STRIP.headingCentre]);
  const scale = interpolate(d, [0, 1], [1, DOCKED_SCALE]);

  return (
    <>
      {cards.map((text, i) => {
        const last = i === cards.length - 1;
        const from = starts[i];
        const leaveAt = from + Math.ceil(landOf(text) + LEAVING_REST);
        if (frame < from - 1 || (!last && frame > leaveAt + EXIT_FRAMES + 2)) return null;
        return (
          <div
            key={text}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: (last ? y : 540) - CENTRE_SIZE * 0.6,
              display: "flex",
              justifyContent: "center",
              transform: `scale(${last ? scale : 1})`,
              transformOrigin: "50% 60%",
              fontSize: CENTRE_SIZE,
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.08,
              color: color.foreground,
            }}
          >
            <Title text={text} enterAt={from + 2} exitAt={last ? "never" : leaveAt} align="center" />
          </div>
        );
      })}
    </>
  );
};

/** A sub-caption under the docked heading: smaller, lighter, slate. One line, changed only at UI pauses. */
export const SubCaption = ({ text, enter, exit }: { text: string; enter: number; exit: number }) => {
  const frame = useCurrentFrame();
  if (frame < enter - 1 || frame > exit + 14) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: STRIP.subTop,
        height: STRIP.subHeight,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 52,
        fontWeight: 500,
        letterSpacing: "-0.01em",
        color: color.mutedForeground,
      }}
    >
      <Title text={text} enterAt={enter} exitAt={exit} align="center" />
    </div>
  );
};

/** The window arriving under the docked heading (demo-local frames). */
export const useWindowArrival = () => {
  const frame = useCurrentFrame();
  const t = easeOut(interpolate(frame, [0, 14], [0, 1], clamp));
  return { offsetY: (1 - t) * 90, opacity: t };
};

/** A chapter: its card(s) and heading, then the demo from the moment the heading docks. */
export const Chapter = ({ cards, children }: { cards: string[]; children: ReactNode }) => (
  <AbsoluteFill>
    <Sequence from={introFrames(cards)} layout="none">
      {children}
    </Sequence>
    <ChapterHeading cards={cards} />
  </AbsoluteFill>
);
