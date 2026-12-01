# Fasiti launch video: script and storyboard

Draft 1, 2026-11-25. For approval before any build.

- **Length:** 58s. **Frame:** 1920×1080 (16:9) master (changed 2026-11-25 so the desktop UI reads as a desktop screen); a 9:16 cut may follow. **FPS:** 30.
- **Layout:** the app sits in a fixed 16:10 desktop window on the right (1120×700); captions have their own lane on the left; zooms happen inside the window, which never changes shape.
- **Sound:** music only, no voiceover. Every caption is burned in and readable with the sound off.
- **Product shots:** real screenshots of the running app (laptop layout, light theme, captured at 2x) with Remotion overlays for the cursor, focus, typing, reveals and count-ups.
- **Honesty:** an "Example data" tag sits in the bottom-left corner of every product shot (8–50s). Nothing names, shows or imitates JAMB or any other AI product.

## 1. Concept

UTME candidates practise against the real clock, learn why they got each question wrong from an AI tutor that's already in the app, and are told exactly what to study next: faster, sharper, exam-ready.

## 2. On-screen script

```text
OPENER
UTME is coming.
Your mock score isn't moving.
And you don't know why.

REVEAL
Fasiti
UTME practice with a built-in AI tutor

CHAPTER 1: SPEED
Practise against the real clock.
Feel the pressure before exam day.

CHAPTER 2: ACCURACY
Copy. Switch apps. Paste.
Explain it all again.
No copy-paste. The tutor is built in.
Step by step, right where you got it wrong.
Never get it wrong twice.

CHAPTER 3: PROGRESS
Watch your score climb.
We noticed you need more practice on
Binomial Expansion

CLOSE
Faster.
Sharper.
Exam-ready.

Fasiti
Study smart, Ace With Ease
Start free at fasiti.io
```

## 3. Shot-by-shot storyboard

Cuts sit on a 120 BPM grid (one beat = 0.5s, one bar = 2s). Section starts land on bar lines. Once the real track is in, the times shift to its detected beats.

### Opener (0.0–6.0s)

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 0.0–2.0 | Light ground. Behind the text, faded (12% opacity) fragments of the real test screen drift slowly upward: question numbers, option rows, the clock. A small clock fragment counts down in the corner. | **UTME is coming.** | Frame 0 already shows the full line, so it works as the poster/thumbnail. Background fragments drift 20px/s. The clock ticks every second. | Names the audience and the urgency in the first second. No date, so the video doesn't age. |
| 2.0–4.0 | The fragments dim further. A faint, flat line chart crosses the background behind the text. | **Your mock score isn't moving.** | Line 1 slides up and out (200ms). Line 2 types on word by word, one word per beat. The flat line draws left to right in 800ms. | The pain: practising without progress. |
| 4.0–6.0 | The same ground with the flat line held. | **And you don't know why.** | Types on word by word. "why" lands last in `brand-text` orange and holds for a beat. | Sets up the answer the product gives. |

### Reveal (6.0–8.0s)

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 6.0–7.0 | The opener words gather toward the centre and resolve into the wordmark. | **Fasiti** | Words scale to 0.95 and fade (150ms). The wordmark enters at 0.96→1.0 with opacity (300ms, brand ease) and a short orange underline draws beneath it. | Brand moment. |
| 7.0–8.0 | The wordmark holds and the one-liner appears beneath. | UTME practice with a built-in AI tutor | The subline fades up 8px (250ms). | Category in one line, which also sets up chapter 2. |

### Chapter 1: Speed (8.0–18.0s)

Caption lane: left of the app window. The "Example data" tag sits under the window, bottom right.

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 8.0–9.0 | The full laptop screenshot of the page before a test (`/practice/summary`): clock hero, subject list, "What happens next". | **Practise against the real clock.** | The wordmark pushes up into the caption lane while the laptop screen rises from below (500ms ease-in-out). | Context: a real exam setup. |
| 9.0–11.0 | Smart Zoom 1.8x on **Hold to start**. The cursor arrives, presses and holds, and the button's fill sweeps across. | (caption holds) | Cursor enters 300ms before the press. Button compresses to 0.97, then the fill runs for 1.2s and the cursor fades out (400ms) once it completes. | Product-native, deliberate start. |
| 11.0–14.0 | Cut to the test screen (`/practice/test`), zoomed 1.7x on the question and its options. The clock is visible top right. The cursor picks option B: the row highlights and the question number on the side rail fills. Then it advances to the next question. | **Feel the pressure before exam day.** | Caption crossfade (200ms). Option press 120ms, then the selected state. The question swaps with a 250ms fade/slide. | Shows the real CBT flow at exam pace. |
| 14.0–16.0 | Pan and zoom to 2.0x on the clock. It reads under 5 minutes, and the real **"Under 5 minutes left."** notice appears. | (caption holds) | Smart Zoom moves toward the clock (500ms ease-in-out). The notice uses the real UI state screenshot and enters from its own position (250ms). | Speed: time pressure, felt before the real exam. |
| 16.0–18.0 | Zoom out to the full test screen. Submit, then the real wait state **"Marking your answers. This usually takes a few seconds."** | (caption fades) | Submit press feedback, then a crossfade to the marking state (300ms). A dot loader runs while the score is calculated. | Time bridge into the review. |

### Chapter 2: Accuracy, with the built-in tutor (18.0–38.0s)

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 18.0–20.0 | Review page (`/practice/review`), zoomed 1.6x on one wrong question (a real seeded maths/physics question with rendered LaTeX). The wrong mark shows, along with "Your answer" and "Correct answer". | *(no caption, the red mark carries the beat)* | Push-in from the marking state (400ms). The wrong-answer mark pops in at scale 0.9→1.0 (200ms). | The mistake. |
| 20.0–23.5 | **The old way, greyed out (70% desaturated).** The cursor drags across the question text, a "Ctrl + C" keycap flashes, and a plain, unbranded chat window slides in. A paste arrives and the formula comes out garbled (for example `v2 = u2 − 2gh`). The cursor types "my answer was C but…" | **Copy. Switch apps. Paste.** → **Explain it all again.** | Each word in the first caption lands on a beat. The garbled paste jitters once. At 23.0 the whole beat rewinds fast (reversed in 0.4s) back to the review page in full colour. | The pain the product removes. No real AI brand is shown. |
| 23.5–27.0 | Back in colour on the real review page. The cursor clicks **"Ask the AI Tutor about my answer"**. The tutor panel slides in from the right, with the question, **Your answer** and **Correct answer** pinned at the top. | **No copy-paste. The tutor is built in.** | Button 0.97 press (120ms). The panel enters from the right in 300ms (premium ease). A focus outline on the pinned block enters with it, holds for 1.5s, then fades (250ms). The cursor fades by 25.0. | Built-in AI: the tutor already knows the question and the mistake. |
| 27.0–34.0 | Smart Zoom 1.6x into the panel. The tutor's real reply streams in as numbered steps with rendered maths. The camera pans down step by step. | **Step by step, right where you got it wrong.** | Text streams at reading pace (captured reply, revealed line by line). Each step's number gets a small orange dot on arrival. The pan runs 600ms ease-in-out per step. | The core promise, shown, not told. |
| 34.0–38.0 | Hold on the final step and the answer line. The answer is underlined in orange. | **Never get it wrong twice.** | The underline draws in 400ms. Then a 3% scale-up of the final line with a light overshoot, then hold. This hold is the longest in the video (key result). | Accuracy payoff. |

### Chapter 3: Progress (38.0–50.0s)

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 38.0–42.0 | The result at the top of the review: the **mark out of 400** counts up, the **change since the last test** chip appears, and the subject bars grow. | **Watch your score climb.** | The panel exits right (200ms). The camera pans up to the result (500ms). The count-up runs over 900ms. The change chip pops 0.9→1.0 with 4% overshoot, 120ms after the count ends. The bars stagger 60ms each. | Accuracy turns into score. |
| 42.0–45.0 | Test history (`/test-history`), with the chart zoomed 1.5x. The line draws left to right and rises toward the 250 pace line. | (caption holds) | Push transition (500ms). The line draws in 1,000ms. The last point pulses once. | Progress over time, from real history. |
| 45.0–50.0 | Dashboard, Smart Zoom 1.8x on the **Study next** card: "Binomial Expansion", with "Mathematics: your answers show this topic needs the most work." The cursor moves to **"Or have the AI tutor teach it first"**, presses, and fades. | **We noticed you need more practice on** / **Binomial Expansion** | Caption on two lines: line 1 fades in, then "Binomial Expansion" lands in `brand-text` 150ms later. Focus outline on the card; the cursor arrives, presses, and fades within 500ms. | Personal next step: not just a score. |

### Close (50.0–58.0s)

| Time | Visual | On-screen text | Motion / transition | Purpose |
|---|---|---|---|---|
| 50.0–51.0 | Light ground. A small echo of chapter 1: the clock fragment. | **Faster.** | The product zooms out and fades (300ms). The word lands on the beat. | Speed value. |
| 51.0–52.0 | Echo of chapter 2: the orange underlined step. | **Sharper.** | Word swap on the beat. | Accuracy value. |
| 52.0–53.5 | Echo of chapter 3: the rising line. | **Exam-ready.** | Word lands, holds longer. | Outcome. |
| 53.5–58.0 | End card: the Fasiti wordmark with an orange underline, the tagline, and the CTA. No exam-board name or marks. | **Fasiti** / Study smart, Ace With Ease / **Start free at fasiti.io** | The wordmark enters (300ms), the tagline follows 100ms later, and the CTA follows 200ms after that. It holds still for at least 3s so the URL can be read. | Brand and action. |

## 4. Motion parameters

| Use | Value |
|---|---|
| UI entrance (cards, panel, notices) | 200–350ms, `cubic-bezier(0.16, 1, 0.3, 1)` (brand ease from MASTER.md) |
| Camera moves and Smart Zoom | 400–600ms, `cubic-bezier(0.77, 0, 0.175, 1)`. Zoom stays within 1.5–2.2x. |
| Press feedback | `scale(0.97)` for 80–120ms before any result state |
| Success / landing pops | 0.9→1.0 with 3–5% overshoot, 300–500ms total |
| Staggers | Rows 40–60ms, bars 60ms, total under 500ms |
| Cursor lifecycle | Enters about 300ms before its action and fades 400–700ms after. Its target point comes from the same rectangle as the focus outline. |
| Focus lifecycle | Enters with the action, holds while discussed, fades before the next target |
| Captions | Plus Jakarta Sans 700–800, 64–72px in 9:16, `text-balance`, top lane only, never over the active UI |
| Never | `ease-in` entrances, `scale(0)` entrances, glows, glass, decorative light sweeps, dark sections inside the light theme |

## 5. Remotion timeline (30fps)

```text
Opener          0.0–6.0s    frames    0–180
Reveal          6.0–8.0s    frames  180–240
SpeedChapter    8.0–18.0s   frames  240–540
AccuracyChapter 18.0–38.0s  frames  540–1140
ProgressChapter 38.0–50.0s  frames 1140–1500
ValueClose      50.0–53.5s  frames 1500–1605
EndCard         53.5–58.0s  frames 1605–1740
```

## 6. Capture checklist (real data needed before the build)

All captures come from the local stack with the test account, in the light theme, at 2x:

1. **Page before a test:** a 4-subject UTME test.
2. **Test screen:** mid-test, plus the same test with under 5 minutes left (the real notice).
3. **Marking:** the real wait state.
4. **Review:** one wrong question with LaTeX and a written explanation, plus the result block with a **positive change since the last test**. This needs at least two finished tests in the account's real history, with the second one higher.
5. **Tutor:** the panel opened from "Ask the AI Tutor about my answer" on that question, and the **real streamed reply**. It must come out as clear numbered steps. If it doesn't, pick another question.
6. **Test history:** a chart with a line that actually rises toward the 250 pace line.
7. **Dashboard:** the Study next card naming **Binomial Expansion**. The topic must exist in the seed and really be the account's lowest-confidence topic.

The "old way" chat window (20–23.5s) is the only part drawn in code, and it is deliberately generic.

## 7. Open before the build

- **Music:** a royalty-free track at about 110–125 BPM, so cuts can move onto its real beats.
- **Question choice:** we keep the flyer's projectile example if a matching question exists in the seed; otherwise we use any real maths or physics question with a formula.

## 8. Build notes (draft 1, 2026-11-25)

- **Composition:** `Master` (58s). Draft render: `out/fasiti-launch-draft1.mp4`. Captures in `public/captures/` come from the scripts in `capture/`.
- **Real data:** three real four-subject tests taken through the app (9/30, 14/30, 25/33). Staged in the LOCAL database only: the first two tests moved to 19 and 22 Nov, and a "Binomial Expansion" topic at 0% for the test account.
- **Changes from the storyboard:**
  - Chapter 1 ends on the under-5 warning (no marking state).
  - Chapter 3 shows "25 of 33 right", because custom tests give no mark out of 400. The history chart is "% right" and includes two earlier partial tests from 21 Nov, so its dots dip before they climb.
  - The tutor actually thought for about 22s before replying; playback shortens that to 1s.
  - The pasted "garbled formula" is the real text that copying this question's maths produces.
- **Kept out of frame:** "answered 33 of 33 in under a minute" (the scripted test was fast) and the subject bars (Biology shows 3 / 10 for a 3-question subject).
