import { LitElement } from 'lit';
import { A2uiLitElement } from '@a2ui/lit';
import type { ComponentApi } from '@a2ui/web_core';

/**
 * Base for Sterling components: renders into its own shadow root (A2UI defaults to light DOM,
 * whose selector rewriting drops at-rules such as @container) so styles stay encapsulated
 * and themable via --sterling-* tokens and ::part.
 */
export abstract class SterlingElement<Api extends ComponentApi> extends A2uiLitElement<Api> {
  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return LitElement.prototype['createRenderRoot'].call(this);
  }
}
