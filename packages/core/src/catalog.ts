import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { SterlingErrorEntry } from './components/error.js';
import { ActionBarEntry } from './components/action-bar.js';
import { InlineEditEntry } from './components/inline-edit.js';
import { TableEntry } from './components/table.js';
import { TimelineEntry } from './components/timeline.js';
import { ChartEntry } from './components/chart.js';
import { StatEntry } from './components/stat.js';
import { DetailEntry } from './components/detail.js';
import { CalloutEntry } from './components/callout.js';
import { SplitEntry } from './components/split.js';
import { SectionEntry } from './components/section.js';

export const STERLING_CATALOG_ID =
  'https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json';

/** Sterling component entries; later tasks append here. */
const STERLING_COMPONENTS: unknown[] = [SterlingErrorEntry, StatEntry, DetailEntry, CalloutEntry, SplitEntry, SectionEntry, ChartEntry, TimelineEntry, TableEntry, InlineEditEntry, ActionBarEntry];

export function createSterlingCatalog(extra: unknown[] = []) {
  const basicNames = [...(basicCatalog.components as Map<string, unknown>).keys()];
  return basicCatalog.derive({
    catalogId: STERLING_CATALOG_ID,
    components: [...basicNames, ...(STERLING_COMPONENTS as never[]), ...(extra as never[])],
  });
}
