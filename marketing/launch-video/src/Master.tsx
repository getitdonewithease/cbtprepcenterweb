import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from "remotion";
import { Sfx, type SOUNDS } from "./components/Sfx";
import { CLOSE_CUES, Close } from "./scenes/Close";
import { OPENER_CUES, OpenerReveal } from "./scenes/OpenerReveal";
import { SCORE_CUES, ScoreChapter } from "./scenes/ScoreChapter";
import { StudyChapter } from "./scenes/StudyChapter";
import { SPEED_CUES, SpeedChapter } from "./scenes/SpeedChapter";
import { TUTOR_CUES, TutorChapter } from "./scenes/TutorChapter";
import { MASTER_FRAMES, MUSIC_OFFSET, SCENES } from "./timing";
import { Stage } from "./components/Stage";
import { color, fontFamily } from "./theme";

// The soundtrack: "Reaching Out" by Michael Ramir C., Mixkit #1154, Mixkit Stock Music Free License
// (commercial use, no attribution; see NOTES.md, wave 7). Not in git: re-download it from
// https://assets.mixkit.co/music/1154/1154.mp3 into public/audio/ (README in NOTES.md).
export const MUSIC_SRC = "audio/reaching-out-mixkit-1154.mp3";
const MUSIC_VOLUME = 0.9;
const FADE_FRAMES = 18;

// The sound layer: each cue is the frame of its visual event, from the scene that draws it.
// Volumes are set from the check-sfx measurement, not by taste (NOTES.md, wave 7): the hits about
// +2 to +4 dB over the music, the clicks about -8 dB, the chime about -5 dB.
// The export raises the whole mix by 3.5 dB: -15.2 LUFS, peak -1.6 dBFS (NOTES.md, the render commands).
const CUES: Array<{ at: number; sound: keyof typeof SOUNDS; volume: number }> = [
  { at: SCENES.openerReveal.from + OPENER_CUES.logoDot, sound: "thump", volume: 0.3 },
  { at: SCENES.speed.from + SPEED_CUES.holdPress, sound: "click", volume: 0.75 },
  { at: SCENES.speed.from + SPEED_CUES.pick, sound: "click", volume: 0.75 },
  { at: SCENES.tutor.from + TUTOR_CUES.ask, sound: "click", volume: 0.75 },
  { at: SCENES.tutor.from + TUTOR_CUES.step, sound: "click", volume: 0.75 },
  { at: SCENES.score.from + SCORE_CUES.countLands, sound: "ping", volume: 0.2 },
  { at: SCENES.close.from + CLOSE_CUES.logoDot, sound: "thump", volume: 0.5 },
];
export const SFX_FRAMES = CUES.map((c) => c.at);

/** The whole launch video, cut to its soundtrack. `sfx` false is the music-only twin. */
export const Master = ({ sfx = true }: { sfx?: boolean }) => (
  <AbsoluteFill style={{ backgroundColor: color.background, fontFamily }}>
    <Audio
      src={staticFile(MUSIC_SRC)}
      trimBefore={MUSIC_OFFSET}
      volume={(f) => interpolate(f, [MASTER_FRAMES - FADE_FRAMES, MASTER_FRAMES], [MUSIC_VOLUME, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
    />
    {sfx && CUES.map((c) => <Sfx key={`${c.sound}-${c.at}`} {...c} />)}
    <Sequence from={SCENES.openerReveal.from} durationInFrames={SCENES.openerReveal.duration}><Stage duration={SCENES.openerReveal.duration} enter="none"><OpenerReveal /></Stage></Sequence>
    <Sequence from={SCENES.speed.from} durationInFrames={SCENES.speed.duration}><Stage duration={SCENES.speed.duration}><SpeedChapter /></Stage></Sequence>
    <Sequence from={SCENES.tutor.from} durationInFrames={SCENES.tutor.duration}><Stage duration={SCENES.tutor.duration}><TutorChapter /></Stage></Sequence>
    <Sequence from={SCENES.score.from} durationInFrames={SCENES.score.duration}><Stage duration={SCENES.score.duration}><ScoreChapter /></Stage></Sequence>
    <Sequence from={SCENES.study.from} durationInFrames={SCENES.study.duration}><Stage duration={SCENES.study.duration}><StudyChapter /></Stage></Sequence>
    <Sequence from={SCENES.close.from} durationInFrames={SCENES.close.duration}><Stage duration={SCENES.close.duration} exit="none" drift={0.01}><Close /></Stage></Sequence>
  </AbsoluteFill>
);
