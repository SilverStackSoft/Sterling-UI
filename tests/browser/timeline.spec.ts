import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('renders items in order with time and title', async ({ page }) => {
  await openFixture(page, 'timeline');
  const items = page.locator('sterling-timeline [part="item"]');
  await expect(items).toHaveCount(4);
  await expect(items.first()).toContainText('Today 09:12');
  await expect(items.first()).toContainText('Vendor sign-off blocked');
  await expect(items.last()).toContainText('Project created');
  await expect(page.locator('sterling-timeline')).toContainText('Recent activity');
  await shot(page, 'timeline');
});

test('tone danger colours the dot --st-negative', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'timeline');
  const dot = page.locator('sterling-timeline [part="item"]').first().locator('[part="dot"]');
  expect(await dot.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(207, 34, 46)');
});
