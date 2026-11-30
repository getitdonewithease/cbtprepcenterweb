// V2 story with chapter cards (read, then watch): problem -> Fasiti -> the exam -> the tutor ->
// score -> what to study next -> CTA. Every scene reads its start and length from here.
//
// Cut to the soundtrack (wave 7): "Reaching Out" by Michael Ramir C. (Mixkit #1154, Mixkit Stock
// Music Free License; see NOTES.md). beats.json is detect-beats.py's output for that file.
// The track starts MUSIC_OFFSET frames in, so its kick (beat 10) lands on the frame the logo's
// dot lands in the opener. Every cut sits on a beat of the track, named below by its number.
import beats from "./beats.json";

const FPS = 30;
/** Frames of the track skipped at the start (the music plays from 0.13s). */
export const MUSIC_OFFSET = 4;
/** Frame in the film of beat n of the track. */
export const beatAt = (n: number) => beats.beat_frames[n] - MUSIC_OFFSET;

// Scene boundaries, as beats of the track.
const CUTS = {
  speed: 15, // backbeat, just before the groove's full step (beat 16)
  tutor: 37, // backbeat
  score: 69, // backbeat
  study: 89, // backbeat
  close: 112, // the section lift (a downbeat): "Faster." lands on it
  end: 125, // backbeat; the music fades over the last 18 frames
} as const;

const starts = {
  openerReveal: 0,
  speed: beatAt(CUTS.speed),
  tutor: beatAt(CUTS.tutor),
  score: beatAt(CUTS.score),
  study: beatAt(CUTS.study),
  close: beatAt(CUTS.close),
} as const;

type SceneName = keyof typeof starts;
const order = Object.keys(starts) as SceneName[];
export const MASTER_FRAMES = beatAt(CUTS.end);
export const SCENES = Object.fromEntries(
  order.map((name, i) => {
    const from = starts[name];
    const to = i + 1 < order.length ? starts[order[i + 1]] : MASTER_FRAMES;
    return [name, { from, duration: to - from }];
  }),
) as Record<SceneName, { from: number; duration: number }>;

/** The close's word swaps and end card, as beats (Close.tsx reads these as scene-local frames). */
export const CLOSE_BEATS = {
  words: [112, 113, 114].map((n) => beatAt(n) - starts.close),
  endCard: beatAt(116) - starts.close,
};

export const CHECKPOINT_FRAMES = SCENES.speed.from + SCENES.speed.duration;
export const seconds = (frames: number) => frames / FPS;
