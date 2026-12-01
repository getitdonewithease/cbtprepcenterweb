// Captures the dashboard's Study next card (the weak topic the API reports) and measures it.
import { openSession, shot, BASE } from './session.mjs';
const { browser, page } = await openSession();
const box = async (l) => JSON.stringify(await l.first().boundingBox());
await page.goto(`${BASE}/dashboard`);
await page.waitForTimeout(2500);
const heading = page.getByRole('heading', { name: 'Study next' });
await heading.scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -60));
await page.waitForTimeout(600);
await shot(page, 'ch3-04-study-next');
console.log('HEADING', await box(heading));
console.log('TOPIC', await box(page.getByText(/^Integration \(Area under a curve\)$/)));
console.log('REASON', await box(page.getByText(/your answers show this topic needs the most work/)));
console.log('PRACTISE', await box(page.getByRole('button', { name: /^Practise / })));
console.log('TEACH', await box(page.getByRole('button', { name: /teach it first/ })));
await browser.close();
