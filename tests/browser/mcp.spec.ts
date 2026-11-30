import { test, expect } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { shot } from './helpers';

const TSX = path.resolve('node_modules/tsx/dist/cli.mjs');
const CLI = path.resolve('packages/mcp/src/cli.ts');

type Result = { isError?: boolean; structuredContent?: any; content: { text?: string }[] };

async function stdioClient(): Promise<Client> {
  const client = new Client({ name: 'browser-test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [TSX, CLI], stderr: 'pipe' }));
  return client;
}

test('stdio server: render_screen output renders in the browser', async ({ page }) => {
  const client = await stdioClient();
  try {
    const ex = (await client.callTool({ name: 'get_screen_examples', arguments: { intent: 'review' } })) as Result;
    const messages = ex.structuredContent.examples[0].messages;
    const rendered = (await client.callTool({ name: 'render_screen', arguments: { messages } })) as Result;
    expect(rendered.isError).toBeFalsy();

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?fixture=hello');
    await page.locator('#surface-host[data-fixture="hello"]').waitFor();
    await page.evaluate(
      (m) => (window as unknown as { sterlingPlayground: { show(m: unknown[]): void } }).sterlingPlayground.show(m),
      rendered.structuredContent.messages,
    );
    await expect(page.locator('sterling-section').first()).toContainText('Expense claims to approve');
    await expect(page.locator('sterling-table tbody tr')).toHaveCount(4);
    await expect(page.locator('sterling-surface [part="sterling-error"]')).toHaveCount(0);
    await expect(page.locator('#lint')).toHaveAttribute('data-count', '0');
    await page.locator('sterling-action-bar').getByRole('button', { name: 'Approve' }).click();
    await expect(page.locator('#action-log')).toContainText('"name":"approve_claim"');
    await shot(page, 'mcp-rendered');
  } finally {
    await client.close();
  }
});

test('stdio server: validate_screen reports a broken screen with a fix', async () => {
  const client = await stdioClient();
  try {
    const r = (await client.callTool({
      name: 'validate_screen',
      arguments: {
        messages: [
          { version: '1.0', createSurface: { surfaceId: 'main', catalogId: 'x' } },
          { version: '1.0', updateComponents: { surfaceId: 'main', components: [{ id: 'root', component: 'DataGrid' }] } },
        ],
      },
    })) as Result;
    expect(r.structuredContent.valid).toBe(false);
    expect(r.content[0].text).toMatch(/DataGrid[\s\S]*Fix:/);
  } finally {
    await client.close();
  }
});

test('http server lists tools', async () => {
  const child: ChildProcess = spawn(process.execPath, [TSX, CLI, '--http', '0'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const url = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('server did not start')), 20_000);
      child.stderr!.on('data', (d: Buffer) => {
        const m = /listening on (http:\/\/\S+)/.exec(d.toString());
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
    });
    const client = new Client({ name: 'http-test', version: '0.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL(url)));
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain('render_screen');
    const get = await fetch(url, { headers: { accept: 'text/event-stream' } });
    expect(get.status).toBe(405);
    const guidance = (await client.callTool({ name: 'get_design_guidance', arguments: {} })) as Result;
    expect(guidance.content[0].text).toMatch(/one task, one screen/i);
    await client.close();
  } finally {
    child.kill();
  }
});
