import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  DESIGN_GUIDANCE,
  SCREEN_EXAMPLES,
  STERLING_CATALOG_ID,
  componentGuide,
  createSchemaCatalog,
  validateScreen,
  type ScreenReport,
} from '@sterling-ui/catalog';

type Message = Record<string, any>;
type ToolResult = {
  content: { type: 'text'; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

const messagesInput = z
  .union([z.array(z.record(z.any())), z.string()])
  .describe('A2UI v1.0 messages: an array of message objects (a JSON string of the array is also accepted).');

const ok = (text: string, structuredContent: Record<string, unknown>): ToolResult => ({
  content: [{ type: 'text', text }],
  structuredContent,
});
const fail = (text: string, structuredContent?: Record<string, unknown>): ToolResult => ({
  content: [{ type: 'text', text }],
  ...(structuredContent ? { structuredContent } : {}),
  isError: true,
});

/** Accept an array or a JSON string of one; returns an error string when unusable. */
function parseMessages(input: unknown): Message[] | string {
  let value = input;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch (e) {
      return `messages is not valid JSON: ${(e as Error).message}`;
    }
  }
  return Array.isArray(value) ? (value as Message[]) : 'messages must be an array of A2UI messages.';
}

function reportText(report: ScreenReport): string {
  const lines = [
    report.valid ? 'Valid screen.' : `Invalid screen: ${report.errors.length} error(s).`,
    ...report.errors.map((e) => `Error [${e.code}] ${e.message} Fix: ${e.fix}`),
    ...report.warnings.map((w) => `Warning [${w.rule}] ${w.message} Suggestion: ${w.suggestion}`),
  ];
  return lines.join('\n');
}

const surfaceIdOf = (m: Message): string | undefined =>
  (m.createSurface ?? m.updateComponents ?? m.updateDataModel ?? m.deleteSurface)?.surfaceId;

/** The Sterling MCP server: stateless; teaches an agent to build good Sterling screens. */
export function createSterlingServer(): McpServer {
  const server = new McpServer(
    { name: 'sterling-ui', version: '0.0.0' },
    { instructions: 'Build one task-focused screen with Sterling components. Read get_design_guidance first, then validate_screen and render_screen.' },
  );
  const catalog = createSchemaCatalog();

  server.registerTool(
    'list_components',
    {
      title: 'List components',
      description: 'Lists every component you can use in a Sterling screen, with when to use it.',
    },
    async () => {
      const components = componentGuide();
      const text = components.map((c) => `- ${c.name} (${c.source}): ${c.summary}`).join('\n');
      return ok(text, { catalogId: STERLING_CATALOG_ID, components });
    },
  );

  server.registerTool(
    'get_component_schema',
    {
      title: 'Get component schema',
      description: 'Returns the JSON Schema for one component\'s props. Use it before writing that component.',
      inputSchema: { name: z.string().describe('Component name, e.g. "Table".') },
    },
    async ({ name }) => {
      const doc = catalog.toJson() as { components?: Record<string, unknown> };
      const schema = doc.components?.[name];
      if (!schema) return fail(`Unknown component "${name}". Call list_components for the available names.`);
      return ok(JSON.stringify(schema, null, 2), { name, schema });
    },
  );

  server.registerTool(
    'get_design_guidance',
    {
      title: 'Get design guidance',
      description: 'The Sterling design rules: one task-focused screen, summaries first, tables only to compare rows. Read before building a screen.',
    },
    async () => ok(DESIGN_GUIDANCE, { guidance: DESIGN_GUIDANCE }),
  );

  server.registerTool(
    'validate_screen',
    {
      title: 'Validate screen',
      description: 'Checks A2UI messages against the Sterling catalog and design rules. Returns errors (with fixes) and design warnings.',
      inputSchema: { messages: messagesInput, partial: z.boolean().optional().describe('True for updates to an existing screen.') },
    },
    async ({ messages, partial }) => {
      const parsed = parseMessages(messages);
      if (typeof parsed === 'string') return fail(parsed);
      const report = validateScreen(parsed, { partial });
      return ok(reportText(report), { ...report });
    },
  );

  server.registerTool(
    'render_screen',
    {
      title: 'Render screen',
      description: 'Validates a complete new screen and returns its A2UI messages for the host to render. Fails with fixes if the screen has errors.',
      inputSchema: { messages: messagesInput },
    },
    async ({ messages }) => {
      const parsed = parseMessages(messages);
      if (typeof parsed === 'string') return fail(parsed);
      const report = validateScreen(parsed);
      if (!report.valid) return fail(reportText(report), { errors: report.errors, warnings: report.warnings });
      return ok(`${reportText(report)}\nReturned ${parsed.length} message(s) for rendering.`, {
        catalogId: STERLING_CATALOG_ID,
        messages: parsed,
        warnings: report.warnings,
      });
    },
  );

  server.registerTool(
    'update_screen',
    {
      title: 'Update screen',
      description:
        'Validates updates to an existing screen. Pass the revision from the user\'s last action as baseRevision so a stale update cannot overwrite the user\'s edits.',
      inputSchema: {
        surfaceId: z.string().describe('The screen to update.'),
        messages: messagesInput,
        baseRevision: z.number().int().optional().describe('metadata.extensions.sterling.revision from the latest user action.'),
      },
    },
    async ({ surfaceId, messages, baseRevision }) => {
      const parsed = parseMessages(messages);
      if (typeof parsed === 'string') return fail(parsed);
      const others = [...new Set(parsed.map(surfaceIdOf).filter((id) => id !== surfaceId))];
      if (others.length) {
        return fail(`Every message must target surface "${surfaceId}", but some target: ${others.join(', ')}.`);
      }
      const report = validateScreen(parsed, { partial: true });
      if (!report.valid) return fail(reportText(report), { errors: report.errors, warnings: report.warnings });
      return ok(`${reportText(report)}\nReturned ${parsed.length} update message(s).`, {
        surfaceId,
        baseRevision,
        messages: parsed,
        warnings: report.warnings,
      });
    },
  );

  server.registerTool(
    'get_screen_examples',
    {
      title: 'Get screen examples',
      description: 'Example Sterling screens (overview, review-and-approve, compare, edit-in-place) to copy patterns from.',
      inputSchema: { intent: z.string().optional().describe('Filter by example name or intent, e.g. "compare".') },
    },
    async ({ intent }) => {
      const examples = Object.entries(SCREEN_EXAMPLES)
        .filter(([name, ex]) => !intent || name.includes(intent) || ex.intent.includes(intent))
        .map(([name, ex]) => ({ name, ...ex }));
      const text = examples.map((e) => `${e.name}: ${e.description}\n${JSON.stringify(e.messages)}`).join('\n\n');
      return ok(text || `No example matches "${intent}".`, { examples });
    },
  );

  server.registerPrompt(
    'design_screen',
    {
      title: 'Design a Sterling screen',
      description: 'Starts building one task-focused screen for a user task.',
      argsSchema: { task: z.string().describe('What the user needs to get done.') },
    },
    ({ task }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Build one Sterling screen for this task: ${task}\n\n${DESIGN_GUIDANCE}\nUse list_components and get_screen_examples, then validate_screen and render_screen.`,
          },
        },
      ],
    }),
  );

  server.registerResource(
    'guidance',
    'sterling://guidance',
    { title: 'Sterling design guidance', mimeType: 'text/markdown' },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: DESIGN_GUIDANCE }] }),
  );

  return server;
}
