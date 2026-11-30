import { test, expect } from '@playwright/test';
import { shot } from './helpers';

const EXAMPLES = ['overview', 'review-approve', 'compare', 'edit-in-place'];

for (const name of EXAMPLES) {
  test(`example ${name} renders without error boxes and with zero lint warnings`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(`/?example=${name}`);
    await page.locator(`#surface-host[data-fixture="${name}"]`).waitFor();
    await expect(page.locator('sterling-surface sterling-section h2[part="title"]').first()).toBeVisible();
    await expect(page.locator('sterling-surface [part="sterling-error"]')).toHaveCount(0);
    await expect(page.locator('#lint')).toHaveAttribute('data-count', '0');
    await shot(page, `example-${name}`);
  });
}

test('show() hook renders messages and re-lints', async ({ page }) => {
  await page.goto('/?example=overview');
  await page.locator('#surface-host[data-fixture="overview"]').waitFor();
  await page.evaluate(() =>
    (window as unknown as { sterlingPlayground: { show(m: unknown[]): void } }).sterlingPlayground.show([
      { version: '1.0', createSurface: { surfaceId: 'x', catalogId: 'https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json' } },
      { version: '1.0', updateComponents: { surfaceId: 'x', components: [
        { id: 'root', component: 'Table', columns: [{ key: 'a', label: 'A' }], rows: [{ a: 'only rows' }] },
      ] } },
    ]),
  );
  await expect(page.locator('sterling-surface').getByText('only rows')).toBeVisible();
  await expect(page.locator('#lint li[data-rule="collection-only"]')).toBeVisible();
});
