import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('lint panel shows collection-only warning for list-only fixture', async ({ page }) => {
  await openFixture(page, 'list-only');
  await expect(page.locator('#lint li[data-rule="collection-only"]')).toBeVisible();
  await expect(page.locator('#lint')).toContainText(/only a list/i);
  await shot(page, 'lint-list-only');
});

test('no warnings for stat fixture', async ({ page }) => {
  await openFixture(page, 'stat');
  await expect(page.locator('#lint')).toHaveAttribute('data-count', '0');
});
