import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** Rows the user compares. One per screen at most; pair it with a Detail via Split. */
export const TableApi = {
  name: 'Table',
  schema: z
    .object({
      caption: CommonSchemas.DynamicString.optional(),
      columns: z
        .array(z.object({ key: z.string(), label: z.string(), align: z.enum(['start', 'end']).optional() }))
        .min(1),
      rows: CommonSchemas.DynamicValue.describe('Array of row objects, literal or bound with @path.'),
      rowKey: z.string().optional().describe('Row field that identifies a row. Default "id".'),
      selected: CommonSchemas.DynamicString.optional().describe(
        'Bind with @path; the selected row key is written there.',
      ),
      action: CommonSchemas.Action.optional().describe('Fired after the user selects a row.'),
      emptyText: z.string().optional(),
    })
    .describe(
      'Use only when the user must compare many rows. Lead the screen with Stat/Callout, not the table.',
    ),
};
