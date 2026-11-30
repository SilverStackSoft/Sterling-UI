import { html, css, nothing } from 'lit';
import { InlineEditApi } from '@sterling-ui/catalog';
import { SterlingElement } from './base.js';
import { str } from './text.js';

export class SterlingInlineEditElement extends SterlingElement<typeof InlineEditApi> {
  protected readonly api = InlineEditApi;
  static properties = { editing: { state: true } };
  declare editing: boolean;
  /** Set when Escape cancels, so the blur that follows does not commit. */
  private cancelled = false;

  static styles = css`
    :host { display: block; font-family: var(--st-font); color: var(--st-text); }
    .field { display: grid; grid-template-columns: minmax(96px, max-content) 1fr; gap: 4px 16px; align-items: center; }
    label, [part='label'] { color: var(--st-text-muted); font-size: 13px; }
    [part='display'] {
      justify-self: start;
      font: inherit; font-size: 14px; color: var(--st-text); text-align: start; cursor: text;
      background: none; border: 1px dashed transparent; border-radius: calc(var(--st-radius) - 2px); padding: 4px 6px; margin: -5px -7px;
    }
    [part='display']:hover, [part='display']:focus-visible { border-color: var(--st-border); outline: none; }
    [part='display']::after { content: ' ✎'; color: var(--st-text-muted); font-size: 12px; opacity: 0; }
    [part='display']:hover::after, [part='display']:focus-visible::after { opacity: 1; }
    .placeholder { color: var(--st-text-muted); }
    [part='input'] {
      font: inherit; font-size: 14px; color: var(--st-text); background: var(--st-surface);
      border: 1px solid var(--st-accent); border-radius: calc(var(--st-radius) - 2px); padding: 4px 6px; margin: -5px -7px; min-width: 0;
      outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-accent) 25%, transparent);
    }
  `;

  private startEdit(): void {
    this.cancelled = false;
    this.editing = true;
    void this.updateComplete.then(() => {
      const input = this.renderRoot.querySelector('input');
      input?.focus();
      input?.select();
    });
  }

  private commit(input: HTMLInputElement): void {
    if (!this.editing) return;
    this.editing = false;
    if (this.cancelled) return;
    const p = this.controller?.props;
    if (!p || input.value === str(p.value)) return;
    const n = Number(input.value);
    p.setValue?.(p.inputType === 'number' && input.value.trim() !== '' && Number.isFinite(n) ? n : input.value);
    void p.action?.();
  }

  private onKey(e: KeyboardEvent): void {
    const input = e.target as HTMLInputElement;
    if (e.key === 'Enter') this.commit(input);
    if (e.key === 'Escape') {
      this.cancelled = true;
      this.editing = false;
    }
  }

  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const value = str(p.value);
    const label = str(p.label);
    return html`<div class="field">
      <span part="label" id="label">${label}</span>
      ${this.editing
        ? html`<input
            part="input"
            aria-labelledby="label"
            type=${p.inputType ?? 'text'}
            .value=${value}
            placeholder=${p.placeholder ?? ''}
            @keydown=${this.onKey}
            @blur=${(e: FocusEvent) => this.commit(e.target as HTMLInputElement)}
          />`
        : html`<button part="display" aria-label=${`Edit ${label}: ${value}`} @click=${this.startEdit}>
            ${value || html`<span class="placeholder">${p.placeholder ?? 'Add value'}</span>`}
          </button>`}
    </div>`;
  }
}

export const InlineEditEntry = {
  ...InlineEditApi,
  tagName: 'sterling-inline-edit',
  element: SterlingInlineEditElement,
};
