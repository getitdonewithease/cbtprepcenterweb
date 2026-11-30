import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chapter, introFrames, useWindowArrival } from "../components/Chapter";
import { ExampleNote } from "../components/ExampleNote";
import { ScreenCamera, STRIP, type CameraKey, type Projection } from "../components/ScreenCamera";
import { color, easeOut, fontFamily } from "../theme";

/**
 * The mark, then the history chart with the three full tests ringed in order. Example data
 * (capture/standard-mock.mjs): the account's three four-subject tests shown as Full UTME
 * practices marked 160, 237 and 304 out of 400 (the owner's figures). The chart plots marks ÷ 4.
 * The two partial practice tests from 21 Nov stay on the chart, dimmed.
 */
const CAP = {
  result: "captures/ch3-01-result.png",
  history: "captures/ch3-02-history-all.png",
};

// Capture CSS px, measured from the chart's own circles.
const SCORE = { x: 272, y: 168, w: 125, h: 72 };
const MARK = 304;
const FULL_TESTS = [
  { x: 312, y: 262, label: "160" },
  { x: 668, y: 228, label: "237" },
  { x: 1024, y: 198, label: "304 / 400" },
];
const PARTIAL_TESTS = [
  { x: 539, y: 297 },
  { x: 544, y: 332 },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const F = { history: 70, ring: [100, 135, 170], end: 260 };
/** The count lands on its last value here (CountUp). */
const COUNT_LANDS = 26;
const CARDS = ["Watch your score climb."];
export const SCORE_CUES = { countLands: introFrames(CARDS) + COUNT_LANDS };

const RESULT_KEYS: CameraKey[] = [
  // The whole result: the sentence above the mark to "Go through the 41 you missed".
  { frame: 0, cx: 520, cy: 244, s: 1.9 },
  { frame: 30, cx: 520, cy: 240, s: 2.0 },
];
// The chart fills the window: axis labels to the last point.
const HISTORY_KEYS: CameraKey[] = [
  { frame: F.history, cx: 660, cy: 262, s: 1.38 },
  { frame: F.history + 40, cx: 650, cy: 258, s: 1.45 },
];

/** The real mark counts up over its own number, starting a frame before the cut. */
const CountUp = ({ p, frame }: { p: Projection; frame: number }) => {
  const t = interpolate(frame, [-2, COUNT_LANDS], [0, 1], { ...clamp, easing: easeOut });
  if (t >= 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: p.x(SCORE.x) - 4,
        top: p.y(SCORE.y),
        width: SCORE.w * p.s + 8,
        height: SCORE.h * p.s,
        backgroundColor: color.card,
        fontSize: 76 * p.s,
        lineHeight: `${SCORE.h * p.s}px`,
        fontWeight: 800,
        letterSpacing: "-0.04em",
        fontVariantNumeric: "tabular-nums",
        color: color.foreground,
        paddingLeft: 4,
        boxSizing: "border-box",
      }}
    >
      {Math.round(MARK * t)}
    </div>
  );
};

const Ring = ({ p, x, y, at, frame }: { p: Projection; x: number; y: number; at: number; frame: number }) => {
  const t = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: easeOut });
  if (t <= 0) return null;
  const r = 14 * (0.7 + 0.3 * t);
  return (
    <div
      style={{
        position: "absolute",
        left: p.x(x) - r,
        top: p.y(y) - r,
        width: r * 2,
        height: r * 2,
        borderRadius: r,
        border: `4px solid ${color.brandOrange}`,
        backgroundColor: color.card,
        opacity: t,
        transform: `scale(${1 + 0.05 * (1 - t)})`,
      }}
    >
      <div style={{ position: "absolute", left: r - 5, top: r - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: color.brandOrange }} />
    </div>
  );
};

/** The three values counted in the caption lane as each point is ringed. */
const Steps = ({ frame }: { frame: number }) => (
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
      gap: 18,
      fontSize: 42,
      fontWeight: 700,
      letterSpacing: "-0.03em",
      fontVariantNumeric: "tabular-nums",
      color: color.foreground,
    }}
  >
    {FULL_TESTS.map((t, i) => {
      const v = interpolate(frame, [F.ring[i], F.ring[i] + 8], [0, 1], { ...clamp, easing: easeOut });
      return (
        <span key={t.label} style={{ opacity: v, transform: `translateY(${(1 - v) * 18}px)`, display: "inline-flex", gap: 18 }}>
          {i > 0 && <span style={{ color: color.mutedForeground, fontWeight: 600 }}>→</span>}
          {t.label}
        </span>
      );
    })}
  </div>
);

export const ScoreChapter = () => (
  <Chapter cards={CARDS}>
    <ScoreDemo />
  </Chapter>
);

const ScoreDemo = () => {
  const frame = useCurrentFrame();
  const arrival = useWindowArrival();
  return (
    <AbsoluteFill style={{ fontFamily }}>
      {frame < F.history ? (
        <ScreenCamera frame={frame} keys={RESULT_KEYS} layers={[{ src: CAP.result, opacity: 1 }]} offsetY={arrival.offsetY} opacity={arrival.opacity}>
          {(p) => <CountUp p={p} frame={frame} />}
        </ScreenCamera>
      ) : (
        <ScreenCamera frame={frame} keys={HISTORY_KEYS} layers={[{ src: CAP.history, opacity: 1 }]}>
          {(p) => (
            <>
              {PARTIAL_TESTS.map((d) => (
                <div key={`${d.x}-${d.y}`} style={{ position: "absolute", left: p.x(d.x) - 9, top: p.y(d.y) - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: color.card, opacity: 0.7 }} />
              ))}
              {FULL_TESTS.map((d, i) => (
                <Ring key={d.label} p={p} x={d.x} y={d.y} at={F.ring[i]} frame={frame} />
              ))}
            </>
          )}
        </ScreenCamera>
      )}
      {frame >= F.history && <Steps frame={frame} />}
      <ExampleNote from={6} until={F.end - 10} />
    </AbsoluteFill>
  );
};
