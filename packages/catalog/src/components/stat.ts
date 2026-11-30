import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** A headline number: what the user should notice first. */
export const StatApi = {
  name: 'Stat',
  schema: z
    .object({
      label: CommonSchemas.DynamicString.describe('What the number measures, e.g. "Budget spent".'),
      value: CommonSchemas.DynamicString.describe('The headline value, already formatted.'),
      delta: CommonSchemas.DynamicString.optional().describe('Change since last period, e.g. "+6 this week".'),
      trend: z.enum(['up', 'down', 'flat']).optional().describe('Colours the delta: up=positive, down=negative.'),
      caption: CommonSchemas.DynamicString.optional().describe('One short line of context.'),
    })
    .describe('A headline metric. Lead screens with 2-4 of these instead of a table.'),
};
