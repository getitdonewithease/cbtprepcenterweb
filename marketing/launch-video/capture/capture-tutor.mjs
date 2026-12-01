// Captures the built-in tutor answering "Show it step by step" on the wrong maths question.
import { openSession, shot, BASE } from './session.mjs';

const REVIEW_SESSION = 'f1606583-c133-41a7-8178-8f30759b2cea';
const WRONG_TEXT = /Find the area bounded by the curves/;
const { browser, page } = await openSession();
const wait = (ms) => page.waitForTimeout(ms);
const box = async (l) => JSON.stringify(await l.first().boundingBox());

await page.goto(`${BASE}/practice/review/${REVIEW_SESSION}`);
await wait(3500);
await page.getByRole('button', { name: /^Missed/ }).click();
await wait(600);
const numbers = page.getByRole('navigation', { name: 'Questions' }).getByRole('button', { name: /^Question \d+,/ });
for (let i = 0; i < (await numbers.count()); i++) {
  await numbers.nth(i).click();
  await wait(500);
  if (WRONG_TEXT.test(await page.locator('main').innerText())) break;
}
const ask = page.getByRole('button', { name: /Ask the AI Tutor about my answer/ });
await ask.scrollIntoViewIfNeeded();
await wait(500);
await shot(page, 'ch2-02-ask');
console.log('ASK_BOX', await box(ask));
await ask.click();
await wait(1200);
await shot(page, 'ch2-03-panel-open');

// The tutor panel: the region holding the pinned question.
const pinned = page.getByRole('region', { name: /Question \d+, pinned/ });
console.log('PINNED_BOX', await box(pinned));
const step = page.getByRole('button', { name: /Show it step by step/ });
console.log('STEP_BOX', await box(step));
await step.click();
const panelText = () =>
  page.evaluate(() => {
    const el = document.querySelector('[aria-label$=", pinned"]');
    let p = el;
    while (p && p.parentElement && p.getBoundingClientRect().left > 1000 && p.parentElement.getBoundingClientRect().left > 1000) p = p.parentElement;
    return p ? p.innerText : '';
  });
let last = '';
let still = 0;
for (let i = 0; i < 120 && still < 5; i++) {
  await wait(800);
  const text = await panelText();
  still = text === last && text.length > 300 ? still + 1 : 0;
  last = text;
  await shot(page, `ch2-04-stream-${String(i).padStart(3, '0')}`);
}
await shot(page, 'ch2-05-reply');
console.log('REPLY_LEN', last.length);
console.log('REPLY', last.slice(0, 3000));

// The reply scrolled to its end: wheel over the panel, then log where its last blocks sit.
await page.mouse.move(1260, 600);
for (let k = 0; k < 25; k++) { await page.mouse.wheel(0, 400); await wait(120); }
await wait(800);
await shot(page, 'ch2-06-reply-end');
const blocks = await page.evaluate(() =>
  [...document.querySelectorAll('p, li, h1, h2, h3, h4, strong')]
    .map((e) => ({ r: e.getBoundingClientRect(), t: e.innerText.replace(/\s+/g, ' ').slice(0, 90) }))
    .filter((b) => b.r.left > 1080 && b.r.top > 60 && b.r.bottom < 900 && b.r.width > 0)
    .map((b) => `${Math.round(b.r.left)},${Math.round(b.r.top)},${Math.round(b.r.width)},${Math.round(b.r.height)} | ${b.t}`),
);
console.log(['END_BLOCKS', ...blocks].join(String.fromCharCode(10)));
await browser.close();
