import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { LOGO_DOT_LANDS, LogoBuild } from "../components/LogoBuild";
import { Title } from "../components/Title";
import { color, easeOut, fontFamily, shadowSoft } from "../theme";
import { CLOSE_BEATS } from "../timing";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// The three values swap hard on beats 112, 113 and 114 of the track (the section lift is 112):
// the cut frame always carries a word, never a blank. The end card builds from beat 116.
const [W1, W2, W3] = CLOSE_BEATS.words;
const END = CLOSE_BEATS.endCard;
const BEATS = [
  { word: "Faster.", at: W1, until: W2 },
  { word: "Sharper.", at: W2, until: W3 },
  { word: "Exam-ready.", at: W3, until: END },
];

export const CLOSE_CUES = { logoDot: END + LOGO_DOT_LANDS };

/** The close (58.3s on): Faster. Sharper. Exam-ready. Then Fasiti, the tagline and what to do next. */
export const Close = () => {
  const frame = useCurrentFrame();

  if (frame < END) {
    const beat = BEATS.find((b) => frame >= b.at && frame < b.until) ?? BEATS[BEATS.length - 1];
    // A small settle on each new word keeps the hard swap from reading as a freeze.
    const settle = interpolate(frame, [beat.at, beat.at + 8], [1.04, 1], { ...clamp, easing: easeOut });
    return (
      <AbsoluteFill style={{ backgroundColor: color.background, fontFamily, alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 170, fontWeight: 800, letterSpacing: "-0.04em", color: color.foreground, transform: `scale(${settle})` }}>{beat.word}</div>
      </AbsoluteFill>
    );
  }

  const f = frame - END;
  const cta = interpolate(f, [42, 51], [0, 1], { ...clamp, easing: easeOut });
  const url = interpolate(f, [48, 57], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ backgroundColor: color.background, fontFamily, alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      {/* The stacked logo builds with the same move as the intro, a short echo. */}
      <LogoBuild layout="stacked" height={360} startAt={END} />
      <div style={{ marginTop: 36, fontSize: 48, fontWeight: 600, color: color.mutedForeground }}>
        <Title text="Study smart. Ace with ease." enterAt={END + 34} exitAt="never" align="center" />
      </div>
      <div
        style={{
          marginTop: 56,
          padding: "22px 44px",
          borderRadius: 20,
          backgroundColor: color.primary,
          color: color.primaryForeground,
          fontSize: 48,
          fontWeight: 700,
          boxShadow: shadowSoft,
          opacity: cta,
          transform: `translateY(${(1 - cta) * 10}px)`,
        }}
      >
        Start practising for free
      </div>
      <div style={{ marginTop: 26, fontSize: 56, fontWeight: 700, color: color.foreground, opacity: url, letterSpacing: "-0.01em" }}>fasiti.io</div>
    </AbsoluteFill>
  );
};
