#!/usr/bin/env node
/**
 * Sterling MCP server.
 *   sterling-mcp               stdio (for Claude Desktop, Claude Code, IDE agents)
 *   sterling-mcp --http 3333   streamable HTTP at http://localhost:3333/mcp (stateless)
 * Logs go to stderr: stdout belongs to the stdio protocol.
 */
import { createServer, type IncomingMessage } from 'node:http';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createSterlingServer } from './server.js';

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : undefined;
}

function serveHttp(port: number): void {
  const http = createServer(async (req, res) => {
    if (!req.url?.startsWith('/mcp')) {
      res.writeHead(404).end();
      return;
    }
    try {
      // Stateless: a fresh server and transport per request.
      const server = createSterlingServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on('close', () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      const body = req.method === 'POST' ? await readJson(req) : undefined;
      await transport.handleRequest(req, res, body);
    } catch (err) {
      console.error('Sterling MCP request failed:', err);
      if (!res.headersSent) res.writeHead(500).end();
    }
  });
  http.listen(port, () => {
    const address = http.address();
    const actual = typeof address === 'object' && address ? address.port : port;
    console.error(`Sterling MCP listening on http://localhost:${actual}/mcp`);
  });
}

const args = process.argv.slice(2);
const httpFlag = args.indexOf('--http');
if (httpFlag === -1) {
  await createSterlingServer().connect(new StdioServerTransport());
} else {
  serveHttp(Number(args[httpFlag + 1] ?? 3333));
}
