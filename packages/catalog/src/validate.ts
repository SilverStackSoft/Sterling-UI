import { AgentToRendererMessageSchema } from '@a2ui/web_core/v1_0';
import { createSchemaCatalog, STERLING_CATALOG_ID } from './catalog.js';
import { lintScreen, collectSurfaces, childrenOf, type LintWarning, type Node } from './lint.js';

export type ScreenIssueCode =
  | 'invalid-message'
  | 'unknown-component'
  | 'invalid-props'
  | 'missing-root'
  | 'dangling-child'
  | 'missing-create-surface'
  | 'wrong-catalog'
  | 'out-of-order'
  | 'duplicate-surface'
  | 'unexpected-create-surface';

export interface ScreenIssue {
  code: ScreenIssueCode;
  componentId?: string;
  message: string;
  /** What the agent should change. */
  fix: string;
}

export interface ScreenReport {
  valid: boolean;
  errors: ScreenIssue[];
  warnings: LintWarning[];
}

type Message = Record<string, any>;
type ZodIssue = { path: (string | number)[]; message: string };

let catalog: ReturnType<typeof createSchemaCatalog> | undefined;
const schemaCatalog = () => (catalog ??= createSchemaCatalog());

const issuesText = (issues: ZodIssue[]) =>
  issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');

function componentIssues(c: Node): ScreenIssue[] {
  const entry = (schemaCatalog().components as Map<string, { schema?: { safeParse(v: unknown): any } }>).get(
    c.component,
  );
  if (!entry) {
    return [
      {
        code: 'unknown-component',
        componentId: c.id,
        message: `Component "${c.id}" uses unknown type "${c.component}".`,
        fix: 'Use a type from list_components (e.g. Table for rows, Stat for headline numbers).',
      },
    ];
  }
  const props = Object.fromEntries(
    Object.entries(c).filter(([k]) => k !== 'id' && k !== 'component' && !k.startsWith('@')),
  );
  const result = entry.schema?.safeParse(props);
  if (result && !result.success) {
    return [
      {
        code: 'invalid-props',
        componentId: c.id,
        message: `Invalid props on ${c.component} "${c.id}": ${issuesText(result.error.issues)}.`,
        fix: `Check get_component_schema("${c.component}") and correct those props.`,
      },
    ];
  }
  return [];
}

/**
 * Validate A2UI messages against the Sterling catalog and design rules.
 * `partial` is for updates to an existing screen: skips whole-screen checks.
 */
export function validateScreen(messages: unknown[], opts: { partial?: boolean } = {}): ScreenReport {
  const errors: ScreenIssue[] = [];
  const isObject = (m: unknown): m is Message => !!m && typeof m === 'object' && !Array.isArray(m);
  const msgs = messages.filter(isObject);
  const created = new Set<string>();
  const createdAnywhere = new Set(msgs.filter((m) => m.createSurface).map((m) => m.createSurface.surfaceId));

  messages.forEach((m, i) => {
    if (!isObject(m)) {
      errors.push({
        code: 'invalid-message',
        message: `Message ${i} is ${JSON.stringify(m)}, not a message object.`,
        fix: 'Each array entry must be an A2UI message object like {"version":"1.0","updateComponents":{...}}.',
      });
      return;
    }
    const surfaceId = (m.createSurface ?? m.updateComponents ?? m.updateDataModel)?.surfaceId;
    if (m.createSurface) {
      if (opts.partial) {
        errors.push({
          code: 'unexpected-create-surface',
          message: `Message ${i} creates surface "${surfaceId}" again, but this is an update to an existing screen.`,
          fix: 'Send only updateComponents / updateDataModel to change an existing screen; use render_screen for a new one.',
        });
      } else if (created.has(surfaceId)) {
        errors.push({
          code: 'duplicate-surface',
          message: `Surface "${surfaceId}" is created more than once.`,
          fix: 'Send one createSurface per surface, before its updates.',
        });
      }
      created.add(surfaceId);
      if (m.createSurface.catalogId !== STERLING_CATALOG_ID) {
        errors.push({
          code: 'wrong-catalog',
          message: `createSurface for "${surfaceId}" uses catalogId ${JSON.stringify(m.createSurface.catalogId)}, so no Sterling component can render.`,
          fix: `Set "catalogId": "${STERLING_CATALOG_ID}".`,
        });
      }
    } else if (!opts.partial && createdAnywhere.has(surfaceId) && !created.has(surfaceId)) {
      errors.push({
        code: 'out-of-order',
        message: `Message ${i} updates surface "${surfaceId}" before it is created.`,
        fix: 'Put the createSurface message first.',
      });
    }
    const parsed = AgentToRendererMessageSchema.safeParse(m);
    if (!parsed.success) {
      errors.push({
        code: 'invalid-message',
        message: `Message ${i} is not a valid A2UI v1.0 message: ${issuesText(parsed.error.issues as ZodIssue[])}.`,
        fix: 'Each message needs "version": "1.0" and exactly one of createSurface, updateComponents, updateDataModel or deleteSurface with a surfaceId.',
      });
    }
    const body = m?.createSurface ?? m?.updateComponents;
    for (const c of (body?.components ?? []) as Node[]) errors.push(...componentIssues(c));
  });

  if (!opts.partial) {
    if (!msgs.some((m) => m?.createSurface)) {
      errors.push({
        code: 'missing-create-surface',
        message: 'No createSurface message: a new screen must start with one.',
        fix: 'Start with {"version":"1.0","createSurface":{"surfaceId":"main","catalogId":<Sterling catalog id>}}.',
      });
    }
    for (const [surfaceId, nodes] of collectSurfaces(msgs)) {
      if (!nodes.has('root')) {
        errors.push({
          code: 'missing-root',
          message: `Surface "${surfaceId}" has no component with id "root".`,
          fix: 'Give the top-level component the id "root".',
        });
      }
      for (const node of nodes.values()) {
        for (const { id } of childrenOf(node)) {
          if (!nodes.has(id)) {
            errors.push({
              code: 'dangling-child',
              componentId: node.id,
              message: `"${node.id}" references child "${id}", which is never defined.`,
              fix: `Add a component with id "${id}" or remove the reference.`,
            });
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings: lintScreen(msgs) };
}
