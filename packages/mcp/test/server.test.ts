import { describe, it, expect, beforeAll } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { SCREEN_EXAMPLES, STERLING_CATALOG_ID } from '@sterling-ui/catalog';
import { createSterlingServer } from '../src/server.js';

let client: Client;

beforeAll(async () => {
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await createSterlingServer().connect(serverT);
  client = new Client({ name: 'test', version: '0.0.0' });
  await client.connect(clientT);
});

type Result = { isError?: boolean; structuredContent?: any; content: { type: string; text?: string }[] };
const call = async (name: string, args: Record<string, unknown> = {}) =>
  (await client.callTool({ name, arguments: args })) as Result;
const text = (r: Result) => r.content.map((c) => c.text ?? '').join('\n');

const create = { version: '1.0', createSurface: { surfaceId: 'main', catalogId: STERLING_CATALOG_ID } };
const good = [
  create,
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'main',
      components: [
        { id: 'root', component: 'Column', children: ['s'] },
        { id: 's', component: 'Stat', label: 'Open', value: '3' },
      ],
    },
  },
];

describe('Sterling MCP server', () => {
  it('lists exactly the seven tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'get_component_schema',
      'get_design_guidance',
      'get_screen_examples',
      'list_components',
      'render_screen',
      'update_screen',
      'validate_screen',
    ]);
    for (const t of tools) expect(t.description?.length, t.name).toBeGreaterThan(20);
  });

  it('list_components returns the guide without SterlingError', async () => {
    const r = await call('list_components');
    const names = r.structuredContent.components.map((c: { name: string }) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Stat', 'Table', 'Text']));
    expect(names).not.toContain('SterlingError');
    expect(text(r)).toContain('Stat');
  });

  it('get_component_schema returns a JSON schema; unknown names are errors', async () => {
    const r = await call('get_component_schema', { name: 'Stat' });
    expect(JSON.stringify(r.structuredContent.schema)).toContain('label');
    const bad = await call('get_component_schema', { name: 'DataGrid' });
    expect(bad.isError).toBe(true);
    expect(text(bad)).toMatch(/list_components/);
  });

  it('get_design_guidance returns the rules', async () => {
    expect(text(await call('get_design_guidance'))).toMatch(/one task, one screen/i);
  });

  it('validate_screen reports errors with fixes and warnings', async () => {
    const r = await call('validate_screen', {
      messages: [create, { version: '1.0', updateComponents: { surfaceId: 'main', components: [{ id: 'root', component: 'DataGrid' }] } }],
    });
    expect(r.structuredContent.valid).toBe(false);
    expect(r.structuredContent.errors[0].code).toBe('unknown-component');
    expect(text(r)).toMatch(/Fix:/);
  });

  it('messages may be passed as a JSON string', async () => {
    const r = await call('validate_screen', { messages: JSON.stringify(good) });
    expect(r.structuredContent.valid).toBe(true);
  });

  it('render_screen returns the messages when valid', async () => {
    const r = await call('render_screen', { messages: good });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent).toMatchObject({ catalogId: STERLING_CATALOG_ID, messages: good });
  });

  it('render_screen with an error is isError and returns no messages', async () => {
    const r = await call('render_screen', { messages: [good[1]] });
    expect(r.isError).toBe(true);
    expect(r.structuredContent?.messages).toBeUndefined();
    expect(text(r)).toMatch(/createSurface/);
  });

  it('update_screen validates as partial and returns baseRevision', async () => {
    const msgs = [{ version: '1.0', updateDataModel: { surfaceId: 'main', path: '/x', value: 1 } }];
    const r = await call('update_screen', { surfaceId: 'main', messages: msgs, baseRevision: 7 });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent).toMatchObject({ surfaceId: 'main', baseRevision: 7, messages: msgs });
  });

  it('update_screen rejects messages for another surface', async () => {
    const r = await call('update_screen', {
      surfaceId: 'main',
      messages: [{ version: '1.0', updateDataModel: { surfaceId: 'other', path: '/x', value: 1 } }],
    });
    expect(r.isError).toBe(true);
    expect(text(r)).toContain('other');
  });

  it('get_screen_examples returns all, or filters by intent', async () => {
    const all = await call('get_screen_examples');
    expect(all.structuredContent.examples).toHaveLength(Object.keys(SCREEN_EXAMPLES).length);
    const one = await call('get_screen_examples', { intent: 'compare' });
    expect(one.structuredContent.examples.map((e: { name: string }) => e.name)).toEqual(['compare']);
  });

  it('exposes the design_screen prompt and the guidance resource', async () => {
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name)).toContain('design_screen');
    const prompt = await client.getPrompt({ name: 'design_screen', arguments: { task: 'approve expenses' } });
    expect(JSON.stringify(prompt.messages)).toContain('approve expenses');
    const res = await client.readResource({ uri: 'sterling://guidance' });
    expect(JSON.stringify(res.contents)).toMatch(/one task, one screen/i);
  });
});

describe('review fixes', () => {
  it('malformed array entries get an agent-readable error, not a TypeError', async () => {
    const r = await call('validate_screen', { messages: '[null]' });
    expect(r.structuredContent.errors[0].code).toBe('invalid-message');
    expect(text(r)).not.toMatch(/Cannot read properties/);
  });
});
