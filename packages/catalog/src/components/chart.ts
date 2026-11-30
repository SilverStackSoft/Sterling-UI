import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** A small, readable chart. Prefer it over a table when the user needs the shape, not the digits. */
export const ChartApi = {
  name: 'Chart',
  schema: z
    .object({
      type: z
        .enum(['line', 'bar', 'area', 'donut'])
        .describe('line/area for trends, bar to compare, donut for parts of a whole.'),
      title: CommonSchemas.DynamicString.optional().describe('Also used as the accessible name.'),
      labels: z.array(z.string()).describe('X-axis labels (or donut slice names).'),
      series: z
        .array(z.object({ name: z.string(), values: z.array(z.number()) }))
        .min(1)
        .describe('One entry per series; values align with labels. Donut uses the first series.'),
      unit: z.string().optional().describe('Appended to axis values, e.g. "%" or "Rk".'),
    })
    .describe('Shows a trend, comparison or split at a glance.'),
};
