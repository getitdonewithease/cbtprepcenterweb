// Shared test flow: set up a four-subject test from the dashboard and open its page before the test.
import { BASE } from './session.mjs';
export const settle = (page, ms = 800) => page.waitForTimeout(ms);

export const cancelPickUp = async (page) => {
  await page.goto(`${BASE}/test-history`);
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await settle(page, 600);
  const cancel = page.locator('main').getByRole('button', { name: /^cancel$/i });
  if (!(await cancel.count())) return;
  await cancel.first().click();
  await settle(page, 400);
  await page.getByRole('button', { name: /^yes, cancel$/i }).first().click();
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await settle(page, 800);
};

export const setUpTest = async (page) => {
  await cancelPickUp(page);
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
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  return page.url().split('/').pop();
};

export const holdToStart = async (page) => {
  const hold = page.getByRole('button', { name: /hold/i }).first();
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(1200);
  await page.mouse.up();
  await page.waitForURL('**/practice/test/**', { timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await settle(page, 1000);
};
