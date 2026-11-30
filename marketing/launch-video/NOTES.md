# Launch video: decisions and waves

The brief is `SCRIPT.md`. This file logs every wave and decision, as the saas-product-demo-video skill asks.

## Wave 1: draft 1 (2026-11-25)
- 16:9 master; app in a fixed 16:10 window on the right, captions in a left lane.
- Real captures plus overlays; three real tests; local DB staging (see `SCRIPT.md` section 8).

## Wave 2: full pass (2026-11-25), draft 2
Reviews run: the noamdorr skill (installed in `.claude/skills/saas-product-demo-video`), the Impeccable motion reviewer, and the Taste copy lint.

**Decisions**
- **One text move for every caption and headline** (`components/Title.tsx`): words rise out of a line mask on a slight tilt, and leave down when the scene exits. This replaces text that faded in and sat.
- **No coloured word in headlines.** "why" and "Binomial Expansion" are no longer orange (noamdorr "one-colour headline"). The motion review had asked to keep the orange "why"; the skill's owner-tested rule won.
- **Scene cuts carry speed** (`components/Stage.tsx`): entrances leave the cut from 0.92x, exits push to 1.14x with a short blur, and holds drift 2% linearly.
- **Every cut frame shows a picture.** The window is present at the cut, the score count starts a frame early, and the close swaps words hard on the beat.
- **Chapter 1:** "Starting..." holds, then a hard cut to the test (no ghosting). The clock zoom is capped at 2.0x, and the real under-5 capture takes over mid-pan, so the notice is in frame.
- **Chapter 2:**
  - The panel opens at its own framing, with no lurch.
  - The tutor plays back with one pan per step; "Thinking..." is shortened to 10 frames.
  - The review column is dimmed while the tutor talks.
  - The payoff underlines the real step 1 result, "So, x = 2 and x = -2".
- **Chapter 2 data caveat:** the AI provider returned 503s all evening. The captured reply stopped after step 4 with "The tutor couldn't answer". The film uses only frames from before the error came into view (capture 011). Recapture a complete reply when the provider is stable.
- **Chapter 3:** the "teach it first" press is removed (it had no result), so the outline holds instead. The history is framed so the latest point and its pulse sit inside the window.
- **Close:** the small echo crops are dropped; they were too small to read.
- **Copy:** 2.0 words/s (ceiling 4.5); the Taste lint found no slop words or tics. "Keep holding..." keeps the app's own ellipsis character on purpose.

**Export** (render-export.md)
```
npx remotion render src/index.ts Master out/fasiti-launch-draft2.mp4 --crf=14 --image-format=png --color-space=bt709 --browser-executable="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
npx remotion ffmpeg -i out/fasiti-launch-draft2.mp4 -map 0 -c copy -bsf:v h264_metadata=transfer_characteristics=13 -color_trc iec61966-2-1 -movflags +write_colr+faststart out/fasiti-launch-draft2-tagged.mp4
```
The deliverable is the `-tagged` file. The `-preview` file (CRF 24, 1280 wide) is for phone review only.

**Not done**
- No soundtrack, so no beat detection; cuts sit on a 120 BPM placeholder grid.
- The noamdorr jerk report and event alignment were not run (they need the soundtrack and its Python dependencies).
- Nobody has watched draft 2 at normal speed. Only stills and frames were checked.

## Wave 3: V2 story refinement (2026-11-25), draft 3
Input: an outside critique, triaged with the owner. Followed:
- Hook in 4.5s ("Your mock score isn't improving." / "But do you know why?").
- "Meet Fasiti." at 4.5s.
- "Don't just practise questions. Practise the exam."
- The tutor as the hero, with the loop: why / step by step / quiz.
- Copy-paste is now captions only ("No more copying. No more switching apps." / "Your AI tutor is already here."); the fake chat window is gone, at the owner's request.
- "Turn every mistake into progress."
- The real 30% -> 47% -> 76% ringed on a bigger chart.
- Missed answers -> weak topic -> "Practise it now, or learn it first."
- One "UI shown with example data." note, replacing the per-scene tags.
- "Study smart. Ace with ease."; "Start practising for free" + fasiti.io.
- British English throughout.

Owner decisions:
- The URL is fasiti.io.
- The staged topic was renamed to "Integration (Area under a curve)", the same topic as the tutor's question, so cause and effect line up.
- The two partial 21 Nov tests stay on the chart, dimmed.
- Build the rest first; the tutor replies come later.

Not followed:
- The invented 48/56/63/71 progression (real values used instead).
- fasiti.ng.
- A drawn chart line (the app's chart has none).

Content checks:
- Chapter 1 now picks the correct answer: a*2 = a^2 = 2 - a, so a = 1 or -2, which is D. The earlier capture had picked a wrong option.
- Area question: 32/3 = 10 2/3, option B.
- History: 9/30 = 30%, 14/30 = 47%, 25/33 = 76%.
- 1 hour for 33 questions is "about 2 minutes each".

Open:
- **Tutor.** The real "Why is my answer wrong?" and "Quiz me on this topic" replies still need capturing when the AI provider stops returning 503s. Draft 3 highlights the three real options and plays the real step-by-step reply (frames from before the error).
- **The step-by-step reply's formatting.** Step 1 renders "4 - x^2 = 0 (2 - x)(2 + x) = 0" run together, which is the AI's real output; a fresh capture may fix it.
- **API bug.** It sometimes builds a 4-subject test without Biology (30 questions); the capture retries until 33.

## Wave 4: read, then watch (2026-11-26), draft 4
Owner critique: captions changed too often beside the demo (two things to track at once).

Decision, the owner's design:
- Each chapter opens on a centre card with no UI.
- The card glides up and docks as the chapter heading above a centred app window (`components/Chapter.tsx`).
- Sub-captions change under the heading as the demo goes on:
  - smaller (40px), medium weight, slate (`muted-foreground`)
  - one line each, changed only at UI pauses
- The caption lane on the left is gone. The window is now 1168x730, centred.

Chapters:
- "Practise the exam." (sub-captions: One hour. 33 questions. Your clock. / Feel the pressure before exam day.)
- "No more switching apps." -> "Your AI tutor is already here." (Right where you got it wrong. / Ask why. / Get quizzed on it. / See every step. / Turn every mistake into progress.)
- "Watch your score climb." (30% -> 47% -> 76% in the sub-caption row)
- "Know what to study next." (Fasiti analyses every answer. / We noticed you need more practice on Integration. / Practise it now, or learn it first.)

Other changes:
- Cards hold 1.2s. Length is 64.3s (the owner allowed about 65s).
- "Faster. Sharper. Exam-ready." is kept.
- Timing is derived from scene lengths in `src/timing.ts`.

**Render from outside OneDrive.** OneDrive turned `public/captures` into reparse points, and Remotion's public-dir symlinks then fail with EPERM. Copy `public/` to a local temp folder and pass `--public-dir=<that folder>` to `remotion still` and `remotion render`.

## Wave 5: the Threshold logo (2026-11-26), draft 5
The app's chosen logo (Threshold: orange arch + dot, navy wordmark; `design-system/fasiti/logo/final`) is now in the film. It replaces the typed "Fasiti", which broke the logo rule "never retype the wordmark".

- `src/brand/logo.ts` is GENERATED from the final horizontal and stacked SVGs: the arch path, the dot, and the six outlined letters. Regenerate it if the logo changes.
- **Signature move** (`components/LogoBuild.tsx`), "arrive at the doorway", the film's one signature move:
  1. the arch grows up from its feet (0.5s)
  2. the dot drops into the doorway with a 4% settle
  3. the letters rise one by one
- **Intro:** "Meet" + the horizontal lockup, on the wordmark's baseline, then "UTME practice with a built-in AI tutor".
- **End card:** the stacked lockup (360px) builds with the same move, then the tagline, "Start practising for free" and fasiti.io.
- No tile or background behind the logo. No corner logo during chapters.
- Renders now pass `--timeout=120000`: the Plus Jakarta Sans fetch from Google Fonts timed out once (QUIC). Bundling the font locally would remove the network dependency (a font download, so ask first).

## Wave 6: the Standard test (2026-11-28), draft 6
Owner decisions:
- The film shows the real UTME shape, the app's Standard test (Full UTME practice): 2 hours, 180 questions (Use of English 60, three subjects at 40).
- Scores out of 400 are the owner's figures: **160 -> 237 -> 304**.
- The tutor's "Ask why." / "Get quizzed on it." beats stay as they are (step by step is shown).
- Sizes, as recommended: sub-captions 52px, the URL 56px, the example-data note 36px.

**Example data, capture only** (`capture/standard-mock.mjs`). The local database cannot build a Standard test (Biology has 3 questions), so the capture browser rewrites the app's own API responses. Nothing is written to the database, and no app code changes.
- Configuration: 02:00:00, 60/40/40/40, 180.
- Questions: each subject's real questions, then clones of them up to the count. Clones never appear on camera.
- Session list and details: the account's three four-subject tests (19, 22 and 25 Nov) become Standard tests marked 160, 237 and 304. Right answers per subject are chosen so the marks add up; Mathematics is the weakest each time.
- Review: 180 questions; the area question is question 62, still answered wrong.
- Progress saves for the filmed test are answered in the browser and never reach the API. The test is cancelled at the end.

**Captures**
- `capture/capture-ch1-standard.mjs`: retries until the real test has all four subjects. Subjects are sent English, Physics, Biology, Mathematics, so a real maths question sits at question 177 of 180. It picks a self-contained question with its answer checked in the database: a delegation of 3 from 5 men and 3 women, with at least one of each, is 30 + 15 = 45 (D). Under 5 minutes left with "3 still blank".
- `capture/capture-standard-review.mjs`: result (304 / 400, "67 more than your last full test (237)", 41 missed), review and tutor, and history (the app's line chart against the 250 pace).
- The tutor answered "Show it step by step" in full this time (no 503). The raw `$\frac` from draft 5 is gone. The underline is on step 1's limits, "x = -2 and x = 2".

**Review fixes**
- Cards: a card that leaves rests 1s after its last word lands; the last card rests 0.4s, then docks (timing from the word count, `components/Chapter.tsx`).
- Hold to start at 1.8x, the tutor's options at 1.9x and Study next at 1.8x.
- The pressure beat: the whole clock at 2x (it runs 1:59:20 -> 4:30), then a pan along the notice so it reads whole.
- The tutor's review opens below the page header; the score frames the whole result line.
- Sub-captions start after the window lands.
- Length 65.3s (the tutor's closing hold is 0.5s shorter).

Draft 5's captures are kept outside the repo in the session scratchpad (`captures-draft5`).

## Wave 7: the soundtrack (2026-11-29), draft 7
Owner brief: no music subscription; pick the best track, be certain it is free to use, and make it match the demo. All choices were delegated, so they are logged here as vetoable.

**Track:** "Reaching Out" by Michael Ramir C., Mixkit #1154, 115 BPM, 1:44. Licence: Mixkit Stock Music Free License; see `MUSIC-LICENSE.md` for what it allows, what it forbids and the owner's to-do.

**How it was chosen**
- Licence first. Mixkit's music licence and User Terms were read on 2026-11-29:
  - commercial use, social media, YouTube and ads are allowed
  - no attribution is required
  - TV/radio, games, CDs/DVDs, remixing and Content ID registration are not allowed
  - the person downloading must be 18 or over

  Pixabay was avoided because its tracks get Content ID claims more often.
- 13 candidates (instrumental, positive, technology/motivational, drums, over 70s) were measured with `detect-beats.py` plus a loudness curve. 7 had a `good` grid. "Reaching Out" won:
  - grid `good`, backbeat confidence 0.85
  - a quiet intro with no kick drum under the hook
  - the kick enters at 5.2s, right where the logo builds
  - a second step at 8.3s, as the exam chapter starts
  - a section lift at 58.4s, where the close starts
- Runner-up: "Ramp It Up" (#69, 120 BPM, `good`). Its lift is at 14.5s, so it would need to start about 10s in.
- Not judged by ear: nobody has listened to the track against the film yet.

**Beat sync** (`src/timing.ts`, `src/beats.json`). The track plays from 4 frames in, so its kick (beat 10) lands on the frame the logo's dot lands (frame 152). Cuts, by beat:

| Cut | Beat |
|---|---|
| Exam | backbeat 15 (7.7s) |
| Tutor | backbeat 37 |
| Score | backbeat 69 |
| Study | backbeat 89 |
| Close | beat 112, the section lift |
| End | backbeat 125 (65.1s) |

- "Faster." / "Sharper." / "Exam-ready." switch on beats 112 to 114, and the end card builds from beat 116.
- Opener lines 2 and 3 rise on beats 3 and 6.
- Scene lengths moved by at most 0.7s. The tutor's closing hold is 0.6s shorter; the opener holds the logo 0.7s longer.
- The music fades over the last 18 frames.

**Sound effects** (`Master` prop `sfx`; `Master-NoSfx` is the music-only twin). They are synthesized by `tools/make-sfx.py` (no third-party audio):
- a low hit on both logo dots
- clicks on Hold to start, the answer pick, "Ask the AI Tutor" and "Show it step by step"
- a chime as 304 lands

`check-sfx.py`: all 7 peak within 0.2 frames of their events. Levels against the music: the hits +4.2 and +2.3 dB, the clicks -9 to -3 dB, the chime -5 dB.

**Mix:** the export adds 3.5 dB, giving -15.2 LUFS integrated, with the sample peak at -1.6 dBFS (with effects) and -4.7 (without). Measured with pyloudnorm, because Remotion's ffmpeg has no ebur128.

**Export** (Remotion's ffmpeg is `node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe`; put it on PATH):
```
npx remotion render src/index.ts Master out/fasiti-launch-draft7-Master.mp4 --crf=14 --image-format=png --color-space=bt709 --concurrency=2 --timeout=120000 --public-dir=<copy of public/ outside OneDrive> --browser-executable="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ffmpeg -i out/fasiti-launch-draft7-Master.mp4 -map 0 -c:v copy -bsf:v h264_metadata=transfer_characteristics=13 -color_trc iec61966-2-1 -af volume=3.5dB -c:a aac -b:a 320k -movflags +write_colr+faststart out/fasiti-launch-draft7-tagged.mp4
```
Do the same with `Master-NoSfx` to make `-nosfx-tagged`.

**Rebuilding on a new machine:** `public/audio/` is git-ignored. Download `https://assets.mixkit.co/music/1154/1154.mp3` to `public/audio/reaching-out-mixkit-1154.mp3`, and run `python tools/make-sfx.py public/audio/sfx` (needs numpy and soundfile).

Owner decision (2026-11-29): **with effects.** `Master` (music + the seven effects) is the shipped mix; `Master-NoSfx` stays as the switch.

**4K master (2026-11-29):** `out/fasiti-launch-v7-4k.mp4` (3840x2160, 65.1s, 29 MB). It was rendered from the same source at `--scale=2 --crf=15`, with the accepted HD's audio muxed in, not re-rendered. The accepted HD is kept as `out/fasiti-launch-v7-hd.mp4`.
- Audio: the decoded PCM of the HD and the 4K hashes identically.
- Picture: 24 frames, downscaled to HD, give a mean SSIM of 0.996; the worst is 0.990 at 52s.
- The screenshots were captured at 2x (2880x1800). The camera zooms in up to 2x, so the zoomed UI shots are upscaled about 1.6x in the 4K: no sharper than the HD there. Type, logo and graphics are vector and sharp.
