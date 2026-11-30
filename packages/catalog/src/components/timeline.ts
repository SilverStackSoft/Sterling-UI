import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** What happened, newest first. Replaces an "audit log" grid. */
export const TimelineApi = {
  name: 'Timeline',
  schema: z
    .object({
      title: CommonSchemas.DynamicString.optional(),
      items: z
        .array(
          z.object({
            time: CommonSchemas.DynamicString,
            title: CommonSchemas.DynamicString,
            body: CommonSchemas.DynamicString.optional(),
            tone: z.enum(['neutral', 'info', 'success', 'warning', 'danger']).optional(),
          }),
        )
        .describe('Events in display order, usually newest first.'),
    })
    .describe('Recent events or history. Use instead of a log table.'),
};
