import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** The next steps for this screen, in one row. */
export const ActionBarApi = {
  name: 'ActionBar',
  schema: z
    .object({
      actions: z
        .array(
          z.object({
            label: CommonSchemas.DynamicString,
            action: CommonSchemas.Action,
            variant: z.enum(['primary', 'secondary', 'danger']).optional(),
          }),
        )
        .min(1)
        .describe('At most one primary action; destructive actions use danger.'),
      align: z.enum(['start', 'end']).optional(),
    })
    .describe('Puts the screen\'s actions where the user decides, instead of on another screen.'),
};
