import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** Something the user must notice or act on, with an optional inline action. */
export const CalloutApi = {
  name: 'Callout',
  schema: z
    .object({
      tone: z.enum(['info', 'success', 'warning', 'danger']),
      title: CommonSchemas.DynamicString,
      body: CommonSchemas.DynamicString.optional(),
      action: CommonSchemas.Action.optional().describe('Inline action, so the user can act without navigating.'),
      actionLabel: CommonSchemas.DynamicString.optional(),
    })
    .describe('Highlights what needs attention and offers the next step inline.'),
};
