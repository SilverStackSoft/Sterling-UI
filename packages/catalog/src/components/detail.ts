import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

/** Key/value facts about one thing; pairs well with a list in a Split. */
export const DetailApi = {
  name: 'Detail',
  schema: z
    .object({
      title: CommonSchemas.DynamicString.optional().describe('What these facts describe.'),
      items: z
        .array(
          z.object({
            label: CommonSchemas.DynamicString,
            value: CommonSchemas.DynamicString,
          }),
        )
        .describe('Ordered label/value pairs, most important first.'),
    })
    .describe('Key facts about a single item. Use beside a list instead of opening a new screen.'),
};
