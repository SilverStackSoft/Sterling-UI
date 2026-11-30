/**
 * Sterling design lint: non-blocking warnings, phrased for the agent, that push
 * screens away from grid-only layouts toward one task-focused screen.
 */
export type LintRule =
  | 'collection-only'
  | 'no-summary'
  | 'multiple-tables'
  | 'actions-only-via-navigation';

export interface LintWarning {
  rule: LintRule;
  componentId?: string;
  message: string;
  suggestion: string;
}

export type Node = { id: string; component: string; [prop: string]: unknown };
type Message = Record<string, any>;

const LAYOUT = new Set(['Row', 'Column', 'Card', 'Section', 'Split', 'Tabs', 'Modal']);
const DECORATION = new Set(['Text', 'Divider', 'Icon', 'Image']);
const COLLECTIONS = new Set(['List', 'Table']);
const SUMMARY = new Set(['Stat', 'Callout']);

/** Final component set per surface after applying every message in order. */
export function collectSurfaces(messages: Message[]): Map<string, Map<string, Node>> {
  const surfaces = new Map<string, Map<string, Node>>();
  for (const m of messages) {
    const body = m.createSurface ?? m.updateComponents;
    if (!body) continue;
    const nodes = surfaces.get(body.surfaceId) ?? new Map<string, Node>();
    surfaces.set(body.surfaceId, nodes);
    for (const c of (body.components ?? []) as Node[]) nodes.set(c.id, c);
    if (m.deleteSurface) surfaces.delete(m.deleteSurface.surfaceId);
  }
  return surfaces;
}

/** Child ids in render order, with the tab index for children of Tabs. */
export function childrenOf(node: Node): { id: string; tab?: number }[] {
  const out: { id: string; tab?: number }[] = [];
  const add = (v: unknown, tab?: number) => {
    if (typeof v === 'string') out.push({ id: v, tab });
    else if (Array.isArray(v)) v.forEach((x) => add(x, tab));
    else if (v && typeof v === 'object' && typeof (v as Node).componentId === 'string')
      out.push({ id: (v as { componentId: string }).componentId, tab });
  };
  add(node.child);
  add(node.children);
  add(node.primary);
  add(node.secondary);
  if (Array.isArray(node.tabs)) node.tabs.forEach((t, i) => add((t as Node)?.child, i));
  return out;
}

interface Walked {
  node: Node;
  /** True when inside a non-first tab of some Tabs ancestor. */
  hiddenInTab: boolean;
}

/** Depth-first from root; does not descend into collections (their rows are templates). */
function walk(nodes: Map<string, Node>): Walked[] {
  const out: Walked[] = [];
  const seen = new Set<string>();
  const visit = (id: string, hiddenInTab: boolean) => {
    const node = nodes.get(id);
    if (!node || seen.has(id)) return;
    seen.add(id);
    out.push({ node, hiddenInTab });
    if (COLLECTIONS.has(node.component)) return;
    for (const c of childrenOf(node)) visit(c.id, hiddenInTab || (c.tab !== undefined && c.tab > 0));
  };
  visit('root', false);
  return out;
}

const INLINE_ACTIONS = new Set(['Button', 'ActionBar', 'InlineEdit']);
const hasAction = (n: Node) => INLINE_ACTIONS.has(n.component) || (n.component === 'Callout' && !!n.action);

export function lintScreen(messages: Message[]): LintWarning[] {
  const warnings: LintWarning[] = [];
  for (const nodes of collectSurfaces(messages).values()) {
    const walked = walk(nodes);
    const items = walked
      .map((w) => w.node)
      .filter((n) => !LAYOUT.has(n.component) && !DECORATION.has(n.component));
    const collections = items.filter((n) => COLLECTIONS.has(n.component));

    if (collections.length > 0 && collections.length === items.length) {
      warnings.push({
        rule: 'collection-only',
        componentId: collections[0].id,
        message: `This screen is only a list of rows. That is the grid-first pattern Sterling exists to avoid.`,
        suggestion: `Lead with 2-4 Stat summaries or a Callout for what needs attention, and show the selected item in a Detail beside the list using Split.`,
      });
    }

    const firstThree = items.slice(0, 3);
    if (firstThree.length > 0 && !firstThree.some((n) => SUMMARY.has(n.component))) {
      warnings.push({
        rule: 'no-summary',
        componentId: firstThree[0].id,
        message:
          firstThree.length === 1
            ? `The top of this screen has no summary: its first item is not a Stat or Callout.`
            : `The top of this screen has no summary: none of the first ${firstThree.length} items is a Stat or Callout.`,
        suggestion: `Put the numbers or problems the user must decide on first, as Stat or Callout components.`,
      });
    }

    const tables = items.filter((n) => n.component === 'Table');
    if (tables.length > 1) {
      warnings.push({
        rule: 'multiple-tables',
        componentId: tables[1].id,
        message: `This screen has ${tables.length} tables. Several tables on one screen usually means several screens' worth of grids.`,
        suggestion: `Keep one Table for the rows the user compares; turn the rest into Stat summaries, a Detail, or a Chart.`,
      });
    }

    const tabs = walked.some((w) => w.node.component === 'Tabs');
    const actions = walked.filter((w) => hasAction(w.node));
    if (tabs && actions.length > 0 && actions.every((w) => w.hiddenInTab)) {
      warnings.push({
        rule: 'actions-only-via-navigation',
        componentId: actions[0].node.id,
        message: `Every action on this screen is hidden behind a tab the user has to open first.`,
        suggestion: `Offer the main action inline: a Callout action next to the problem, or a Button in the first tab.`,
      });
    }
  }
  return warnings;
}
