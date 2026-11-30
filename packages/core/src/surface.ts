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
  /** True when surfaceId was picked from the first createSurface rather than set by the host. */
  private autoSurfaceId = false;
  private lastMessages: Message[] = [];

  get messages(): Message[] {
    return this.lastMessages;
  }

  /** Replace the whole screen: resets the processor, surface and any queued messages. */
  set messages(messages: Message[]) {
    this.lastMessages = messages;
    this.pending = [];
    if (this.autoSurfaceId) {
      this.surfaceId = undefined;
      this.autoSurfaceId = false;
    }
    this.processor = this.createProcessor();
    this._surface = undefined;
    this.processMessages(messages);
  }

  processMessages(messages: Message[]): void {
    if (!this.isConnected) {
      this.pending.push(...messages);
      return;
    }
    const safe = messages.map((m) => this.replaceInvalidComponents(m));
    try {
      this.processor.processMessages(safe as never);
    } catch (err) {
      this.emitError({ surfaceId: this.surfaceId ?? '', message: String((err as Error)?.message ?? err) });
    }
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
      if (!this.surfaceId) {
        this.surfaceId = s.id;
        this.autoSurfaceId = true;
      }
      if (s.id === this.surfaceId) this._surface = s;
    });
    processor.onSurfaceDeleted((id: string) => {
      if (id !== this.surfaceId) return;
      this._surface = undefined;
      if (this.autoSurfaceId) {
        this.surfaceId = undefined;
        this.autoSurfaceId = false;
      }
    });
    return processor;
  }

  private emitError(detail: SterlingErrorDetail): void {
    queueMicrotask(() =>
      this.dispatchEvent(new CustomEvent('sterling-error', { detail, bubbles: true, composed: true })),
    );
  }

  /** Why a component cannot render, or undefined if it is valid for the catalog. */
  private problemWith(c: Message, surfaceId: string): string | undefined {
    if (c.component === undefined) {
      // v1.0 partial update: the type comes from the existing component.
      const existing = (this.processor as any).model?.getSurface?.(surfaceId)?.componentsModel?.get?.(c.id);
      return existing ? undefined : `Component "${c.id}" has no "component" type and does not exist yet.`;
    }
    const entry = (this.catalog.components as Map<string, { schema?: { safeParse(v: unknown): any } }>).get(
      c.component,
    );
    if (!entry) return `Unknown component type "${c.component}" (id "${c.id}").`;
    // Validate only the props: drop id, type and A2UI envelope keys (@accessibility, @metadata, ...).
    const props = Object.fromEntries(
      Object.entries(c).filter(([k]) => k !== 'id' && k !== 'component' && !k.startsWith('@')),
    );
    const result = entry.schema?.safeParse(props);
    if (result && !result.success) {
      const issues = result.error.issues
        .map((i: { path: unknown[]; message: string }) => `${i.path.join('.') || '(props)'}: ${i.message}`)
        .join('; ');
      return `Invalid props for ${c.component} (id "${c.id}"): ${issues}`;
    }
    return undefined;
  }

  /** Swap components the catalog cannot render for a visible error node. */
  private replaceInvalidComponents(message: Message): Message {
    const body = message.updateComponents ?? message.createSurface;
    if (!body?.components) return message;
    const components = body.components.map((c: Message) => {
      const problem = this.problemWith(c, body.surfaceId);
      if (!problem) return c;
      const detail: SterlingErrorDetail = { surfaceId: body.surfaceId, componentId: c.id, message: problem };
      this.emitError(detail);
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
