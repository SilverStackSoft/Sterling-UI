import { basicComponentNames, STERLING_APIS, STERLING_CATALOG_ID } from './catalog.js';

/** The Sterling design language, written for the agent. Served by the MCP server. */
export const DESIGN_GUIDANCE = `# Sterling design guidance

You are building a screen for one user task. Sterling exists to replace grid-first
enterprise screens, where one task gets split across several grids, with **one task, one screen**.

## Rules
1. **One task, one screen.** Put everything the user needs to finish the task on this screen.
   Don't plan a navigation flow across screens.
2. **Lead with what needs a decision.** Start with 2–4 \`Stat\` components (headline numbers)
   and/or a \`Callout\` for what needs attention, with its action inline.
3. **Use a \`Table\` only to compare many rows.** Use at most one Table per screen. To show one
   item, use \`Detail\`; for history, use \`Timeline\`; for trends or comparisons, use \`Chart\`.
4. **Keep list and detail together.** Use \`Split\` (e.g. Table on the left, Detail on the right)
   instead of opening another screen when a row is selected (Table \`selected\` + \`action\`).
5. **Act inline.** Put actions where the decision is: a \`Callout\` action, an \`ActionBar\`
   (at most one primary), or \`InlineEdit\` to fix a value in place. Don't hide every action
   behind a tab.
6. **Wrap the screen in one \`Section\`** with a clear title and a one-line description.

## Building messages (A2UI v1.0)
- Start with \`{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"${STERLING_CATALOG_ID}"}}\`.
- Put data in the data model (\`updateDataModel\`) and bind props with \`{"@path":"/..."}\`.
  Two-way props such as \`InlineEdit.value\` and \`Table.selected\` write back to that path.
- Send components in \`updateComponents\`. The top component's id is \`"root"\`, and every
  child id you reference must be defined.
- Run \`validate_screen\` before \`render_screen\`. Fix all errors and act on the warnings.

## Working with the user's edits
- Every action the user triggers arrives with \`metadata.extensions.sterling = { revision, edits }\`:
  the screen's current revision and the values the user has edited.
- When you update a screen the user may have changed, pass that \`revision\` as \`baseRevision\`
  to \`update_screen\`. If the user has edited something your update would overwrite, the
  screen drops the update and the app sends you a conflict with the user's current values.
  Rebuild your update from those values instead of overwriting them.
`;

const BASIC_SUMMARIES: Record<string, string> = {
  Text: 'Plain text (variant body or caption). Use for headings inside cards and short copy.',
  Image: 'An image from a URL.',
  Icon: 'A small named icon.',
  Video: 'A video player for a URL.',
  AudioPlayer: 'An audio player for a URL.',
  Row: 'Lays out children horizontally (does not wrap). Good for a row of Stat components.',
  Column: 'Lays out children vertically.',
  List: 'Repeats a template component for each item in a data-model array.',
  Card: 'A bordered container around one child.',
  Tabs: 'Switches between child views. Do not hide the main actions in later tabs.',
  Modal: 'A dialog opened by a trigger component.',
  Divider: 'A horizontal or vertical separator line.',
  Button: 'A button with a child label and an action. Prefer ActionBar for a group of actions.',
  TextField: 'A text input bound two-way to a data-model path.',
  CheckBox: 'A checkbox bound two-way to a boolean path.',
  ChoicePicker: 'Select one or more options from a list.',
  Slider: 'Pick a number in a range.',
  DateTimeInput: 'Pick a date and/or time.',
};

export interface ComponentGuideEntry {
  name: string;
  summary: string;
  source: 'sterling' | 'a2ui-basic';
}

/** Every component an agent may use, with when-to-use guidance. */
export function componentGuide(): ComponentGuideEntry[] {
  const sterling = STERLING_APIS.map((api) => ({
    name: api.name,
    summary: (api.schema as { description?: string }).description ?? '',
    source: 'sterling' as const,
  }));
  const basic = basicComponentNames().map((name) => ({
    name,
    summary: BASIC_SUMMARIES[name] ?? `A2UI basic ${name} component.`,
    source: 'a2ui-basic' as const,
  }));
  return [...sterling, ...basic];
}
