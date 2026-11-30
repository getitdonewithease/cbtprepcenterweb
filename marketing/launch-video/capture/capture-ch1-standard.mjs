// Chapter 1 as a Standard test (Full UTME practice: 180 questions, 2 hours), example data via
// standard-mock.mjs. Sets up a real four-subject test, shows it as Standard in this browser only,
// films it, never submits (saves stay in the browser), and cancels it at the end.
import { openSession, shot, BASE } from './session.mjs';
import { sql, SCHEMA } from './db.mjs';
import { installStandardMock } from './standard-mock.mjs';
import { cancelPickUp, setUpTest, settle } from './flow.mjs';

const box = async (locator) => JSON.stringify(await locator.first().boundingBox());
const { browser, context, page } = await openSession();
// Mathematics last, so a real maths question can sit near the end of the paper (question 177).
const state = { order: ['english', 'physics', 'biology', 'mathematics'] };
await installStandardMock(context, state);

// 0. A real four-subject test (the old New Test dialog is never filmed); any size will do.
// The API sometimes leaves Biology out (it has 3 local questions): retry until all four are in.
let sessionId;
for (let attempt = 0; attempt < 8; attempt++) {
  sessionId = await setUpTest(page);
  const subjects = sql(`select count(distinct "SubjectName") from ${SCHEMA}."SessionQuestions" where "CbtSessionId" = '${sessionId}';`)[0]?.[0];
  console.log('SETUP', attempt, subjects);
  if (subjects === '4') break;
}
state.liveId = sessionId;
console.log('SESSION', sessionId);

// 1. The page before the test, now a Full UTME practice (fake clock for the under-5 notice later)
await context.clock.install();
await page.reload();
await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
await settle(page, 1200);
await shot(page, 'ch1-01-summary');
const hold = page.getByRole('button', { name: /hold/i }).first();
console.log('HOLD_BOX', await box(hold));
console.log('SUMMARY_TEXT', (await page.locator('main').innerText()).slice(0, 700).replace(/\n+/g, ' | '));

// 2. Mid-hold, then start
await hold.hover();
await page.mouse.down();
await page.waitForTimeout(500);
await shot(page, 'ch1-02-holding');
await page.waitForTimeout(700);
await page.mouse.up();
await page.waitForURL('**/practice/test/**', { timeout: 30000 });
await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
await settle(page, 1200);

// 3. Choose the real maths question to film (no picture, answer checked in the database),
// put it at question 177, and reload so the test screen gets that order.
const maths = state.questions.filter((q) => /math/i.test(q.subjectName));
const ids = [...new Set(maths.map((q) => q.questionId))];
const rows = sql(`select q."Id", o."Label" from ${SCHEMA}."SessionQuestions" q join ${SCHEMA}."SessionOptions" o on o."SessionQuestionId" = q."Id" and o."IsCorrect" where q."Id" in (${ids.map((i) => `'${i}'`).join(',')});`);
const answer = Object.fromEntries(rows);
const target = maths.find((q) => answer[q.questionId] && !(q.imageUrl && !/null$/i.test(q.imageUrl)) && q.questionContent.length < 160 && !/\?(?!\s*$)/.test(q.questionContent) && !/above|below|diagram|figure|graph|shown|table/i.test(q.questionContent)) ?? maths.find((q) => answer[q.questionId]);
console.log('CANDIDATES', maths.filter((q) => answer[q.questionId]).map((q) => q.questionContent.slice(0, 70)).join(' || '));
console.log('TARGET', answer[target.questionId], '|', target.questionContent, '|', JSON.stringify(target.optionCommandResponses.map((o) => `${o.label ?? o.optionAlpha}: ${o.content ?? o.optionContent}`)));
state.place = { mathematics: { id: target.questionId, index: 36 } };
await page.reload();
await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
await settle(page, 1500);
const at = state.questions.findIndex((q) => q.questionId === target.questionId);
console.log('TARGET_AT', at + 1, 'of', state.questions.length);

// 4. The real exam is full screen: use the app's own button
const fs = page.getByRole('button', { name: /go full screen/i });
if (await fs.count()) { await fs.first().click(); await settle(page, 800); }
await shot(page, 'ch1-03-test-q1');

// 5. Answer the paper up to the filmed question with the app's keys (A-D, N for next)
const letters = ['b', 'a', 'c', 'd'];
for (let i = 0; i < at; i++) {
  await page.keyboard.press(letters[i % 4]);
  await page.waitForTimeout(60);
  await page.keyboard.press('n');
  await page.waitForTimeout(80);
}
await settle(page, 800);
console.log('ON_SCREEN', (await page.locator('main').innerText()).slice(0, 400).replace(/\n+/g, ' | '));
await shot(page, 'ch1-04-test-late');
const radios = page.getByRole('radio');
const rb = [];
for (let i = 0; i < Math.min(4, await radios.count()); i++) rb.push(await radios.nth(i).boundingBox());
console.log('OPTION_BOXES', JSON.stringify(rb));
await page.keyboard.press(answer[target.questionId].toLowerCase());
await settle(page, 400);
await shot(page, 'ch1-05-test-late-picked');

// 6. Under 5 minutes left (the real notice, by moving the clock forward)
const clock = page.getByText(/^\d+:\d\d(:\d\d)?$/).first();
const clockText = (await clock.innerText().catch(() => '')).trim();
const parts = clockText.split(':').map(Number);
const leftSec = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
console.log('CLOCK', clockText, 'BOX', await box(clock));
if (leftSec > 290) await context.clock.fastForward((leftSec - 272) * 1000);
await settle(page, 1500);
await shot(page, 'ch1-06-under-5');
console.log('CLOCK_AFTER', await box(page.getByText(/^\d+:\d\d(:\d\d)?$/).first()));
console.log('NOTICE', await page.getByText(/Under 5 minutes left/).first().locator('..').innerText().catch(() => 'none'));
console.log('NOTICE_BOX', await box(page.getByText(/Under 5 minutes left/).first().locator('..')).catch(() => 'none'));

// 7. Leave the account as it was
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
await cancelPickUp(page);
await browser.close();
