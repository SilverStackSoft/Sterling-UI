import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { StatApi } from './components/stat.js';
import { DetailApi } from './components/detail.js';
import { CalloutApi } from './components/callout.js';
import { SplitApi } from './components/split.js';
import { SectionApi } from './components/section.js';
import { ChartApi } from './components/chart.js';
import { TimelineApi } from './components/timeline.js';
import { TableApi } from './components/table.js';
import { InlineEditApi } from './components/inline-edit.js';
import { ActionBarApi } from './components/action-bar.js';

export const STERLING_CATALOG_ID =
  'https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json';

/** Sterling's own component APIs (A2UI basic components come from A2UI's catalog). */
export const STERLING_APIS = [
  StatApi,
  DetailApi,
  CalloutApi,
  SplitApi,
  SectionApi,
  ChartApi,
  TimelineApi,
  TableApi,
  InlineEditApi,
  ActionBarApi,
];

/** Names of the A2UI basic components Sterling includes. */
export function basicComponentNames(): string[] {
  return [...(basicCatalog.components as Map<string, unknown>).keys()];
}

/** Schema-only Sterling catalog (no DOM): A2UI basic v1 plus Sterling APIs. */
export function createSchemaCatalog() {
  return basicCatalog.derive({
    catalogId: STERLING_CATALOG_ID,
    components: [...basicComponentNames(), ...(STERLING_APIS as never[])],
  });
}
