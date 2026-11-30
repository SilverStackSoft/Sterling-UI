import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { SterlingErrorEntry } from './components/error.js';
import { StatEntry } from './components/stat.js';
import { DetailEntry } from './components/detail.js';
import { CalloutEntry } from './components/callout.js';

export const STERLING_CATALOG_ID =
  'https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json';

/** Sterling component entries; later tasks append here. */
const STERLING_COMPONENTS: unknown[] = [SterlingErrorEntry, StatEntry, DetailEntry, CalloutEntry];

export function createSterlingCatalog(extra: unknown[] = []) {
  const basicNames = [...(basicCatalog.components as Map<string, unknown>).keys()];
  return basicCatalog.derive({
    catalogId: STERLING_CATALOG_ID,
    components: [...basicNames, ...(STERLING_COMPONENTS as never[]), ...(extra as never[])],
  });
}
