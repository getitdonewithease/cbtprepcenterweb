// Re-films the review, its result (304 / 400), the built-in tutor and the test history as
// Standard tests (example data via standard-mock.mjs). Read-only apart from opening one tutor chat.
import { openSession, shot, BASE } from './session.mjs';
import { installStandardMock, REVIEW_SESSION } from './standard-mock.mjs';

const WRONG_TEXT = /Find the area bounded by the curves/;
const only = process.argv[2]; // optional: "result" | "tutor" | "history"
const { browser, context, page } = await openSession();
await installStandardMock(context);
const wait = (ms) => page.waitForTimeout(ms);
const box = async (l) => JSON.stringify(await l.first().boundingBox());
const run = (part) => !only || only === part;

await page.goto(`${BASE}/practice/review/${REVIEW_SESSION}`);
await wait(3500);

if (run('result')) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(400);
  await shot(page, 'ch3-01-result');
  console.log('RESULT_NUMBER', await box(page.getByText(/^304$/)));
  console.log('RESULT_TEXT', (await page.locator('main').innerText()).slice(0, 600));
}

if (run('tutor')) {
  await page.getByRole('button', { name: /^Missed/ }).click();
  await wait(600);
  const numbers = page.getByRole('navigation', { name: 'Questions' }).getByRole('button', { name: /^Question \d+,/ });
  console.log('MISSED_BUTTONS', await numbers.count());
  for (let i = 0; i < (await numbers.count()); i++) {
    await numbers.nth(i).click();
    await wait(450);
    if (WRONG_TEXT.test(await page.locator('main').innerText())) break;
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(300);
  const question = page.getByText(WRONG_TEXT).first();
  await question.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -140));
  await wait(600);
  await shot(page, 'ch2-01-wrong');
  const ask = page.getByRole('button', { name: /Ask the AI Tutor about my answer/ });
  await ask.scrollIntoViewIfNeeded();
  await wait(500);
  await shot(page, 'ch2-02-ask');
  console.log('ASK_BOX', await box(ask));
  const groups = await page.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="Questions"] *')]
      .filter((e) => /^(Use of English|Mathematics|Physics|Biology)$/.test(e.innerText?.trim() ?? '') && e.children.length === 0)
      .map((e) => { const r = e.getBoundingClientRect(); return `${e.innerText} ${Math.round(r.left)},${Math.round(r.top)}`; }),
  );
  console.log('GROUPS', groups.join(' | '));
  const mathsButtons = await page.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="Questions"] button')]
      .map((b) => ({ n: Number(b.innerText.trim().split(/\s/)[0]), r: b.getBoundingClientRect() }))
      .filter((b) => b.n >= 61 && b.n <= 100)
      .map((b) => `${b.n}:${Math.round(b.r.left)},${Math.round(b.r.top)},${Math.round(b.r.width)},${Math.round(b.r.height)}`),
  );
  console.log('MATHS_BUTTONS', mathsButtons.join(' '));

  await ask.click();
  await wait(1200);
  await shot(page, 'ch2-03-panel-open');
  const pinned = page.getByRole('region', { name: /Question \d+, pinned/ });
  console.log('PINNED_BOX', await box(pinned));
  for (const name of [/Why is my answer wrong/, /Show it step by step/, /Quiz me on this topic/]) {
    console.log('CHIP', name.source, await box(page.getByRole('button', { name })).catch(() => 'none'));
  }
  const step = page.getByRole('button', { name: /Show it step by step/ });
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
    if (/couldn.t answer/i.test(text)) { console.log('TUTOR_ERROR at', i); break; }
  }
  await shot(page, 'ch2-05-reply');
  console.log('REPLY_LEN', last.length);
  console.log('REPLY', last.slice(0, 3500));
  const blocks = await page.evaluate(() =>
    [...document.querySelectorAll('p, li, h1, h2, h3, h4, strong, .katex-display')]
      .map((e) => ({ r: e.getBoundingClientRect(), t: e.innerText.replace(/\s+/g, ' ').slice(0, 90) }))
      .filter((b) => b.r.left > 1080 && b.r.top > 60 && b.r.bottom < 900 && b.r.width > 0)
      .map((b) => `${Math.round(b.r.left)},${Math.round(b.r.top)},${Math.round(b.r.width)},${Math.round(b.r.height)} | ${b.t}`),
  );
  console.log(['BLOCKS', ...blocks].join(String.fromCharCode(10)));
}

if (run('history')) {
  await page.goto(`${BASE}/test-history`);
  await wait(3000);
  await shot(page, 'ch3-02-history-all');
  // The chart's points: every circle/dot drawn in its SVG, in page CSS px.
  const points = await page.evaluate(() =>
    [...document.querySelectorAll('main svg circle, main svg path[d]')]
      .map((e) => ({ tag: e.tagName, r: e.getBoundingClientRect(), cls: e.getAttribute('class') ?? '', fill: e.getAttribute('fill') ?? '' }))
      .filter((p) => p.r.width > 2 && p.r.width < 30 && p.r.top < 600)
      .map((p) => `${p.tag} ${Math.round(p.r.left + p.r.width / 2)},${Math.round(p.r.top + p.r.height / 2)} w${Math.round(p.r.width)} ${p.fill} ${p.cls.slice(0, 60)}`),
  );
  console.log(['POINTS', ...points].join(String.fromCharCode(10)));
  console.log('HISTORY_TEXT', (await page.locator('main').innerText()).slice(0, 900));
}
await browser.close();
