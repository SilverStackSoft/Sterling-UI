import { LitElement, html, css, nothing } from 'lit';
import { MessageProcessor } from '@a2ui/web_core';
import '@a2ui/lit';
import { createSterlingCatalog } from './catalog.js';
import { tokens, a2uiBridge } from './theme/tokens.js';

type Message = Record<string, any>;

export interface SterlingErrorDetail {
  surfaceId: string;
  componentId?: string;
  message: string;
}

/**
 * Renders A2UI v1.0 messages with the Sterling catalog.
 * Events: `sterling-action` (detail: outbound A2UI message), `sterling-error`.
 */
export class SterlingSurface extends LitElement {
  static properties = {
    surfaceId: { type: String, attribute: 'surface-id' },
    _surface: { state: true },
  };

  static styles = [
    tokens,
    a2uiBridge,
    css`
      :host {
        display: block;
        background: var(--st-surface);
        color: var(--st-text);
        font-family: var(--st-font);
        border: 1px solid var(--st-border);
        border-radius: var(--st-radius);
        padding: var(--st-gap);
        container-type: inline-size;
      }
    `,
  ];

  declare surfaceId?: string;
  declare private _surface: unknown;
  private catalog = createSterlingCatalog();
  private processor = this.createProcessor();
  private pending: Message[] = [];

  set messages(messages: Message[]) {
    this.processor = this.createProcessor();
    this._surface = undefined;
    this.processMessages(messages);
  }

  processMessages(messages: Message[]): void {
    if (!this.isConnected) {
      this.pending.push(...messages);
      return;
    }
    const safe = messages.map((m) => this.replaceUnknownComponents(m));
    this.processor.processMessages(safe as never);
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.pending.length) {
      const queued = this.pending;
      this.pending = [];
      this.processMessages(queued);
    }
  }

  private createProcessor(): MessageProcessor<any> {
    const processor = new MessageProcessor([this.catalog] as never, undefined, {
      outboundListener: (message: unknown) => {
        this.dispatchEvent(
          new CustomEvent('sterling-action', { detail: message, bubbles: true, composed: true }),
        );
      },
      unifiedOutbound: true,
    } as never);
    processor.onSurfaceCreated((s: { id: string }) => {
      if (!this.surfaceId) this.surfaceId = s.id;
      if (s.id === this.surfaceId) this._surface = s;
    });
    return processor;
  }

  /** Swap components the catalog cannot render for a visible error node. */
  private replaceUnknownComponents(message: Message): Message {
    const body = message.updateComponents ?? message.createSurface;
    if (!body?.components) return message;
    const known = this.catalog.components as Map<string, unknown>;
    const components = body.components.map((c: Message) => {
      if (known.has(c.component)) return c;
      const detail: SterlingErrorDetail = {
        surfaceId: body.surfaceId,
        componentId: c.id,
        message: `Unknown component type "${c.component}" (id "${c.id}").`,
      };
      queueMicrotask(() =>
        this.dispatchEvent(new CustomEvent('sterling-error', { detail, bubbles: true, composed: true })),
      );
      return { id: c.id, component: 'SterlingError', message: detail.message, sourceType: String(c.component) };
    });
    const key = message.updateComponents ? 'updateComponents' : 'createSurface';
    return { ...message, [key]: { ...body, components } };
  }

  render() {
    return this._surface
      ? html`<a2ui-surface .surface=${this._surface}></a2ui-surface>`
      : nothing;
  }
}

if (!customElements.get('sterling-surface')) {
  customElements.define('sterling-surface', SterlingSurface);
}
