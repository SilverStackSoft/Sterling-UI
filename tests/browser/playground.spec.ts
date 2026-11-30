import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('playground loads fixture name', async ({ page }) => {
  await openFixture(page, 'hello');
  await expect(page.locator('[data-fixture="hello"]')).toBeVisible();
  await shot(page, 'playground');
});
