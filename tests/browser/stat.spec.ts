import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('renders label and literal value', async ({ page }) => {
  await openFixture(page, 'stat');
  const stat = page.locator('sterling-stat').filter({ hasText: 'Tasks done' });
  await expect(stat).toContainText('42 / 60');
  await expect(stat).toContainText('70% complete');
  await shot(page, 'stat');
});

test('renders bound value from data model', async ({ page }) => {
  await openFixture(page, 'stat');
  await expect(page.locator('sterling-stat').filter({ hasText: 'Budget spent' })).toContainText('R 1.2m');
});

test('trend up uses positive color', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'stat');
  const delta = page.locator('sterling-stat').filter({ hasText: 'Tasks done' }).locator('[part="delta"]');
  await expect(delta).toHaveText(/\+6 this week/);
  expect(await delta.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(26, 127, 55)');
});

test('missing path renders empty, not "undefined"', async ({ page }) => {
  await openFixture(page, 'stat');
  const stat = page.locator('sterling-stat').filter({ hasText: 'Days left' });
  await expect(stat).toBeVisible();
  await expect(stat).not.toContainText('undefined');
  await expect(stat).not.toContainText('null');
});
