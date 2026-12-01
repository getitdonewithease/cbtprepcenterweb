// Captures chapter 2 (review + built-in tutor) and chapter 3 (result, history, Study next)
// from the LOCAL test account. Read-only apart from opening one tutor chat.
import { openSession, shot, BASE } from './session.mjs';

const REVIEW_SESSION = 'f1606583-c133-41a7-8178-8f30759b2cea';
const WRONG_TEXT = /Find the area bounded by the curves/;
const { browser, page } = await openSession();
const wait = (ms) => page.waitForTimeout(ms);
const box = async (l) => JSON.stringify(await l.first().boundingBox());

// --- Chapter 3: result at the top of the review
await page.goto(`${BASE}/practice/review/${REVIEW_SESSION}`);
await wait(3500);
await shot(page, 'ch3-01-result');
console.log('RESULT_NUMBER', await box(page.getByText(/^25$/)));

// --- Chapter 2: the wrong maths question
await page.getByRole('button', { name: /^Missed/ }).click();
await wait(600);
const numbers = page.getByRole('navigation', { name: 'Questions' }).getByRole('button', { name: /^Question \d+,/ });
console.log('MISSED_BUTTONS', await numbers.count());
let found = false;
for (let i = 0; i < (await numbers.count()); i++) {
  await numbers.nth(i).click();
  await wait(500);
  if (WRONG_TEXT.test(await page.locator('main').innerText())) { found = true; break; }
}
console.log('FOUND_WRONG', found);
const question = page.getByText(WRONG_TEXT).first();
await question.scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -140));
await wait(600);
await shot(page, 'ch2-01-wrong');
console.log('QUESTION_BOX', await box(question));
const ask = page.getByRole('button', { name: /Ask the AI Tutor about my answer/ });
await ask.scrollIntoViewIfNeeded();
await wait(400);
await shot(page, 'ch2-02-ask');
console.log('ASK_BOX', await box(ask));
console.log('REVIEW_TEXT', (await page.locator('main').innerText()).match(/Question \d+ of 33[\s\S]{0,900}/)?.[0]);

// --- The tutor: open it from the question, capture the stream as it arrives
await ask.click();
await wait(900);
await shot(page, 'ch2-03-panel-open');
const panel = page.getByRole('dialog').or(page.getByRole('complementary')).last();
console.log('PANEL_BOX', await box(panel));
let last = '';
let still = 0;
for (let i = 0; i < 90 && still < 4; i++) {
  await wait(1000);
  const text = await panel.innerText().catch(() => '');
  still = text === last ? still + 1 : 0;
  last = text;
  if (i % 2 === 0) await shot(page, `ch2-04-stream-${String(i).padStart(2, '0')}`);
}
await shot(page, 'ch2-05-reply');
console.log('REPLY', last.slice(0, 2500));

// Scroll the conversation to the end too, in case the reply runs past the panel
await page.evaluate(() => {
  for (const el of document.querySelectorAll('[role="log"], [aria-live]')) el.scrollTop = el.scrollHeight;
});
await wait(600);
await shot(page, 'ch2-06-reply-end');

// --- Chapter 3: history (all tests, then the Full tests filter)
await page.goto(`${BASE}/test-history`);
await wait(2500);
await shot(page, 'ch3-02-history-all');
await page.getByRole('button', { name: /^Full tests$/ }).or(page.getByRole('radio', { name: /^Full tests$/ })).first().click().catch(() => console.log('no full filter'));
await wait(1500);
await shot(page, 'ch3-03-history-full');

// --- Chapter 3: Study next on the dashboard
await page.goto(`${BASE}/dashboard`);
await wait(2500);
const studyNext = page.getByRole('heading', { name: 'Study next' });
await studyNext.scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -60));
await wait(600);
await shot(page, 'ch3-04-study-next');
console.log('STUDY_HEADING', await box(studyNext));
console.log('TOPIC', await box(page.getByText('Binomial Expansion', { exact: true })));
console.log('TEACH', await box(page.getByRole('button', { name: /teach it first/ })));
await browser.close();
