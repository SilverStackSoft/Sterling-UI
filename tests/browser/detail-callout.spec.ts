import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('detail renders label/value pairs as dl', async ({ page }) => {
  await openFixture(page, 'detail-callout');
  const dl = page.locator('sterling-detail dl');
  await expect(dl.locator('dt')).toHaveText(['Owner', 'Due', 'Status']);
  await expect(dl.locator('dd')).toHaveText(['Jordan Lee', '14 Feb 2027', 'At risk']);
  await expect(page.locator('sterling-detail')).toContainText('Project Atlas');
  await shot(page, 'detail-callout');
});

test('callout tone warning uses --sterling-warning border', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'detail-callout');
  const box = page.locator('sterling-callout [part="callout"]');
  await expect(box).toContainText('2 tasks are blocked');
  expect(await box.evaluate((el) => getComputedStyle(el).borderLeftColor)).toBe('rgb(154, 103, 0)');
});

test('callout action emits sterling-action with its name', async ({ page }) => {
  await openFixture(page, 'detail-callout');
  await page.locator('sterling-callout').getByRole('button', { name: 'Review blocked tasks' }).click();
  await expect(page.locator('#action-log')).toContainText('"name":"review_blocked"');
  await expect(page.locator('#action-log')).toContainText('"sourceComponentId":"warn"');
});
