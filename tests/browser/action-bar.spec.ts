import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

const button = (page: import('@playwright/test').Page, name: string) =>
  page.locator('sterling-action-bar').getByRole('button', { name });

test('each button emits its own action name', async ({ page }) => {
  await openFixture(page, 'action-bar');
  await button(page, 'Approve plan').click();
  await expect(page.locator('#action-log')).toContainText('"name":"approve_plan"');
  await button(page, 'Message team').click();
  await expect(page.locator('#action-log')).toContainText('"name":"message_team"');
  await shot(page, 'action-bar');
});

test('primary uses accent background, danger uses negative', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'action-bar');
  const bg = (name: string) => button(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
  const fg = (name: string) => button(page, name).evaluate((el) => getComputedStyle(el).color);
  expect(await bg('Approve plan')).toBe('rgb(9, 105, 218)');
  expect(await fg('Cancel project')).toBe('rgb(207, 34, 46)');
});

test('wraps at 375px without horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await openFixture(page, 'action-bar');
  await expect(button(page, 'Approve plan')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await shot(page, 'action-bar-narrow');
});
