# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: UTME candidates.** Nigerian secondary-school leavers preparing for the JAMB UTME, a computer-based test (CBT) taken in four subjects and scored out of 400. Their job: practise under exam conditions, understand what they got wrong, and raise their score before exam day.
- **Also: tutoring centres and schools** that prepare groups of candidates. Confirmed as an audience; group accounts are announced as coming soon, but what they include (centre dashboards, partner listings) is not yet decided.
- Open: which device candidates mostly study on (phone, laptop, or CBT/cyber centre machines) has not been established. Do not assume one.

## Product Purpose

Fasiti helps candidates prepare for digital exams by practising in timed CBT sessions, learning from every mistake, and knowing what to study next. Success means a candidate walks into the exam familiar with the format and reaches their target score (most competitive courses ask for 250+ out of 400).

## Positioning

Fasiti's distinctive claims, in the owner's order of priority:

1. **AI tutor on wrong answers:** step-by-step explanations of the questions a candidate gets wrong, at any hour, within their plan's daily messages (see Plans). Do not promise it for "every" missed question.
2. **Personal study plan:** analytics find each candidate's weak topics and say exactly what to study next.
3. **National leaderboard (coming soon, not live):** candidates will rank against others across Nigeria. Never show it as available until it ships.

**Timed CBT practice** is a core feature and must be shown wherever features are listed (including the landing page), but it is not unique to Fasiti: other UTME products offer it. Present it as the foundation the differentiators build on, not as the unique claim.

## Operating Context

- At sign-up, candidates choose a stream and exactly 4 subjects: Use of English plus three more. The target score (100 to 400, 250 until they change it) is set in Settings; email sign-up does not ask for it.
- Google sign-up asks for the same stream and subjects, then, all optional: hardest subject, university, course, target score and study hours a day. All are saved. Only the target score is used so far (dashboard and results); Settings cannot change the other four yet.
- Core loop: set up a test → pre-test page (what to expect, hold to start) → timed test → review, which opens with the result and goes question by question → saved questions and what to study next → next test.
- Supporting rituals: daily challenge with a streak, test history, saved questions, the AI tutor.
- Addresses: `fasiti.io` is the public site (landing page); `app.fasiti.io` holds everything that needs an account, sign-in included. One build serves both.
- Theme: landing and auth pages are always light. In the app the student picks Light or Dark in Settings > Appearance; it starts light and does not follow the device.
- Public routes: `/`, `/signin`, `/signup`, `/forgot-password`, `/confirm-email`.
- Account routes: `/complete-profile` (after Google sign-up), `/dashboard`, `/practice/summary/:id` (the pre-test page, despite its name), `/practice/test/:id`, `/practice/review/:id`, `/daily-challenge/:date`, `/daily-challenge/review/:date`, `/test-history` (also `/history`), `/saved-questions`, `/settings/:section`, `/upgrade` (`/upgrage` redirects to it).
- Any other address shows a "We can't find this page" screen with a button to the dashboard (signed in) or the home page.
- Words students see: **target** (never goal) for the score they aim for, **stream** (never department) for Science, Commercial or Art.
- Not live: `/resources` and `/subjects` are placeholder pages, and `/leaderboard` has no page. The app's navigation marks Resources and Leaderboard "Soon".

## Capabilities and Constraints

- **Live exam:** UTME only. Post-UTME, WAEC, NECO, SAT, IELTS and TOEFL exist in the exam catalogue as "coming soon" and must not be presented as available.
- **Coming soon:** the leaderboard, study resources, mock tests and group accounts for centres. None may be presented as available.
- **Your performance (dashboard):** average score, best score and change since the last exam (from the second practice exam), correct answers and time per question against the UTME's 40 seconds. Skipped questions count as wrong in correct answers, not in time per question. Before the first practice exam it shows correct answers by subject. Scores over time are on the test history page.
- **Practice by topic (paid plans):** "Study next" on the dashboard names the student's weakest topic and offers "Practise Algebra": a custom test made only of that topic's questions, where the student picks how many and how long.
  - A topic counts as weak only below 75% right, and is offered only with at least 5 questions to practise.
  - Reading comprehension and cloze topics are practised in whole passages, 1 to 4 at a time. An ordinary custom test never includes passages.
  - Free students see the button; it opens the upgrade window.
  - It is why the Google sign-up page promises tailored practice tests, recommendations and analytics; keep that line.
- **Tests:** two kinds are live. Use these names everywhere:
  - **Practice exam:** the candidate's 4 subjects, 180 questions, 2 hours, scored out of 400. Code calls it `standard`; candidates never read "standard test", because Standard is a plan, nor "full test" or "full UTME practice". Candidates never read "exam simulation" either (dropped as hard to understand).
  - **Custom test:** 1 to 4 subjects, with the question count and duration the candidate chooses.
  - **Mock** is reserved for a separate monthly exam, set by specialists and paid for apart from any plan. It is not live, so do not call a practice exam a mock.
- **Plans:** see the table below. A paid plan is one payment through Paystack for 30 days; it then ends and returns to Free. Nothing renews, so never write "monthly" or "per month".
- **Content:** exam questions can contain LaTeX (rendered with KaTeX).
- **Stack (existing):** React 18, TypeScript, Vite, Tailwind, shadcn/Radix, framer-motion. Engineering and design conventions live in `CLAUDE.md`.
- Undecided: the tutoring-centre offering; the primary study device.

### Plans

The API (`/api/v1/plans`) is the source of truth for prices and limits; the plans page and upgrade modal read from it. Update this table when it changes.

| | Free | Standard | Scholar |
|---|---|---|---|
| Price | ₦0, always free | ₦2,500 for 30 days | ₦6,000 for 30 days |
| Practice exams | 1 ever, never resets | Unlimited* | Unlimited* |
| Past questions | 10 in each subject | 7,000+ | 11,000+ |
| Practice by topic | No | Yes | Yes |
| Written solutions | None (locked) | 100 a day | Unlimited |
| AI tutor messages | 10 a day | 100 a day | 300 a day |

\* On every plan, a new test is blocked once the candidate has started tests with 1,800 questions that day.

- Saved questions are unlimited on every plan and are not listed as a benefit.
- Free's one practice exam is a taster, not listed on the plans page. Copy must not suggest that free accounts can take repeated practice exams.
- Plan ids in the backend keep older names: Standard is `scholar_monthly`, Scholar is `fellowship_monthly`.

## Brand Commitments

- Name: **Fasiti**. Tagline in use: "Study smart, Ace With Ease".
- Logo: **Threshold** (chosen 2026-11-25), an orange arch with a dot under it ("you, at the doorway to varsity"; Fasiti is the Nigerian way of saying varsity) beside the navy wordmark. Rules and masters: `design-system/fasiti/logo/guidelines.md`; in the app it is `src/components/LandingPage/BrandMark.tsx`. The old drafts (`public/FasitiLogo.jpeg`, `public/fasiti_logo.png`, `public/FasitiLogo-bg.png`) are retired.
- Brand colour roles are defined in `design-system/fasiti/MASTER.md` and `src/index.css`.

## Evidence on Hand

- **No real testimonials yet.** The placeholder Reviews section was removed from the landing page; add testimonials only once they are real and approved.
- **No real partnerships yet.** The placeholder Partners section (PrepClass, uLesson, AltSchool, Tuteria) was replaced by an honest "For tutoring centres and schools, coming soon" block.
- **No verified user counts.** Claims such as "10,000+ candidates" or "thousands of Nigerian students" are unverified and have been removed.
- Future work must not present invented testimonials, partners or figures as real.

## Product Principles

1. **Every mistake teaches.** Every wrong answer has an explanation within reach, and how much depends on the plan: the AI tutor on every plan, within its daily messages, and full written solutions on paid plans.
2. **Tell them what's next.** Practice should end with a clear next step, not just a score.
3. **Honest progress.** Scores, ranks and claims are real or clearly marked as examples; no invented proof.
4. **Exam-day familiarity.** Practice should feel calm and familiar under time pressure, so the real test holds no surprises.
5. **Only what exists.** Show live exams and features as live; everything else is "coming soon".

## Accessibility & Inclusion

`CLAUDE.md` requires keyboard reachability, semantic HTML, labelled inputs, focus management for modals and panels, and handling of empty, loading, error and success states. No formal WCAG level has been set.
