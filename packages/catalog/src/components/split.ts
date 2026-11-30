import { z } from 'zod';
import { componentId } from '@a2ui/web_core/v1_0';

/** Two panes side by side (e.g. list + detail), stacking on narrow surfaces. */
export const SplitApi = {
  name: 'Split',
  schema: z
    .object({
      primary: componentId().describe('Main pane, e.g. the list the user scans.'),
      secondary: componentId().describe('Supporting pane, e.g. detail of the selected item.'),
      ratio: z.enum(['1:1', '2:1', '1:2']).optional().describe('Relative widths. Default 1:1.'),
    })
    .describe('Keeps related views on one screen instead of navigating between them.'),
};
