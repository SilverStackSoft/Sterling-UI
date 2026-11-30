import { describe, it, expect } from 'vitest';
import { componentGuide, DESIGN_GUIDANCE } from '../src/guidance.js';
import { SCREEN_EXAMPLES } from '../src/examples/index.js';
import { validateScreen } from '../src/validate.js';
import { createSchemaCatalog } from '../src/catalog.js';

describe('componentGuide', () => {
  it('covers every catalog component except SterlingError, each with a summary', () => {
    const names = [...(createSchemaCatalog().components as Map<string, unknown>).keys()];
    const guide = componentGuide();
    expect(guide.map((g) => g.name).sort()).toEqual(names.sort());
    for (const g of guide) expect(g.summary.length, g.name).toBeGreaterThan(10);
    expect(guide.find((g) => g.name === 'Stat')?.source).toBe('sterling');
    expect(guide.find((g) => g.name === 'Text')?.source).toBe('a2ui-basic');
  });
});

describe('DESIGN_GUIDANCE', () => {
  it('states the core rules', () => {
    expect(DESIGN_GUIDANCE).toMatch(/one task/i);
    expect(DESIGN_GUIDANCE).toMatch(/Table/);
    expect(DESIGN_GUIDANCE).toMatch(/baseRevision/);
  });
});

describe('SCREEN_EXAMPLES', () => {
  it('has the four intents', () => {
    expect(Object.keys(SCREEN_EXAMPLES).sort()).toEqual(['compare', 'edit-in-place', 'overview', 'review-approve']);
  });
  for (const [name, ex] of Object.entries(SCREEN_EXAMPLES)) {
    it(`${name} is valid with zero design warnings`, () => {
      expect(ex.description.length).toBeGreaterThan(10);
      expect(validateScreen(ex.messages)).toEqual({ valid: true, errors: [], warnings: [] });
    });
  }
});
