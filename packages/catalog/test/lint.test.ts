import { describe, it, expect } from 'vitest';
import { lintScreen } from '../src/lint.js';

type C = Record<string, unknown>;
const screen = (components: C[]) => [
  { version: '1.0', createSurface: { surfaceId: 's', catalogId: 'x' } },
  { version: '1.0', updateComponents: { surfaceId: 's', components } },
];
const rules = (components: C[]) => lintScreen(screen(components) as never).map((w) => w.rule);

const tasksList: C[] = [
  { id: 'tasks', component: 'List', children: { componentId: 'row', path: '/tasks' } },
  { id: 'row', component: 'Text', text: { '@path': 'name' } },
];

describe('lintScreen', () => {
  it('collection-only: a screen that is just a heading and a list', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['h', 'tasks'] },
        { id: 'h', component: 'Text', text: 'Tasks' },
        ...tasksList,
      ]),
    ).toContain('collection-only');
  });

  it('no-summary: first three content items have no Stat or Callout', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['d1', 'd2', 'd3', 'stat'] },
        { id: 'd1', component: 'Detail', items: [] },
        { id: 'd2', component: 'Detail', items: [] },
        { id: 'd3', component: 'Detail', items: [] },
        { id: 'stat', component: 'Stat', label: 'a', value: '1' },
      ]),
    ).toEqual(['no-summary']);
  });

  it('multiple-tables: more than one Table', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['s', 't1', 't2'] },
        { id: 's', component: 'Stat', label: 'a', value: '1' },
        { id: 't1', component: 'Table' },
        { id: 't2', component: 'Table' },
      ]),
    ).toContain('multiple-tables');
  });

  it('actions-only-via-navigation: every action hides in a non-first tab', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['s', 'tabs'] },
        { id: 's', component: 'Stat', label: 'a', value: '1' },
        { id: 'tabs', component: 'Tabs', tabs: [ { title: 'Overview', child: 'd' }, { title: 'Actions', child: 'b' } ] },
        { id: 'd', component: 'Detail', items: [] },
        { id: 'b', component: 'Button', child: 'bl', action: { event: { name: 'go' } } },
        { id: 'bl', component: 'Text', text: 'Go' },
      ]),
    ).toEqual(['actions-only-via-navigation']);
  });

  it('clean task screen returns no warnings', () => {
    expect(
      lintScreen(
        screen([
          { id: 'root', component: 'Section', title: 'Atlas', child: 'col' },
          { id: 'col', component: 'Column', children: ['s', 'c', 'split'] },
          { id: 's', component: 'Stat', label: 'a', value: '1' },
          { id: 'c', component: 'Callout', tone: 'warning', title: 'x', action: { event: { name: 'go' } } },
          { id: 'split', component: 'Split', primary: 'tasks', secondary: 'd' },
          { id: 'd', component: 'Detail', items: [] },
          ...tasksList,
        ]) as never,
      ),
    ).toEqual([]);
  });

  it('later updateComponents replace earlier nodes by id', () => {
    const msgs = [
      ...screen([
        { id: 'root', component: 'Column', children: ['h', 'tasks'] },
        { id: 'h', component: 'Text', text: 'Tasks' },
        ...tasksList,
      ]),
      { version: '1.0', updateComponents: { surfaceId: 's', components: [{ id: 'h', component: 'Stat', label: 'Open', value: '3' }] } },
    ];
    expect(lintScreen(msgs as never)).toEqual([]);
  });

  it('warnings carry an agent-facing message and suggestion', () => {
    const [w] = lintScreen(screen([{ id: 'root', component: 'Column', children: ['tasks'] }, ...tasksList]) as never);
    expect(w.message).toMatch(/only a list/i);
    expect(w.suggestion).toMatch(/Stat/);
  });
});

describe('lintScreen with Plan 2 components', () => {
  it('ActionBar in the first tab satisfies the actions rule', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['s', 'tabs'] },
        { id: 's', component: 'Stat', label: 'a', value: '1' },
        { id: 'tabs', component: 'Tabs', tabs: [{ title: 'Overview', child: 'bar' }, { title: 'More', child: 'b' }] },
        { id: 'bar', component: 'ActionBar', actions: [{ label: 'Go', action: { event: { name: 'go' } } }] },
        { id: 'b', component: 'Button', child: 'bl', action: { event: { name: 'x' } } },
        { id: 'bl', component: 'Text', text: 'X' },
      ]),
    ).toEqual([]);
  });

  it('a Chart and Timeline count as content, a Stat-led screen with one Table is clean', () => {
    expect(
      rules([
        { id: 'root', component: 'Column', children: ['s', 'chart', 'table', 'tl'] },
        { id: 's', component: 'Stat', label: 'a', value: '1' },
        { id: 'chart', component: 'Chart', type: 'bar', labels: [], series: [] },
        { id: 'table', component: 'Table', columns: [], rows: [] },
        { id: 'tl', component: 'Timeline', items: [] },
      ]),
    ).toEqual([]);
  });
});
