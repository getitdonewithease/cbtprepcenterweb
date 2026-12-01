// Shared helpers for capturing real Fasiti screens (local stack, test account).
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '../../..');
export const OUT = resolve(here, '../public/captures');
export const BASE = 'http://localhost:5173';
mkdirSync(OUT, { recursive: true });

export const openSession = async ({ fakeClock = false } = {}) => {
  const account = JSON.parse(readFileSync(resolve(ROOT, 'tests/fixtures/local-review-account.json'), 'utf8'));
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
  });
  if (fakeClock) await context.clock.install();
  const page = await context.newPage();
  await page.goto(`${BASE}/signin`);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard', { timeout: 90000 });
  await page.waitForLoadState('networkidle');
  return { browser, context, page };
};

// Hides two notices a real candidate would not see: the full-screen reminder (headless
// full screen is not detected by the app) and "This picture didn't load" (the image URL
// bug in the local API data). Nothing else on the page is changed.
const HIDE = [/^Full screen is off\./, /^This picture didn.t load\./];
export const tidy = (page) =>
  page.evaluate((sources) => {
    const patterns = sources.map((s) => new RegExp(s));
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (!patterns.some((p) => p.test(own))) continue;
      let block = el;
      while (block.parentElement && block.parentElement.children.length === 1) block = block.parentElement;
      const banner = block.closest('[role="status"], [role="region"], aside, section') ?? block.parentElement ?? block;
      (banner.innerText.length < 160 ? banner : block).style.display = 'none';
    }
  }, HIDE.map((r) => r.source));

export const shot = async (page, name) => {
  await tidy(page);
  await page.waitForTimeout(120);
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });
};
