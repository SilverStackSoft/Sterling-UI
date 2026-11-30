import { z } from 'zod';
import { CommonSchemas, componentId } from '@a2ui/web_core/v1_0';

/** A titled region of a screen. */
export const SectionApi = {
  name: 'Section',
  schema: z
    .object({
      title: CommonSchemas.DynamicString,
      description: CommonSchemas.DynamicString.optional(),
      child: componentId(),
    })
    .describe('Titled region that groups one task. A screen is usually one Section.'),
};
