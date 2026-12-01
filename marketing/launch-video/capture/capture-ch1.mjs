// Captures the real screens for the opener and chapter 1 (speed) from the local stack.
// Sets up a four-subject test, films it, never submits, and cancels it at the end so the
// test account is left as it was.
import { openSession, shot, BASE } from './session.mjs';
import { sql, SCHEMA } from './db.mjs';

const settle = (page, ms = 800) => page.waitForTimeout(ms);
const box = async (locator) => JSON.stringify(await locator.first().boundingBox());
// The fake clock goes in only after the test is set up: with it installed earlier the API
// built the test without Biology (30 questions) every time.
const { browser, context, page } = await openSession();

const cancelPickUp = async () => {
  await page.goto(`${BASE}/test-history`);
  await page.waitForLoadState('networkidle');
  await settle(page, 600);
  const cancel = page.locator('main').getByRole('button', { name: /^cancel$/i });
  if (!(await cancel.count())) return;
  await cancel.first().click();
  await settle(page, 500);
  await page.getByRole('button', { name: /^yes, cancel$/i }).first().click();
  await page.waitForLoadState('networkidle');
  await settle(page, 800);
};

// 0. Set up a four-subject test (the old New Test dialog is never filmed). The API sometimes
// leaves Biology out (30 questions; Biology has only 3 local questions), so retry until 33.
for (let attempt = 0; attempt < 6; attempt++) {
  await cancelPickUp();
  await page.goto(`${BASE}/dashboard`);
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.getByRole('button', { name: 'Start a full UTME practice' }).click();
  const dialog = page.getByRole('dialog');
  for (const s of ['English', 'Mathematics', 'Biology', 'Physics']) {
    const b = dialog.getByRole('button', { name: new RegExp(`^${s}$`, 'i') });
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
  }
  await dialog.getByRole('button', { name: 'Prepare Questions' }).click();
  await page.waitForURL('**/practice/summary/**', { timeout: 15000 }).catch(async () => {
    await page.goto(`${BASE}/test-history`);
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    await page.locator('main').locator('a, button').filter({ hasText: /^Start$/ }).first().click();
    await page.waitForURL('**/practice/summary/**', { timeout: 30000 });
  });
  const id = page.url().split('/').pop();
  const [[count]] = sql(`select "NumberOfQuestion" from ${SCHEMA}."CbtSessions" where "Id" = '${id}';`);
  console.log('SETUP', attempt, count);
  if (count === '33') break;
}

// 1. Page before a test (reloaded with the fake clock, used later for the under-5 notice)
await context.clock.install();
await page.reload();
await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
await page.waitForLoadState('networkidle');
await settle(page);
await shot(page, 'ch1-01-summary');
const hold = page.getByRole('button', { name: /hold/i }).first();
console.log('HOLD_BOX', await box(hold));

// 2. Mid-hold (real fill state), then start
// Hear the questions the test screen loads, so the filmed pick can be the correct answer.
let questions = null;
page.on('response', async (r) => {
  if (/\/cbtsessions\/[^/]+\/questions\/?$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET') {
    try { questions = (await r.json()).value.questions; } catch {}
  }
});
const sessionId = page.url().split('/').pop();
await hold.hover();
await page.mouse.down();
await page.waitForTimeout(500);
await shot(page, 'ch1-02-holding');
await page.waitForTimeout(700);
await page.mouse.up();
await page.waitForURL('**/practice/test/**', { timeout: 30000 });
await page.waitForLoadState('networkidle');
await settle(page, 1200);

// 3. The real exam is full screen: use the app's own button
const fs = page.getByRole('button', { name: /go full screen/i });
if (await fs.count()) { await fs.first().click(); await settle(page, 800); }
console.log('FULLSCREEN', await page.evaluate(() => !!document.fullscreenElement));
await shot(page, 'ch1-03-test-q1');

// 4. Answer most questions with the app's keys (A–D, N for next)
const letters = ['b', 'a', 'c', 'd'];
for (let i = 0; i < 29; i++) {
  await page.keyboard.press(letters[i % 4]);
  await page.waitForTimeout(110);
  await page.keyboard.press('n');
  await page.waitForTimeout(150);
}
await settle(page, 600);
await shot(page, 'ch1-04-test-late');
const radios = page.getByRole('radio');
const rb = [];
for (let i = 0; i < Math.min(4, await radios.count()); i++) rb.push(await radios.nth(i).boundingBox());
console.log('OPTION_BOXES', JSON.stringify(rb));
// The test screen's order: grouped by subject, English first, otherwise as sent.
const isEnglish = (s) => s.toLowerCase().includes('english');
const subjects = [];
for (const q of questions ?? []) if (!subjects.includes(q.subjectName)) subjects.push(q.subjectName);
subjects.sort((a, b) => Number(isEnglish(b)) - Number(isEnglish(a)));
const ordered = subjects.flatMap((s) => questions.filter((q) => q.subjectName === s));
const current = ordered[29];
const [[right]] = sql(`select o."Label" from ${SCHEMA}."SessionQuestions" q join ${SCHEMA}."SessionOptions" o on o."SessionQuestionId" = q."Id" and o."IsCorrect" where q."Id" = '${current.questionId}';`);
console.log('PICK', right, '|', current.questionContent.slice(0, 80));
await page.keyboard.press(right.toLowerCase());
await settle(page, 400);
await shot(page, 'ch1-05-test-late-picked');

// 5. Under 5 minutes left (real notice, by moving the clock forward)
const clock = page.getByText(/^\d+:\d\d(:\d\d)?$/).first();
const clockText = (await clock.innerText().catch(() => '')).trim();
const parts = clockText.split(':').map(Number);
const leftSec = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
console.log('CLOCK', clockText, 'BOX', await box(clock));
if (leftSec > 290) await context.clock.fastForward((leftSec - 272) * 1000);
await settle(page, 1500);
await shot(page, 'ch1-06-under-5');
console.log('NOTICE', await page.getByText(/Under 5 minutes left/).first().locator('..').innerText().catch(() => 'none'));
console.log('SUBMIT_BOX', await box(page.getByRole('button', { name: /^submit$/i })));

// 6. Leave the account as it was
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
await cancelPickUp();
console.log('HISTORY', (await page.locator('main').innerText()).slice(0, 300));
await browser.close();
