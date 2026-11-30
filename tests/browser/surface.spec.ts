import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

test('renders basic fixture', async ({ page }) => {
  await openFixture(page, 'basic');
  await expect(page.locator('sterling-surface').getByText('Hello Sterling')).toBeVisible();
  await shot(page, 'surface-basic');
});

test('button click emits sterling-action', async ({ page }) => {
  await openFixture(page, 'basic');
  await page.locator('sterling-surface').getByRole('button', { name: 'Say hi' }).click();
  await expect(page.locator('#action-log')).toContainText('"name":"greet"');
  await expect(page.locator('#action-log')).toContainText('"sourceComponentId":"greet"');
  await shot(page, 'surface-action');
});

test('unknown type renders error box, rest still renders', async ({ page }) => {
  await openFixture(page, 'unknown-type');
  await expect(page.locator('sterling-surface [part="sterling-error"]')).toBeVisible();
  await expect(page.locator('sterling-surface').getByText('Still rendered')).toBeVisible();
  await shot(page, 'surface-unknown-type');
});

test('queues messages before connect', async ({ page }) => {
  await openFixture(page, 'hello');
  await page.evaluate(async () => {
    const res = await fetch('/fixtures/basic.json');
    const msgs = await res.json();
    const el = document.createElement('sterling-surface') as HTMLElement & { processMessages(m: unknown[]): void };
    el.id = 'late';
    el.processMessages(msgs);
    document.body.appendChild(el);
  });
  await expect(page.locator('#late').getByText('Hello Sterling')).toBeVisible();
});

test('invalid props on one node render an error box, siblings still render', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openFixture(page, 'invalid-prop');
  await expect(page.locator('sterling-surface [part="sterling-error"]')).toContainText('bad');
  await expect(page.locator('sterling-surface').getByText('Good sibling')).toBeVisible();
  expect(errors).toEqual([]);
  await shot(page, 'surface-invalid-prop');
});
