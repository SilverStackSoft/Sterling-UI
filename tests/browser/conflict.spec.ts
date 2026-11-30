import { test, expect, type Page } from '@playwright/test';
import { openFixture, shot } from './helpers';

type SurfaceEl = HTMLElement & { processMessages(m: unknown[]): void; revision: number };

const surface = (page: Page) => page.locator('#surface-host sterling-surface');
const owner = (page: Page) => page.locator('sterling-inline-edit [part="display"]');

const revision = (page: Page) =>
  page.evaluate(() => (document.querySelector('#surface-host sterling-surface') as SurfaceEl).revision);

const send = (page: Page, msgs: unknown[]) =>
  page.evaluate((m) => (document.querySelector('#surface-host sterling-surface') as SurfaceEl).processMessages(m), msgs);

const agentData = (path: string, value: unknown, baseRevision?: number) => ({
  version: '1.0',
  updateDataModel: {
    surfaceId: 'main',
    path,
    value,
    ...(baseRevision === undefined ? {} : { metadata: { extensions: { sterling: { baseRevision } } } }),
  },
});

async function userEditsOwner(page: Page, value: string) {
  await owner(page).click();
  await page.locator('sterling-inline-edit [part="input"]').fill(value);
  await page.locator('sterling-inline-edit [part="input"]').press('Enter');
  await expect(owner(page)).toContainText(value);
}

test('revision counts applied agent messages', async ({ page }) => {
  await openFixture(page, 'conflict');
  expect(await revision(page)).toBe(3);
});

test('action carries revision and edits', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await surface(page).getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#action-log')).toContainText('"name":"save"');
  await expect(page.locator('#action-log')).toContainText('"sterling":{"revision":4,"edits":{"/project/owner":"Sam Rivera"}}');
});

test('stale agent update on edited path is rejected and user value kept', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project/owner', 'Agent pick', 3)]);
  await expect(page.locator('#action-log')).toContainText('"conflict"');
  await expect(page.locator('#action-log')).toContainText('"paths":["/project/owner"]');
  await expect(owner(page)).toContainText('Sam Rivera');
  await shot(page, 'conflict-rejected');
});

test('stale agent update on a parent path is rejected', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project', { owner: 'Agent pick', budget: 'R 2m' }, 3)]);
  await expect(page.locator('#action-log')).toContainText('"conflict"');
  await expect(owner(page)).toContainText('Sam Rivera');
});

test('stale agent update on other path applies', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project/budget', 'R 2.1m', 3)]);
  await expect(page.locator('sterling-stat')).toContainText('R 2.1m');
  await expect(page.locator('#action-log')).not.toContainText('"conflict"');
});

test('update without baseRevision applies (last writer wins)', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project/owner', 'Agent pick')]);
  await expect(owner(page)).toContainText('Agent pick');
});

test('baseRevision can be passed as a processMessages option', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await page.evaluate(
    (m) => (document.querySelector('#surface-host sterling-surface') as SurfaceEl & {
      processMessages(m: unknown[], o: { baseRevision: number }): void;
    }).processMessages(m, { baseRevision: 3 }),
    [agentData('/project/owner', 'Agent pick'), agentData('/project/budget', 'R 2.1m')],
  );
  await expect(page.locator('#action-log')).toContainText('"conflict"');
  await expect(owner(page)).toContainText('Sam Rivera');
  await expect(page.locator('sterling-stat')).toContainText('R 2.1m');
});

test('revision keeps counting when messages are replaced, so stale updates stay stale', async ({ page }) => {
  await openFixture(page, 'conflict');
  const fixture = await (await page.request.get('/fixtures/conflict.json')).json();
  const before = await revision(page);
  await page.evaluate((m) => {
    (document.querySelector('#surface-host sterling-surface') as unknown as { messages: unknown[] }).messages = m;
  }, fixture);
  expect(await revision(page)).toBeGreaterThan(before);
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project/owner', 'Agent pick', before)]);
  await expect(page.locator('#action-log')).toContainText('"conflict"');
  await expect(owner(page)).toContainText('Sam Rivera');
});

test('an agent write replaces the user edit in reported edits', async ({ page }) => {
  await openFixture(page, 'conflict');
  await userEditsOwner(page, 'Sam Rivera');
  await send(page, [agentData('/project/owner', 'Agent pick')]);
  await expect(owner(page)).toContainText('Agent pick');
  await surface(page).getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#action-log')).toContainText('"edits":{}');
});
