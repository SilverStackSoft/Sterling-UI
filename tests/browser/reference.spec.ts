import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('reference screen renders all parts', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'project-overview');
  await expect(page.locator('sterling-stat')).toHaveCount(3);
  await expect(page.locator('sterling-stat').first()).toContainText('R 1.2m');
  await expect(page.locator('sterling-callout')).toContainText('2 tasks are blocked');
  await expect(page.getByText('Vendor sign-off', { exact: true })).toBeVisible();
  await expect(page.locator('sterling-detail')).toContainText('Jordan Lee');
  await expect(page.locator('sterling-chart [part="bar"]')).toHaveCount(8);
  await expect(page.locator('sterling-timeline [part="item"]')).toHaveCount(3);
  await expect(page.locator('sterling-table tbody tr')).toHaveCount(4);
  await expect(page.locator('sterling-action-bar').getByRole('button', { name: 'Approve plan' })).toBeVisible();
  await expect(page.locator('sterling-inline-edit')).toContainText('Design sign-off, 20 Dec');
  await shot(page, 'reference-light');
});

test('selecting a task row round-trips with its id', async ({ page }) => {
  await openFixture(page, 'project-overview');
  await page.locator('sterling-table tbody tr', { hasText: 'Vendor sign-off' }).click();
  await expect(page.locator('#action-log')).toContainText('"taskId":"t2"');
});

test('reference screen has zero lint warnings', async ({ page }) => {
  await openFixture(page, 'project-overview');
  await expect(page.locator('#lint')).toHaveAttribute('data-count', '0');
});

test('review_blocked action round-trips to action log', async ({ page }) => {
  await openFixture(page, 'project-overview');
  await page.getByRole('button', { name: 'Review blocked tasks' }).click();
  await expect(page.locator('#action-log')).toContainText('"name":"review_blocked"');
});

test('reference screen in dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await openFixture(page, 'project-overview');
  await expect(page.locator('sterling-detail')).toContainText('Jordan Lee');
  await shot(page, 'reference-dark');
});

test('reference screen at 375px has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await openFixture(page, 'project-overview');
  await expect(page.locator('sterling-detail')).toContainText('Jordan Lee');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await shot(page, 'reference-narrow');
});
