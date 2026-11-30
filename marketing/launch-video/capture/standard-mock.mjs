// Example data for the film: the app's own API responses, rewritten in the capture browser only,
// so the screens show a Standard test (Full UTME practice: 180 questions, 2 hours, English 60 and
// three subjects at 40). Nothing is written to the database and no app code changes.
//
// The local database cannot build a real Standard test (Biology has 3 questions), so:
// - the question on camera is always a real one; padding questions are clones of real questions
//   from the same test and never appear on camera,
// - the three real full tests get marks out of 400 the owner chose (160 -> 237 -> 304),
// - progress saves for the live test are answered here and never reach the API.

export const STANDARD = { english: 60, mathematics: 40, physics: 40, biology: 40 };
const ORDER = ['english', 'mathematics', 'physics', 'biology'];
const PER_MARK = { english: 100 / 60, mathematics: 2.5, physics: 2.5, biology: 2.5 };

// Right answers per subject, chosen so the marks add up to the owner's totals (English 1.67 a mark).
const FULL_TESTS = {
  '81f938f7-6b6e-45ad-83f2-4d8a820d8bbe': { right: { english: 30, mathematics: 12, physics: 17, biology: 15 }, used: '01:52:10' }, // 160
  '85cd375e-06c0-4f5f-9a3d-a51f2a0a8fbf': { right: { english: 43, mathematics: 19, physics: 25, biology: 22 }, used: '01:49:34' }, // 237
  'f1606583-c133-41a7-8178-8f30759b2cea': { right: { english: 52, mathematics: 26, physics: 32, biology: 29 }, used: '01:47:05' }, // 304
};
export const REVIEW_SESSION = 'f1606583-c133-41a7-8178-8f30759b2cea';

const markOf = (right) => Object.fromEntries(ORDER.map((s) => [s, right[s] * PER_MARK[s]]));
export const totalOf = (id) => Math.round(Object.values(markOf(FULL_TESTS[id].right)).reduce((a, b) => a + b, 0));

const subjectScores = (right) =>
  ORDER.map((s) => {
    const mark = right[s] * PER_MARK[s];
    return { subject: s, score: mark, maxScore: 100, percentageScore: mark, numberOfQuestions: STANDARD[s] };
  });

/** A finished full test as a Standard one, or the live test as a Standard one not yet marked. */
const asStandard = (item, liveId) => {
  const full = FULL_TESTS[item.id];
  if (full) {
    const right = Object.values(full.right).reduce((a, b) => a + b, 0);
    return {
      ...item,
      practiceTestType: 2,
      duration: '02:00:00',
      durationUsed: full.used,
      numberOfQuestion: 180,
      numberOfQuestionAttempted: 180,
      numberOfCorrectAnswers: right,
      numberOfWrongAnswers: 180 - right,
      score: totalOf(item.id),
      maxScore: 400,
      subjectScore: subjectScores(full.right),
    };
  }
  if (item.id === liveId) {
    return {
      ...item,
      practiceTestType: 2,
      duration: '02:00:00',
      numberOfQuestion: 180,
      subjectScore: ORDER.map((s) => ({ subject: s, score: 0, maxScore: 100, percentageScore: 0, numberOfQuestions: STANDARD[s] })),
    };
  }
  return item;
};

/** "01:00:00" left of a 1-hour test is "02:00:00" left of a 2-hour one (time used is kept). */
const toTwoHours = (span) => {
  const m = String(span ?? '').match(/^(\d+):(\d\d):(\d\d)/);
  if (!m) return '02:00:00';
  const left = 7200 - (3600 - (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(left / 3600))}:${p(Math.floor((left % 3600) / 60))}:${p(left % 60)}`;
};

// A stable fake id for a clone (UUID-shaped; only ever seen by this browser).
const cloneId = (id, k) => `${id.slice(0, 24)}${((parseInt(id.slice(24, 32), 16) ^ Math.imul(k + 1, 2654435761)) >>> 0).toString(16).padStart(8, '0').slice(-8)}${id.slice(32)}`;

/** Each subject's real questions first, then clones of them up to the Standard count. */
const padBySubject = (questions, idKey, place = {}, order = ORDER) => {
  const out = [];
  for (const s of order) {
    const real = questions.filter((q) => q.subjectName?.toLowerCase().includes(s.slice(0, 5)));
    if (!real.length) continue;
    const block = [...real];
    for (let k = 0; block.length < STANDARD[s]; k++) {
      const src = real[k % real.length];
      block.push({ ...src, [idKey]: cloneId(src[idKey], k), _clone: true });
    }
    // Optionally move one real question to a chosen place in its block (e.g. late in the test).
    const target = place[s];
    if (target) {
      const i = block.findIndex((q) => q[idKey] === target.id);
      if (i >= 0) block.splice(target.index, 0, ...block.splice(i, 1));
    }
    out.push(...block);
  }
  return out;
};

/** The review of the latest full test: 180 questions, right and wrong as its marks say. */
const padReview = (value) => {
  const full = FULL_TESTS[REVIEW_SESSION];
  const padded = padBySubject(value.submissionQuestions, 'questionId');
  for (const s of ORDER) {
    const block = padded.filter((q) => q.subjectName?.toLowerCase().includes(s.slice(0, 5)));
    let right = block.filter((q) => !q._clone && q.isChosenOptionCorrect).length;
    const clones = block.filter((q) => q._clone);
    let wrong = clones.length - Math.max(0, full.right[s] - right);
    // Spread the wrong clones through the block (every n-th), so the palette looks like a real paper.
    const every = wrong > 0 ? clones.length / wrong : Infinity;
    clones.forEach((q, i) => {
      const isWrong = wrong > 0 && Math.floor((i + 1) / every) > Math.floor(i / every);
      const correct = q.optionCommandResponses.find((o) => o.isCorrect)?.label ?? 'A';
      const other = ['A', 'B', 'C', 'D'].find((l) => l !== correct);
      q.chosenOption = isWrong ? other : correct;
      q.isChosenOptionCorrect = !isWrong;
      if (isWrong) wrong--;
      else right++;
    });
  }
  const right = padded.filter((q) => q.isChosenOptionCorrect).length;
  return {
    ...value,
    score: totalOf(REVIEW_SESSION),
    duration: '02:00:00',
    durationUsed: full.used,
    numberOfQuestion: 180,
    numberOfQuestionAttempted: 180,
    numberOfCorrectAnswers: right,
    numberOfWrongAnswers: 180 - right,
    submissionQuestions: padded.map(({ _clone, ...q }) => q),
  };
};

/**
 * Installs the rewrite on a browser context. `state.liveId` is the test being filmed (set once it
 * exists); `state.place` optionally puts a real question at a chosen index in its subject block.
 * `state.order` sets the subject order sent to the test screen (it puts English first and keeps
 * the rest as sent). `state.questions` receives the padded question list the test screen was sent.
 */
export const installStandardMock = async (context, state = {}) => {
  await context.route(/https:\/\/localhost:56824\/api\/v1\/(cbtsessions|submissions)\b.*/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/\/+$/, '');
    const live = state.liveId;

    // Progress saves and submits of the filmed test stay in this browser.
    if (/^\/api\/v1\/submissions\//.test(path) && live && path.endsWith(live)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ isSuccess: true, value: null, message: 'ok' }) });
    }
    if (req.method() !== 'GET') return route.continue();

    const response = await route.fetch();
    let body;
    try { body = await response.json(); } catch { return route.fulfill({ response }); }
    const v = body?.value;
    if (!body?.isSuccess || !v) return route.fulfill({ response, json: body });

    let m;
    if (path === '/api/v1/cbtsessions') {
      v.items = v.items.map((i) => asStandard(i, live));
    } else if ((m = path.match(/^\/api\/v1\/cbtsessions\/configuration\/(.+)$/))) {
      if (FULL_TESTS[m[1]] || m[1] === live) {
        body.value = { ...v, preparedQuestion: { ...STANDARD }, duration: '02:00:00', totalQuestionsCount: 180, timeRemaining: FULL_TESTS[m[1]] ? '00:00:00' : toTwoHours(v.timeRemaining) };
      }
    } else if ((m = path.match(/^\/api\/v1\/cbtsessions\/([^/]+)\/questions$/))) {
      if (m[1] === live) {
        v.questions = padBySubject(v.questions, 'questionId', state.place ?? {}, state.order ?? ORDER).map(({ _clone, ...q }) => q);
        state.questions = v.questions;
      }
    } else if ((m = path.match(/^\/api\/v1\/cbtsessions\/([^/]+)\/submissions\/questions$/))) {
      if (m[1] === REVIEW_SESSION) body.value = padReview(v);
    } else if ((m = path.match(/^\/api\/v1\/cbtsessions\/([^/]+)$/))) {
      body.value = asStandard(v, live);
      if (m[1] === live) body.value.durationRemaining = toTwoHours(v.durationRemaining);
    }
    return route.fulfill({ response, json: body });
  });
};
