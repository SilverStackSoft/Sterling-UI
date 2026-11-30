import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

const rows = (page: import('@playwright/test').Page) => page.locator('sterling-table tbody tr');

test('renders columns and rows from data model path', async ({ page }) => {
  await openFixture(page, 'table');
  await expect(page.locator('sterling-table th')).toHaveText(['Task', 'Owner', 'Days open']);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).first()).toContainText('Design review');
  await expect(page.locator('sterling-table caption')).toHaveText('Open tasks');
  await shot(page, 'table');
});

test('clicking a header sorts rows', async ({ page }) => {
  await openFixture(page, 'table');
  const days = page.locator('sterling-table th', { hasText: 'Days open' });
  await days.click();
  await expect(rows(page).first()).toContainText('Kick-off deck');
  await expect(days).toHaveAttribute('aria-sort', 'ascending');
  await days.click();
  await expect(rows(page).first()).toContainText('Vendor sign-off');
  await expect(days).toHaveAttribute('aria-sort', 'descending');
});

test('selecting a row writes selected path and emits action with context', async ({ page }) => {
  await openFixture(page, 'table');
  await rows(page).nth(1).click();
  await expect(rows(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#action-log')).toContainText('"name":"open_task"');
  await expect(page.locator('#action-log')).toContainText('"taskId":"t2"');
  await shot(page, 'table-selected');
});

test('keyboard Enter selects the focused row', async ({ page }) => {
  await openFixture(page, 'table');
  await rows(page).nth(2).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#action-log')).toContainText('"taskId":"t3"');
});

test('empty rows show empty state', async ({ page }) => {
  await openFixture(page, 'table-empty');
  await expect(page.locator('sterling-table [part="empty"]')).toHaveText('No overdue tasks');
});

test('rows without ids are keyed by their original index, even after sorting', async ({ page }) => {
  await openFixture(page, 'table-noid');
  const days = page.locator('sterling-table th', { hasText: 'Days' });
  await days.click();
  await days.click(); // descending: B (index 1) first
  await expect(rows(page).first()).toContainText('B');
  await rows(page).first().click();
  await expect(page.locator('#action-log')).toContainText('"row":"1"');
});
