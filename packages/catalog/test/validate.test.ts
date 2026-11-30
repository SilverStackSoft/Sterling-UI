import { describe, it, expect } from 'vitest';
import { validateScreen } from '../src/validate.js';
import { STERLING_CATALOG_ID, createSchemaCatalog } from '../src/catalog.js';

type C = Record<string, unknown>;
const create = { version: '1.0', createSurface: { surfaceId: 's', catalogId: STERLING_CATALOG_ID } };
const update = (components: C[]) => ({ version: '1.0', updateComponents: { surfaceId: 's', components } });
const codes = (r: { errors: { code: string }[] }) => r.errors.map((e) => e.code);

const clean = [
  create,
  update([
    { id: 'root', component: 'Column', children: ['s', 'c'] },
    { id: 's', component: 'Stat', label: 'Open', value: '3' },
    { id: 'c', component: 'Callout', tone: 'info', title: 'All good' },
  ]),
];

describe('createSchemaCatalog', () => {
  it('has A2UI basic and Sterling components under the Sterling id', () => {
    const cat = createSchemaCatalog();
    expect(cat.id).toBe(STERLING_CATALOG_ID);
    const names = [...(cat.components as Map<string, unknown>).keys()];
    expect(names).toEqual(expect.arrayContaining(['Text', 'Button', 'Stat', 'Table', 'Chart']));
    expect(names).not.toContain('SterlingError');
  });
});

describe('validateScreen', () => {
  it('a clean screen is valid with no warnings', () => {
    expect(validateScreen(clean)).toEqual({ valid: true, errors: [], warnings: [] });
  });

  it('invalid-message: message fails the A2UI envelope schema', () => {
    const r = validateScreen([create, { version: '1.0', updateComponents: { components: [] } }]);
    expect(codes(r)).toContain('invalid-message');
    expect(r.valid).toBe(false);
  });

  it('unknown-component names the type and suggests catalog components', () => {
    const r = validateScreen([create, update([{ id: 'root', component: 'DataGrid' }])]);
    expect(codes(r)).toEqual(['unknown-component']);
    expect(r.errors[0].message).toContain('DataGrid');
    expect(r.errors[0].fix).toMatch(/list_components/);
  });

  it('invalid-props reports the prop path', () => {
    const r = validateScreen([create, update([{ id: 'root', component: 'Stat', label: 'x' }])]);
    expect(codes(r)).toEqual(['invalid-props']);
    expect(r.errors[0].message).toContain('value');
    expect(r.errors[0].componentId).toBe('root');
  });

  it('@-envelope keys are not props', () => {
    const r = validateScreen([
      create,
      update([{ id: 'root', component: 'Text', text: 'Hi', '@accessibility': { label: 'Greeting' } }]),
    ]);
    expect(r.errors).toEqual([]);
  });

  it('missing-create-surface and missing-root for a full screen', () => {
    expect(codes(validateScreen([update([{ id: 'x', component: 'Text', text: 'a' }])]))).toEqual([
      'missing-create-surface',
      'missing-root',
    ]);
  });

  it('dangling-child: a child id that is never defined', () => {
    const r = validateScreen([create, update([{ id: 'root', component: 'Column', children: ['ghost'] }])]);
    expect(codes(r)).toEqual(['dangling-child']);
    expect(r.errors[0].message).toContain('ghost');
  });

  it('partial skips whole-screen checks (createSurface, root, dangling children)', () => {
    const r = validateScreen([update([{ id: 'x', component: 'Column', children: ['defined-earlier'] }])], {
      partial: true,
    });
    expect(r.errors).toEqual([]);
  });

  it('warnings come from design lint', () => {
    const r = validateScreen([
      create,
      update([
        { id: 'root', component: 'Column', children: ['t'] },
        { id: 't', component: 'Table', columns: [{ key: 'a', label: 'A' }], rows: [] },
      ]),
    ]);
    expect(r.valid).toBe(true);
    expect(r.warnings.map((w) => w.rule)).toContain('collection-only');
  });
});
