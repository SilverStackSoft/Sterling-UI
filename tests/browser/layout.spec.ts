import { test, expect, type Page } from '@playwright/test';
import { openFixture, shot } from './helpers';

const boxes = async (page: Page) => {
  const split = page.locator('sterling-split');
  const primary = await split.locator('[part="primary"]').boundingBox();
  const secondary = await split.locator('[part="secondary"]').boundingBox();
  return { primary: primary!, secondary: secondary! };
};

test('split renders primary and secondary side by side at 1280px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openFixture(page, 'layout');
  await expect(page.getByText('Secondary pane')).toBeVisible();
  const { primary, secondary } = await boxes(page);
  expect(secondary.x).toBeGreaterThan(primary.x);
  expect(Math.abs(secondary.y - primary.y)).toBeLessThan(2);
  await shot(page, 'layout-wide');
});

test('ratio 2:1 gives primary ~2x width', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openFixture(page, 'layout-21');
  await expect(page.getByText('Secondary pane')).toBeVisible();
  const { primary, secondary } = await boxes(page);
  const ratio = primary.width / secondary.width;
  expect(ratio).toBeGreaterThan(1.8);
  expect(ratio).toBeLessThan(2.2);
});

test('split stacks at 375px with no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openFixture(page, 'layout');
  await expect(page.getByText('Secondary pane')).toBeVisible();
  const { primary, secondary } = await boxes(page);
  expect(secondary.y).toBeGreaterThan(primary.y + primary.height - 1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await shot(page, 'layout-narrow');
});

test('section shows title and child', async ({ page }) => {
  await openFixture(page, 'layout');
  const section = page.locator('sterling-section');
  await expect(section.locator('[part="title"]')).toHaveText('Project Atlas');
  await expect(section).toContainText('Everything needed to unblock this week.');
  await expect(section.getByText('Primary pane')).toBeVisible();
});
