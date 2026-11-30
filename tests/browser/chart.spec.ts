import { test, expect } from '@playwright/test';
import { openFixture, shot } from './helpers';

const chart = (page: import('@playwright/test').Page, id: string) =>
  page.locator('sterling-chart').filter({ has: page.locator(`[aria-label="${id}"]`) });

test('bar chart renders one bar per label per series', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, 'chart');
  await expect(chart(page, 'Spend vs plan').locator('[part="bar"]')).toHaveCount(6);
  await shot(page, 'chart-light');
});

test('line chart renders one path per series', async ({ page }) => {
  await openFixture(page, 'chart');
  await expect(chart(page, 'Tasks closed').locator('[part="line"]')).toHaveCount(2);
});

test('donut renders one slice per label and a legend', async ({ page }) => {
  await openFixture(page, 'chart');
  const donut = chart(page, 'Task status');
  await expect(donut.locator('[part="slice"]')).toHaveCount(3);
  await expect(donut.locator('[part="legend"]')).toContainText('Blocked');
});

test('negative and zero values produce no NaN', async ({ page }) => {
  await openFixture(page, 'chart');
  const edge = chart(page, 'Variance');
  await expect(edge.locator('[part="area"]')).toHaveCount(2);
  const svg = await edge.locator('svg').evaluate((el) => el.outerHTML);
  expect(svg).not.toContain('NaN');
});

test('series use palette tokens in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openFixture(page, 'chart');
  const fill = await chart(page, 'Spend vs plan').locator('[part="bar"]').first().evaluate((el) => getComputedStyle(el).fill);
  expect(fill).toBe('rgb(68, 147, 248)');
  await shot(page, 'chart-dark');
});

test('chart has an accessible data table', async ({ page }) => {
  await openFixture(page, 'chart');
  await expect(chart(page, 'Spend vs plan').locator('table[part="data"] td')).toHaveCount(6);
});
