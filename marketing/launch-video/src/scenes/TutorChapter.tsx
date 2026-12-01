import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chapter, SubCaption, introFrames, useWindowArrival } from "../components/Chapter";
import { Cursor } from "../components/Cursor";
import { ScreenCamera, type CameraKey, type Projection } from "../components/ScreenCamera";
import { color, easeOut, fontFamily } from "../theme";

/**
 * The tutor chapter: cards "No more switching apps." / "Your AI tutor is already here.", then
 * the mistake -> the tutor opened from it -> why / quiz / step by step -> "Turn every mistake into progress."
 * The question (area under y = 4 - x^2 from -2 to 2 = 32/3 = 10 2/3, option B) is verified.
 * The review is the Standard test's (example data, capture/standard-mock.mjs): question 62 of 180.
 */
const CAP = {
  review: "captures/ch2-02-ask.png",
  panel: "captures/ch2-03-panel-open.png",
};

// Real frames of the tutor's reply (captured every 0.8s on 2026-11-28, complete, no error):
// 000-006 thinking, 007-009 arriving, 010 on is the whole reply as far as the panel shows it.
// [frame offset from streamStart, capture index]
const STREAM: Array<[number, number]> = [[0, 0], [10, 7], [28, 8], [46, 9], [64, 10]];
const streamSrc = (i: number) => `captures/ch2-04-stream-${String(i).padStart(3, "0")}.png`;

// Targets in capture CSS px (1440x900).
const ASK = { x: 706, y: 705, w: 278, h: 44 };
const PINNED = { x: 1105, y: 137, w: 311, h: 144 };
const WHY = { x: 1105, y: 334, w: 311, h: 56 };
const STEP = { x: 1105, y: 391, w: 311, h: 56 };
const QUIZ = { x: 1105, y: 448, w: 311, h: 56 };
// "x = -2 and x = 2" in step 1 of the reply (capture 010 on): the limits of integration.
const STEP_RESULT = { x: 1168, y: 558, w: 136, h: 26 };
// The panel starts here; the review column left of it is dimmed while the tutor talks.
const PANEL_LEFT = 1084;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Frame plan (local; 0 = 17.0s in the film)
// Frame plan (demo-local: 0 = the moment the chapter heading has docked)
const F = {
  toAsk: 34,
  askPress: 66,
  panelCut: 70,
  why: 82,
  quiz: 142,
  stepPress: 210,
  streamStart: 214,
  payoff: 324,
  end: 378,
};

const CARDS = ["No more switching apps.", "Your AI tutor is already here."];
/** Scene-local frames of the presses, for the sound layer. */
export const TUTOR_CUES = { ask: introFrames(CARDS) + F.askPress, step: introFrames(CARDS) + F.stepPress };

const REVIEW_KEYS: CameraKey[] = [
  // Opens below the page header, so no half-cut buttons at the top edge.
  { frame: 0, cx: 1056, cy: 312, s: 1.5 },
  { frame: F.toAsk, cx: 1056, cy: 306, s: 1.52 },
  { frame: F.toAsk + 18, cx: 1056, cy: 560, s: 1.5 },
];

const PANEL_KEYS: CameraKey[] = [
  // The panel opens at its own framing: no move on the cut itself.
  // 1.9x: the pinned question and the three options read on a phone.
  { frame: F.panelCut, cx: 1130, cy: 320, s: 1.9 },
  { frame: F.stepPress, cx: 1130, cy: 320, s: 1.9 },
  { frame: F.streamStart + 14, cx: 1145, cy: 300, s: 1.9 },
  // One pan per arrival, never a zoom-out.
  { frame: F.streamStart + 56, cx: 1145, cy: 300, s: 1.9 },
  { frame: F.streamStart + 74, cx: 1145, cy: 440, s: 1.9 },
  { frame: F.streamStart + 96, cx: 1145, cy: 440, s: 1.9 },
  { frame: F.streamStart + 114, cx: 1145, cy: 575, s: 1.9 },
];

const Outline = ({ p, rect, opacity }: { p: Projection; rect: { x: number; y: number; w: number; h: number }; opacity: number }) => (
  <div
    style={{
      position: "absolute",
      left: p.x(rect.x) - 6,
      top: p.y(rect.y) - 4,
      width: rect.w * p.s + 12,
      height: rect.h * p.s + 8,
      borderRadius: 12,
      border: `3px solid ${color.brandOrange}`,
      opacity,
    }}
  />
);

/** A focus cue with a lifecycle: in, hold, out before the next one. */
const cue = (frame: number, from: number, to: number) => {
  const fade = Math.min(6, Math.floor((to - from) / 3));
  return interpolate(frame, [from, from + fade, to - fade, to], [0, 1, 1, 0], clamp);
};

export const TutorChapter = () => (
  <Chapter cards={CARDS}>
    <TutorDemo />
  </Chapter>
);

const TutorDemo = () => {
  const frame = useCurrentFrame();
  const arrival = useWindowArrival();
  const toPanel = frame >= F.panelCut;
  const streamAt = [...STREAM].reverse().find(([at]) => frame >= F.streamStart + at);
  const panelLayer = frame < F.stepPress + 4 ? CAP.panel : streamAt ? streamSrc(streamAt[1]) : streamSrc(0);
  const dim = interpolate(frame, [F.streamStart, F.streamStart + 12], [0, 0.6], clamp);
  const underline = interpolate(frame, [F.payoff + 10, F.payoff + 22], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SubCaption text="Right where you got it wrong." enter={16} exit={F.panelCut - 2} />
      <SubCaption text="Ask why." enter={F.why} exit={F.quiz - 10} />
      <SubCaption text="Get quizzed on it." enter={F.quiz} exit={F.stepPress - 12} />
      <SubCaption text="See every step." enter={F.stepPress - 2} exit={F.payoff - 10} />
      <SubCaption text="Turn every mistake into progress." enter={F.payoff} exit={F.end - 6} />

      {!toPanel ? (
        <ScreenCamera frame={frame} keys={REVIEW_KEYS} layers={[{ src: CAP.review, opacity: 1 }]} offsetY={arrival.offsetY} opacity={arrival.opacity}>
          {(p) => (
            <Cursor
              frame={frame}
              from={{ x: 1000, y: 660 }}
              to={{ x: p.x(ASK.x + ASK.w / 2), y: p.y(ASK.y + ASK.h / 2) }}
              appear={F.toAsk + 6}
              arrive={F.askPress - 4}
              press={F.askPress}
              release={F.panelCut}
              gone={F.panelCut + 6}
            />
          )}
        </ScreenCamera>
      ) : (
        <ScreenCamera frame={frame} keys={PANEL_KEYS} layers={[{ src: panelLayer, opacity: 1 }]}>
          {(p) => (
            <>
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.max(0, p.x(PANEL_LEFT)), backgroundColor: color.card, opacity: dim }} />
              <Outline p={p} rect={PINNED} opacity={cue(frame, F.panelCut + 2, F.why)} />
              <Outline p={p} rect={WHY} opacity={cue(frame, F.why, F.quiz)} />
              <Outline p={p} rect={QUIZ} opacity={cue(frame, F.quiz, F.stepPress - 26)} />
              <Cursor
                frame={frame}
                from={{ x: p.x(1180), y: p.y(STEP.y) + 140 }}
                to={{ x: p.x(STEP.x + 120), y: p.y(STEP.y + STEP.h / 2) }}
                appear={F.stepPress - 20}
                arrive={F.stepPress - 4}
                press={F.stepPress}
                release={F.stepPress + 4}
                gone={F.stepPress + 10}
              />
              {frame >= F.payoff && (
                <div
                  style={{
                    position: "absolute",
                    left: p.x(STEP_RESULT.x),
                    top: p.y(STEP_RESULT.y + STEP_RESULT.h) + 2,
                    width: STEP_RESULT.w * p.s * underline,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: color.brandOrange,
                  }}
                />
              )}
            </>
          )}
        </ScreenCamera>
      )}
    </AbsoluteFill>
  );
};
