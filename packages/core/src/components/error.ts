import { html, css, nothing } from 'lit';
import { z } from 'zod';
import { SterlingElement } from './base.js';

/** Internal placeholder rendered in place of a node the catalog cannot render. */
export const SterlingErrorApi = {
  name: 'SterlingError',
  schema: z.object({ message: z.string(), sourceType: z.string().optional() }),
};

export class SterlingErrorElement extends SterlingElement<typeof SterlingErrorApi> {
  protected readonly api = SterlingErrorApi;
  static styles = css`
    div {
      border: 1px dashed var(--sterling-negative, #cf222e);
      color: var(--sterling-negative, #cf222e);
      border-radius: var(--sterling-radius, 6px);
      padding: 8px 12px;
      font: 12px/1.4 var(--sterling-font, system-ui, sans-serif);
    }
  `;
  render() {
    const props = this.controller?.props;
    if (!props) return nothing;
    return html`<div part="sterling-error" role="alert">${props.message}</div>`;
  }
}

export const SterlingErrorEntry = {
  ...SterlingErrorApi,
  tagName: 'sterling-error-node',
  element: SterlingErrorElement,
};
