import overview from './overview.json' with { type: 'json' };
import reviewApprove from './review-approve.json' with { type: 'json' };
import compare from './compare.json' with { type: 'json' };
import editInPlace from './edit-in-place.json' with { type: 'json' };

export interface ScreenExample {
  intent: string;
  description: string;
  messages: unknown[];
}

/** Good Sterling screens, used for few-shot grounding (get_screen_examples). */
export const SCREEN_EXAMPLES: Record<string, ScreenExample> = {
  overview: {
    intent: 'overview',
    description: 'Status of one project: headline stats, a blocking issue with an inline action, tasks beside facts, spend chart, next actions.',
    messages: overview,
  },
  'review-approve': {
    intent: 'review-and-approve',
    description: 'Approve or reject a queue of items: totals, a policy warning, a selectable table beside the selected item and approve/reject actions.',
    messages: reviewApprove,
  },
  compare: {
    intent: 'compare',
    description: 'Choose between a few options: winners as stats, a recommendation callout, charts side by side, one comparison table and a choose action.',
    messages: compare,
  },
  'edit-in-place': {
    intent: 'edit-in-place',
    description: 'Change settings without a form: context callout, InlineEdit fields that write back to the data model, and a change history timeline.',
    messages: editInPlace,
  },
};
