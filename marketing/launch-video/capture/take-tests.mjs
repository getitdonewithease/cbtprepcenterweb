// Takes real four-subject tests through the app as the LOCAL test account, answering each
// question right or wrong on purpose so the score history rises. Submits through the UI.
// Usage: node take-tests.mjs 0.3 0.5 0.8   (one accuracy per test, oldest first)
import { openSession, BASE } from './session.mjs';
import { setUpTest, holdToStart, settle } from './flow.mjs';
import { sql, SCHEMA } from './db.mjs';

const accuracies = process.argv.slice(2).map(Number);
if (!accuracies.length) throw new Error('Pass one accuracy per test, e.g. 0.3 0.5 0.8');
const isEnglish = (s) => s.toLowerCase().includes('english');
const { browser, page } = await openSession();

const results = [];
for (const [testIndex, accuracy] of accuracies.entries()) {
  const last = testIndex === accuracies.length - 1;
  let questions = null;
  const onResponse = async (r) => {
    if (/\/cbtsessions\/[^/]+\/questions\/?$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET') {
      try { questions = (await r.json()).value.questions; } catch {}
    }
  };
  page.on('response', onResponse);
  const sessionId = await setUpTest(page);
  await holdToStart(page);
  for (let i = 0; i < 20 && !questions; i++) await settle(page, 300);
  page.off('response', onResponse);
  if (!questions) throw new Error('Questions response not seen');

  // The test screen's order: grouped by subject, English first, otherwise as sent.
  const subjects = [];
  for (const q of questions) if (!subjects.includes(q.subjectName)) subjects.push(q.subjectName);
  subjects.sort((a, b) => Number(isEnglish(b)) - Number(isEnglish(a)));
  const ordered = subjects.flatMap((s) => questions.filter((q) => q.subjectName === s));

  const correct = Object.fromEntries(
    sql(`select q."Id", o."Label" from ${SCHEMA}."SessionQuestions" q join ${SCHEMA}."SessionOptions" o on o."SessionQuestionId" = q."Id" and o."IsCorrect" where q."CbtSessionId" = '${sessionId}';`),
  );

  // On the last test, one maths question with a formula is answered wrong for the review scene.
  const reviewPick = last ? ordered.find((q) => q.subjectName === 'mathematics' && q.questionContent.includes('$') && correct[q.questionId]) : null;

  for (const [i, q] of ordered.entries()) {
    const right = correct[q.questionId];
    const labels = q.optionCommandResponses.map((o) => o.label);
    let wantRight = ((i * 7 + testIndex * 3) % 10) < accuracy * 10;
    if (last && q.subjectName === 'biology') wantRight = true;
    if (reviewPick && q.questionId === reviewPick.questionId) wantRight = false;
    const letter = wantRight && right ? right : labels.find((l) => l !== right) ?? labels[0];
    await page.keyboard.press(letter.toLowerCase());
    await page.waitForTimeout(90);
    if (i < ordered.length - 1) { await page.keyboard.press('n'); await page.waitForTimeout(130); }
  }
  await settle(page, 600);

  await page.getByRole('button', { name: /^submit$/i }).first().click();
  await settle(page, 600);
  await page.getByRole('dialog').getByRole('button', { name: /submit/i }).last().click();
  await page.waitForURL('**/practice/review/**', { timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await settle(page, 1500);
  const [score] = sql(`select "Score", "MaxScore", "NumberOfCorrectAnswers", "NumberOfQuestion" from ${SCHEMA}."CbtSessions" where "Id" = '${sessionId}';`);
  results.push({ sessionId, accuracy, score: score.join('/'), reviewPick: reviewPick?.questionId ?? null, reviewText: reviewPick?.questionContent.slice(0, 90) ?? null });
  console.log(JSON.stringify(results[results.length - 1]));
}
await page.goto(`${BASE}/dashboard`);
await browser.close();
