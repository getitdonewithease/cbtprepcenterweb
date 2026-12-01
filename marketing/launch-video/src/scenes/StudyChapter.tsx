import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chapter, SubCaption, useWindowArrival } from "../components/Chapter";
import { ScreenCamera, type CameraKey, type Projection } from "../components/ScreenCamera";
import { color, fontFamily } from "../theme";

/**
 * "Know what to study next.": cause and effect. The review's missed answers (real, grouped by subject) ->
 * the dashboard's Study next names the weak topic from those answers ->
 * the two next steps the card offers. Topic (staged locally): Integration (Area under a curve),
 * the same topic as the question the tutor explained.
 */
const CAP = {
  missed: "captures/ch2-02-ask.png",
  studyNext: "captures/ch3-04-study-next.png",
};

// Capture CSS px.
// The 14 Mathematics misses of the Standard test (62 ... 100), in the Missed view.
const MATHS_MISSES = { x: 266, y: 386, w: 334, h: 188 };
const TOPIC = { x: 272, y: 685, w: 606, h: 66 };
const PRACTISE = { x: 272, y: 770, w: 180, h: 44 };
const TEACH = { x: 272, y: 818, w: 233, h: 44 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const F = { study: 90, topic: 110, practise: 200, teach: 250, end: 306 };

const MISSED_KEYS: CameraKey[] = [
  { frame: 0, cx: 600, cy: 384, s: 1.5 },
  { frame: 30, cx: 590, cy: 376, s: 1.6 },
];
const STUDY_KEYS: CameraKey[] = [
  { frame: F.study, cx: 620, cy: 640, s: 1.3 },
  // 1.8x: the topic and both next steps read on a phone.
  { frame: F.study + 20, cx: 575, cy: 697, s: 1.8 },
];

const cue = (frame: number, from: number, to: number) => interpolate(frame, [from, from + 6, to - 6, to], [0, 1, 1, 0], clamp);

const Outline = ({ p, rect, opacity }: { p: Projection; rect: { x: number; y: number; w: number; h: number }; opacity: number }) => (
  <div
    style={{
      position: "absolute",
      left: p.x(rect.x) - 8,
      top: p.y(rect.y) - 6,
      width: rect.w * p.s + 16,
      height: rect.h * p.s + 12,
      borderRadius: 14,
      border: `3px solid ${color.brandOrange}`,
      opacity,
    }}
  />
);

export const StudyChapter = () => (
  <Chapter cards={["Know what to study next."]}>
    <StudyDemo />
  </Chapter>
);

const StudyDemo = () => {
  const frame = useCurrentFrame();
  const arrival = useWindowArrival();
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SubCaption text="Fasiti analyses every answer." enter={16} exit={F.study - 10} />
      <SubCaption text="We noticed you need more practice on Integration." enter={F.study + 6} exit={F.practise - 10} />
      <SubCaption text="Practise it now, or learn it first." enter={F.practise + 2} exit={F.end - 8} />

      {frame < F.study ? (
        <ScreenCamera frame={frame} keys={MISSED_KEYS} layers={[{ src: CAP.missed, opacity: 1 }]} offsetY={arrival.offsetY} opacity={arrival.opacity}>
          {(p) => <Outline p={p} rect={MATHS_MISSES} opacity={cue(frame, 26, F.study - 4)} />}
        </ScreenCamera>
      ) : (
        <ScreenCamera frame={frame} keys={STUDY_KEYS} layers={[{ src: CAP.studyNext, opacity: 1 }]}>
          {(p) => (
            <>
              <Outline p={p} rect={TOPIC} opacity={cue(frame, F.topic, F.practise)} />
              <Outline p={p} rect={PRACTISE} opacity={cue(frame, F.practise, F.teach)} />
              <Outline p={p} rect={TEACH} opacity={cue(frame, F.teach, F.end + 6)} />
            </>
          )}
        </ScreenCamera>
      )}
    </AbsoluteFill>
  );
};
