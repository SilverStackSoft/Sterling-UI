import type { Page } from '@playwright/test';

export async function openFixture(page: Page, name: string): Promise<void> {
  await page.goto(`/?fixture=${encodeURIComponent(name)}`);
  await page.locator(`#surface-host[data-fixture="${name}"]`).waitFor();
}

export async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: true });
}
