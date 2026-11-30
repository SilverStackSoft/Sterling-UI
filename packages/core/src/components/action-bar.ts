import { html, css, nothing } from 'lit';
import { ActionBarApi } from '@sterling-ui/catalog';
import { SterlingElement } from './base.js';
import { str } from './text.js';

type BarAction = { label: unknown; action?: () => unknown; variant?: string };

export class SterlingActionBarElement extends SterlingElement<typeof ActionBarApi> {
  protected readonly api = ActionBarApi;
  static styles = css`
    :host { display: block; font-family: var(--st-font); }
    [part='bar'] { display: flex; flex-wrap: wrap; gap: 8px; }
    .end { justify-content: flex-end; }
    [part='button'] {
      font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; line-height: 1.2;
      padding: 8px 14px; border-radius: calc(var(--st-radius) - 2px);
      border: 1px solid var(--st-border); background: var(--st-surface); color: var(--st-text);
    }
    [part='button']:hover { background: color-mix(in srgb, var(--st-text) 6%, var(--st-surface)); }
    [part='button']:focus-visible { outline: 2px solid var(--st-accent); outline-offset: 2px; }
    .primary { background: var(--st-accent); border-color: var(--st-accent); color: var(--st-on-accent); }
    .primary:hover { background: color-mix(in srgb, var(--st-accent) 85%, black); }
    .danger { color: var(--st-negative); border-color: color-mix(in srgb, var(--st-negative) 40%, var(--st-border)); }
    .danger:hover { background: color-mix(in srgb, var(--st-negative) 8%, var(--st-surface)); }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const actions = (p.actions ?? []) as BarAction[];
    return html`<div part="bar" class=${p.align === 'end' ? 'end' : ''} role="group">
      ${actions.map(
        (a) => html`<button part="button" class=${a.variant ?? 'secondary'} @click=${() => void a.action?.()}>
          ${str(a.label)}
        </button>`,
      )}
    </div>`;
  }
}

export const ActionBarEntry = { ...ActionBarApi, tagName: 'sterling-action-bar', element: SterlingActionBarElement };
