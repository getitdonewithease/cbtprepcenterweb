import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";

/**
 * One short sound, started early by its lead so its loudest point lands on the visual event
 * (after the saas-product-demo-video skill's Sfx). The sounds are synthesized by
 * tools/make-sfx.py from arithmetic: no third-party audio, so no licence to track.
 */
export const SOUNDS = {
  thump: { src: "audio/sfx/thump.wav", lead: 0.005 },
  ping: { src: "audio/sfx/ping.wav", lead: 0 },
  click: { src: "audio/sfx/click.wav", lead: 0.001 },
} as const;

export const Sfx = ({ at, sound, volume }: { at: number; sound: keyof typeof SOUNDS; volume: number }) => {
  const { fps } = useVideoConfig();
  const { src, lead } = SOUNDS[sound];
  const leadFrames = Math.round(lead * fps);
  const from = Math.max(0, at - leadFrames);
  return (
    <Sequence from={from} layout="none">
      <Audio src={staticFile(src)} volume={volume} trimBefore={leadFrames - (at - from)} />
    </Sequence>
  );
};
