import { test, expect, type Page } from '@playwright/test';
import { openFixture } from './helpers';

type SurfaceEl = HTMLElement & { processMessages(m: unknown[]): void; messages: unknown[] };
const CAT = 'https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json';

const send = (page: Page, msgs: unknown[]) =>
  page.evaluate((m) => (document.querySelector('#surface-host sterling-surface') as SurfaceEl).processMessages(m), msgs);

const screen = (surfaceId: string, text: string) => [
  { version: '1.0', createSurface: { surfaceId, catalogId: CAT } },
  { version: '1.0', updateComponents: { surfaceId, components: [{ id: 'root', component: 'Text', text }] } },
];

test('update without component type keeps the existing node and reports to the agent', async ({ page }) => {
  // A2UI 1.0 requires "component" on every updateComponents entry; the processor reports
  // VALIDATION_FAILED to the agent. Sterling must not replace the existing node with an error box.
  await openFixture(page, 'basic');
  await send(page, [{ version: '1.0', updateComponents: { surfaceId: 'main', components: [{ id: 'hello', text: 'After' }] } }]);
  await expect(page.locator('#action-log')).toContainText('VALIDATION_FAILED');
  await expect(page.locator('sterling-surface').getByText('Hello Sterling')).toBeVisible();
  await expect(page.locator('sterling-surface [part="sterling-error"]')).toHaveCount(0);
});

test('A2UI envelope keys (@accessibility) are accepted', async ({ page }) => {
  await openFixture(page, 'basic');
  await send(page, [
    { version: '1.0', updateComponents: { surfaceId: 'main', components: [
      { id: 'hello', component: 'Text', text: 'Hi there', '@accessibility': { label: 'Greeting' } },
    ] } },
  ]);
  await expect(page.locator('sterling-surface').getByText('Hi there')).toBeVisible();
  await expect(page.locator('sterling-surface [part="sterling-error"]')).toHaveCount(0);
});

test('unknown type emits sterling-error event', async ({ page }) => {
  await openFixture(page, 'basic');
  const detail = await page.evaluate(
    (msgs) =>
      new Promise((resolve) => {
        const el = document.querySelector('#surface-host sterling-surface') as SurfaceEl;
        el.addEventListener('sterling-error', (e) => resolve((e as CustomEvent).detail), { once: true });
        el.processMessages(msgs);
      }),
    [{ version: '1.0', updateComponents: { surfaceId: 'main', components: [{ id: 'hello', component: 'Nope' }] } }],
  );
  expect(detail).toMatchObject({ surfaceId: 'main', componentId: 'hello' });
});

test('messages setter switches to a new surface id', async ({ page }) => {
  await openFixture(page, 'hello');
  await page.evaluate(([a, b]) => {
    const el = document.createElement('sterling-surface') as SurfaceEl;
    el.id = 'swap';
    document.body.appendChild(el);
    el.messages = a;
    el.messages = b;
  }, [screen('a', 'Screen A'), screen('b', 'Screen B')]);
  await expect(page.locator('#swap').getByText('Screen B')).toBeVisible();
  await expect(page.locator('#swap').getByText('Screen A')).toHaveCount(0);
});

test('messages set twice before connect shows only the last screen', async ({ page }) => {
  await openFixture(page, 'hello');
  await page.evaluate(([a, b]) => {
    const el = document.createElement('sterling-surface') as SurfaceEl;
    el.id = 'twice';
    el.messages = a;
    el.messages = b;
    document.body.appendChild(el);
  }, [screen('a', 'Screen A'), screen('a', 'Screen A2')]);
  await expect(page.locator('#twice').getByText('Screen A2')).toBeVisible();
  await expect(page.locator('#twice').getByText('Screen A', { exact: true })).toHaveCount(0);
});

test('deleteSurface clears the screen', async ({ page }) => {
  await openFixture(page, 'basic');
  await expect(page.locator('sterling-surface').getByText('Hello Sterling')).toBeVisible();
  await send(page, [{ version: '1.0', deleteSurface: { surfaceId: 'main' } }]);
  await expect(page.locator('sterling-surface').getByText('Hello Sterling')).toHaveCount(0);
});

test('error box uses dark token in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openFixture(page, 'unknown-type');
  const box = page.locator('sterling-surface [part="sterling-error"]');
  await expect(box).toBeVisible();
  expect(await box.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(248, 81, 73)');
});

test('dark primary button text meets AA contrast', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openFixture(page, 'theme');
  const ratio = await page
    .locator('sterling-surface')
    .getByRole('button', { name: 'Primary action' })
    .evaluate((el) => {
      const rgb = (c: string) => c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);
      const lum = (c: string) => {
        const [r, g, b] = rgb(c).map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const cs = getComputedStyle(el);
      const text = getComputedStyle(el.querySelector('*') ?? el).color;
      const [a, b] = [lum(text), lum(cs.backgroundColor)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test('after deleteSurface a new surface id renders', async ({ page }) => {
  await openFixture(page, 'basic');
  await send(page, [{ version: '1.0', deleteSurface: { surfaceId: 'main' } }, ...screen('next', 'Next screen')]);
  await expect(page.locator('sterling-surface').getByText('Next screen')).toBeVisible();
});
