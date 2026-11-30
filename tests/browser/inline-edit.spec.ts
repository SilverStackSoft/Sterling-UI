import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

const owner = (page: import('@playwright/test').Page) =>
  page.locator('sterling-inline-edit').filter({ hasText: 'Owner' });

test('click to edit, Enter commits and updates bound text elsewhere', async ({ page }) => {
  await openFixture(page, 'inline-edit');
  await owner(page).locator('[part="display"]').click();
  const input = owner(page).locator('[part="input"]');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Jordan Lee');
  await shot(page, 'inline-edit-editing');
  await input.fill('Sam Rivera');
  await input.press('Enter');
  await expect(owner(page).locator('[part="display"]')).toContainText('Sam Rivera');
  await expect(page.locator('sterling-surface a2ui-basic-text').getByText('Sam Rivera', { exact: true })).toBeVisible();
  await shot(page, 'inline-edit-committed');
});

test('commit emits action with the new value', async ({ page }) => {
  await openFixture(page, 'inline-edit');
  await owner(page).locator('[part="display"]').click();
  await owner(page).locator('[part="input"]').fill('Sam Rivera');
  await owner(page).locator('[part="input"]').press('Enter');
  await expect(page.locator('#action-log')).toContainText('"name":"owner_changed"');
  await expect(page.locator('#action-log')).toContainText('"owner":"Sam Rivera"');
});

test('Escape restores original and emits nothing', async ({ page }) => {
  await openFixture(page, 'inline-edit');
  await owner(page).locator('[part="display"]').click();
  await owner(page).locator('[part="input"]').fill('Nope');
  await owner(page).locator('[part="input"]').press('Escape');
  await expect(owner(page).locator('[part="display"]')).toContainText('Jordan Lee');
  await expect(page.locator('sterling-surface a2ui-basic-text').getByText('Jordan Lee', { exact: true })).toBeVisible();
  await expect(page.locator('#action-log')).toHaveText('');
});

test('number input type', async ({ page }) => {
  await openFixture(page, 'inline-edit');
  const budget = page.locator('sterling-inline-edit').filter({ hasText: 'Budget' });
  await budget.locator('[part="display"]').click();
  await expect(budget.locator('[part="input"]')).toHaveAttribute('type', 'number');
});

test('number input writes a number', async ({ page }) => {
  await openFixture(page, 'inline-edit');
  const budget = page.locator('sterling-inline-edit').filter({ hasText: 'Budget' });
  await budget.locator('[part="display"]').click();
  await budget.locator('[part="input"]').fill('1900');
  await budget.locator('[part="input"]').press('Enter');
  await expect(page.locator('#action-log')).toContainText('"budget":1900');
});
