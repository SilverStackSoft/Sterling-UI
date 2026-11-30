import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

const bg = (page: import('@playwright/test').Page) =>
  page.locator('sterling-surface').evaluate((el) => getComputedStyle(el).backgroundColor);

const primaryButtonBg = (page: import('@playwright/test').Page) =>
  page
    .locator('sterling-surface')
    .getByRole('button', { name: 'Primary action' })
    .evaluate((el) => getComputedStyle(el).backgroundColor);

test('light tokens applied', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'theme');
  await expect.poll(() => bg(page)).toBe('rgb(255, 255, 255)');
  expect(await primaryButtonBg(page)).toBe('rgb(9, 105, 218)');
  await shot(page, 'theme-light');
});

test('dark tokens applied', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openFixture(page, 'theme');
  await expect.poll(() => bg(page)).toBe('rgb(22, 27, 34)');
  expect(await primaryButtonBg(page)).toBe('rgb(68, 147, 248)');
  await shot(page, 'theme-dark');
});

test('host override wins', async ({ page }) => {
  await openFixture(page, 'theme');
  await page.locator('#surface-host').evaluate((el) => el.style.setProperty('--sterling-accent', 'rgb(255, 0, 0)'));
  await expect.poll(() => primaryButtonBg(page)).toBe('rgb(255, 0, 0)');
  await shot(page, 'theme-override');
});
