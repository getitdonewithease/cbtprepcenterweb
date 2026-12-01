import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { Chapter, SubCaption, introFrames, useWindowArrival } from "../components/Chapter";
import { Cursor } from "../components/Cursor";
import { ExampleNote } from "../components/ExampleNote";
import { FULL, ScreenCamera, type CameraKey, type Projection } from "../components/ScreenCamera";
import { color, easeOut, fontFamily } from "../theme";

const CAP = {
  summary: "captures/ch1-01-summary.png",
  testLate: "captures/ch1-04-test-late.png",
  testPicked: "captures/ch1-05-test-late-picked.png",
  underFive: "captures/ch1-06-under-5.png",
};

// Targets in capture CSS px (1440×900), measured from the captures.
const HOLD = { x: 176, y: 607, w: 256, h: 56 };
// The correct option (D, 45) of the filmed maths question, question 177 of 180: a delegation of 3
// from 5 men and 3 women with at least one of each = 5C2 x 3 + 5 x 3C2 = 30 + 15 = 45.
const OPTION_PICK = { x: 300, y: 507 };
// The real clock: "1:59:22" in the test capture, right edge at x 1233.
const CLOCK = { x: 1146, y: 16, w: 92, h: 33, right: 1233, baseline: 33 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Frame plan (local; 0 = 8.0s in the film)
const F = {
  cardIn: 0,
  zoomHold: 18,
  toHold: 56,
  holdPress: 76,
  holdDone: 103,
  toTest: 114,
  pick: 136,
  toClock: 176,
  ffStart: 196,
  ffEnd: 220,
  toBanner: 232,
  end: 294,
};

const CARDS = ["Practise the exam."];
/** Scene-local frames of the presses, for the sound layer. */
export const SPEED_CUES = { holdPress: introFrames(CARDS) + F.holdPress, pick: introFrames(CARDS) + F.pick - 2 };

// Whole desktop screen first (FULL), then Smart Zoom inside the fixed 16:10 window.
// Then the clock and the 180 questions, then close on Hold to start (1.8x, readable on a phone).
const SUMMARY_KEYS: CameraKey[] = [
  { frame: 0, cx: 720, cy: 450, s: FULL },
  { frame: F.zoomHold, cx: 720, cy: 450, s: FULL },
  { frame: 40, cx: 480, cy: 300, s: 1.5 },
  { frame: F.toHold, cx: 480, cy: 300, s: 1.5 },
  { frame: F.toHold + 16, cx: 476, cy: 540, s: 1.8 },
];

const TEST_KEYS: CameraKey[] = [
  { frame: F.toTest, cx: 600, cy: 400, s: 1.0 },
  { frame: F.toTest + 16, cx: 544, cy: 380, s: 1.2 },
  { frame: F.toClock, cx: 544, cy: 380, s: 1.2 },
  // The whole clock (the real "1:59:22" and the red "4:30") at 2x...
  { frame: F.ffStart - 4, cx: 1100, cy: 150, s: 2.0 },
  { frame: F.toBanner + 8, cx: 1100, cy: 150, s: 2.0 },
  // ...then along the notice to its start, so "Under 5 minutes left. 3 still blank." reads whole.
  { frame: F.toBanner + 30, cx: 410, cy: 190, s: 1.8 },
];

/** Code replica of the real Hold to start button, drawn over its own rectangle while held. */
const HoldButton = ({ p, progress, pressed }: { p: Projection; progress: number; pressed: boolean }) => (
  <div
    style={{
      position: "absolute",
      left: p.x(HOLD.x),
      top: p.y(HOLD.y),
      width: HOLD.w * p.s,
      height: HOLD.h * p.s,
      borderRadius: 12 * p.s,
      overflow: "hidden",
      backgroundColor: color.primary,
      color: color.primaryForeground,
      fontSize: 18 * p.s,
      fontWeight: 600,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transform: `scale(${pressed ? 0.98 : 1})`,
    }}
  >
    <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${progress * 100}%`, backgroundColor: "hsl(222 47% 11% / 0.25)" }} />
    <span style={{ position: "relative" }}>{progress >= 1 ? "Starting…" : "Keep holding…"}</span>
  </div>
);

/** The clock running forward fast, drawn over the real clock until the real under-5 capture takes over. */
const FastClock = ({ p, frame }: { p: Projection; frame: number }) => {
  const t = interpolate(frame, [F.ffStart, F.ffEnd], [0, 1], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });
  const secs = Math.round(interpolate(t, [0, 1], [1 * 3600 + 59 * 60 + 20, 4 * 60 + 30]));
  // As the app's clock shows it: 1:31:05, 4:11.
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  const text = h ? `${h}:${pad(m)}:${pad(secs % 60)}` : `${m}:${pad(secs % 60)}`;
  // Hex forms of foreground and brand-text (interpolateColors cannot parse space-separated hsl()).
  const ink = interpolateColors(frame, [F.ffEnd - 6, F.ffEnd], ["#0f1729", "#c03f0c"]);
  return (
    <div
      style={{
        position: "absolute",
        left: p.x(CLOCK.x),
        top: p.y(CLOCK.y),
        width: CLOCK.w * p.s,
        height: CLOCK.h * p.s,
        backgroundColor: color.card,
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        paddingRight: (CLOCK.x + CLOCK.w - CLOCK.right) * p.s,
        fontSize: 22 * p.s,
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
        letterSpacing: "0.01em",
        color: ink,
        boxSizing: "border-box",
      }}
    >
      {text}
    </div>
  );
};

/** The exam: "Practise the exam." then the real pre-test page, the test and its clock. */
export const SpeedChapter = () => (
  <Chapter cards={CARDS}>
    <SpeedDemo />
  </Chapter>
);

const SpeedDemo = () => {
  const frame = useCurrentFrame();
  const arrival = useWindowArrival();

  const toTest = frame >= F.toTest ? 1 : 0;
  const holdProgress = interpolate(frame, [F.holdPress, F.holdDone], [0, 1], clamp);
  // A real UI updates instantly on click: hard cut, no crossfade (avoids ghosted tab counts).
  const pickedOpacity = frame >= F.pick + 2 ? 1 : 0;
  const underFiveOpacity = interpolate(frame, [F.toBanner + 4, F.toBanner + 10], [0, 1], clamp);
  const fastClockVisible = frame >= F.ffStart - 1 && frame < F.toBanner + 12;

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SubCaption text="Two hours. 180 questions. Your clock." enter={16} exit={F.toClock - 12} />
      <SubCaption text="Feel the pressure before exam day." enter={F.ffStart - 4} exit={F.end - 18} />

      {frame < F.toTest && (
        <ScreenCamera
          frame={frame}
          keys={SUMMARY_KEYS}
          layers={[{ src: CAP.summary, opacity: 1 }]}
          opacity={(1 - toTest) * arrival.opacity}
          offsetY={arrival.offsetY}
        >
          {(p) => (
            <>
              {frame >= F.holdPress && <HoldButton p={p} progress={holdProgress} pressed={frame < F.holdDone} />}
              <Cursor
                frame={frame}
                from={{ x: 1000, y: 680 }}
                to={{ x: p.x(HOLD.x + HOLD.w / 2), y: p.y(HOLD.y + HOLD.h / 2) }}
                appear={F.toHold + 2}
                arrive={F.holdPress - 4}
                press={F.holdPress}
                release={F.holdDone}
                gone={F.holdDone + 14}
              />
            </>
          )}
        </ScreenCamera>
      )}

      {frame >= F.toTest && (
        <ScreenCamera
          frame={frame}
          keys={TEST_KEYS}
          opacity={toTest}
          layers={[
            { src: CAP.testLate, opacity: 1 },
            { src: CAP.testPicked, opacity: pickedOpacity },
            { src: CAP.underFive, opacity: underFiveOpacity },
          ]}
        >
          {(p) => (
            <>
              <Cursor
                frame={frame}
                from={{ x: 1040, y: 660 }}
                to={{ x: p.x(OPTION_PICK.x), y: p.y(OPTION_PICK.y) }}
                appear={F.pick - 18}
                arrive={F.pick - 4}
                press={F.pick - 2}
                release={F.pick + 4}
                gone={F.pick + 20}
              />
              {fastClockVisible && <FastClock p={p} frame={frame} />}
            </>
          )}
        </ScreenCamera>
      )}

      <ExampleNote from={12} until={120} />
    </AbsoluteFill>
  );
};
