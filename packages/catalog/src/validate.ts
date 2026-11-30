import { AgentToRendererMessageSchema } from '@a2ui/web_core/v1_0';
import { createSchemaCatalog } from './catalog.js';
import { lintScreen, collectSurfaces, childrenOf, type LintWarning, type Node } from './lint.js';

export type ScreenIssueCode =
  | 'invalid-message'
  | 'unknown-component'
  | 'invalid-props'
  | 'missing-root'
  | 'dangling-child'
  | 'missing-create-surface';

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
  const msgs = messages as Message[];

  msgs.forEach((m, i) => {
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
