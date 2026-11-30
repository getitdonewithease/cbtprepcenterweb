import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ScreenCrop } from "../components/ScreenCamera";
import { LOGO_DOT_LANDS, LogoBuild } from "../components/LogoBuild";
import { Title } from "../components/Title";
import { color, easeOut, fontFamily } from "../theme";

const TEST = "captures/ch1-05-test-late-picked.png";

// Faded fragments of the real test screen (CSS px crops of the capture).
const FRAGMENTS = [
  { crop: { x: 1028, y: 190, w: 312, h: 110 }, scale: 1.5, left: 1330, top: 250 },
  { crop: { x: 104, y: 258, w: 600, h: 250 }, scale: 1.15, left: 80, top: 690 },
  { crop: { x: 100, y: 160, w: 560, h: 80 }, scale: 1.3, left: 140, top: 120 },
];

// "Meet" sized so its cap height matches the wordmark's, and placed on the wordmark's baseline.
const MEET = { size: 140, logoHeight: 260, top: 34 };

/** The logo build starts here; its dot lands on the track's kick (beat 10). */
const LOGO_AT = 134;
export const OPENER_CUES = { logoDot: LOGO_AT + LOGO_DOT_LANDS };

const LINE: React.CSSProperties = {
  position: "absolute",
  left: 160,
  right: 160,
  top: 400,
  textAlign: "center",
  fontSize: 112,
  fontWeight: 800,
  lineHeight: 1.04,
  color: color.foreground,
  letterSpacing: "-0.035em",
  textWrap: "balance",
};

/** 0-7s: the problem in 4.5s, then "Meet" + the Fasiti logo building (arrive at the doorway). */
export const OpenerReveal = () => {
  const frame = useCurrentFrame();

  // Line 1 is complete at frame 0 (the poster); lines 2 and 3 rise on beats 3 and 6, Meet Fasiti at 4.5s.

  // Background: drifting fragments, dimmer after the first line; gone for the reveal.
  const fragOpacity = interpolate(frame, [0, 44, 52, 128, 136], [0.13, 0.13, 0.08, 0.08, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drift = frame * 0.6;

  // A countdown fragment: the clock keeps running.
  const left = 59 * 60 + 58 - Math.floor(frame / 30);
  const clockText = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  // Flat line behind line 2 and 3.
  const lineDraw = interpolate(frame, [46, 70], [0, 1], { easing: easeOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lineOpacity = interpolate(frame, [44, 48, 128, 136], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Reveal

  return (
    <AbsoluteFill style={{ backgroundColor: color.background, fontFamily, overflow: "hidden" }}>
      {FRAGMENTS.map((f, i) => (
        <ScreenCrop
          key={i}
          src={TEST}
          crop={f.crop}
          scale={f.scale}
          style={{ left: f.left, top: f.top - drift * (0.8 + i * 0.3), opacity: fragOpacity, filter: "grayscale(0.4)" }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          right: 110,
          top: 70 - drift * 0.5,
          fontSize: 120,
          fontWeight: 800,
          fontVariantNumeric: "tabular-nums",
          color: color.foreground,
          opacity: fragOpacity * 0.9,
          letterSpacing: "-0.03em",
        }}
      >
        {clockText}
      </div>

      <svg width={1920} height={300} style={{ position: "absolute", left: 0, top: 640, opacity: lineOpacity }}>
        <line x1={460} y1={240} x2={1460} y2={240} stroke={color.border} strokeWidth={3} />
        <path
          d="M460 150 L585 158 L710 146 L835 156 L960 150 L1085 160 L1210 148 L1335 156 L1460 152"
          fill="none"
          stroke={color.mutedForeground}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - lineDraw}
        />
      </svg>

      {/* One text move for every line: line 1 is on screen at frame 0 (the poster). */}
      {frame < 50 && (
        <div style={LINE}>
          <Title text="UTME is coming." exitAt={36} align="center" />
        </div>
      )}
      {frame >= 44 && frame < 96 && (
        <div style={LINE}>
          <Title text={"Your mock score\nisn't improving."} enterAt={43} exitAt={79} align="center" />
        </div>
      )}
      {frame >= 90 && frame < 140 && (
        <div style={LINE}>
          <Title text="But do you know why?" enterAt={90} exitAt={124} align="center" />
        </div>
      )}

      {frame >= 128 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          {/* "Meet" + the real Threshold logo building beside it (the signature move). */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 44 }}>
            <div style={{ fontSize: MEET.size, fontWeight: 800, letterSpacing: "-0.04em", color: color.foreground, lineHeight: 1, marginTop: MEET.top }}>
              <Title text="Meet" enterAt={130} align="center" />
            </div>
            <LogoBuild layout="horizontal" height={MEET.logoHeight} startAt={LOGO_AT} />
          </div>
          <div style={{ marginTop: 34, fontSize: 48, fontWeight: 600, color: color.mutedForeground, lineHeight: 1.25 }}>
            <Title text="UTME practice with a built-in AI tutor" enterAt={166} align="center" />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
