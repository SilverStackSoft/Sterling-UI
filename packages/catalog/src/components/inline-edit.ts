import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** Edit one value in place, without a form or a separate edit screen. */
export const InlineEditApi = {
  name: 'InlineEdit',
  schema: z
    .object({
      label: CommonSchemas.DynamicString,
      value: CommonSchemas.DynamicString.describe('Bind with @path; the edited value is written there.'),
      inputType: z.enum(['text', 'number']).optional(),
      placeholder: z.string().optional(),
      action: CommonSchemas.Action.optional().describe('Fired after the user commits a change.'),
    })
    .describe('Lets the user fix a single value where they see it. Prefer over an edit form.'),
};
