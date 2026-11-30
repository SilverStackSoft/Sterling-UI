import { LitElement, html, css, nothing } from 'lit';
import { MessageProcessor } from '@a2ui/web_core';
import '@a2ui/lit';
import { createSterlingCatalog } from './catalog.js';
import { tokens, a2uiBridge } from './theme/tokens.js';
import { EditTracker, findConflict, baseRevisionOf, stripSterlingMetadata, pathsWritten } from './conflicts.js';

type Message = Record<string, any>;

export interface SterlingErrorDetail {
  surfaceId: string;
  componentId?: string;
  message: string;
}

export interface SterlingConflictDetail {
  surfaceId: string;
  /** Revision the agent based its update on. */
  baseRevision: number;
  /** Current surface revision. */
  revision: number;
  /** User-edited paths the update would have overwritten. */
  paths: string[];
  /** Current values of those paths (what the user sees). */
  current: Record<string, unknown>;
  /** The rejected agent message. */
  message: Message;
}

/**
 * Renders A2UI v1.0 messages with the Sterling catalog.
 * Events: `sterling-action` (outbound A2UI message, stamped with
 * `metadata.extensions.sterling = { revision, edits }`), `sterling-error`, and
 * `sterling-conflict` when a stale agent update would overwrite a user edit.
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
  private tracker = new EditTracker();
  /** True while agent messages are being applied, so their data writes are not user edits. */
  private applyingAgent = false;
  private dataModel?: { get(path: string): unknown };

  /** Bumps on every applied agent message and every user edit. Agents echo it as `baseRevision`. */
  get revision(): number {
    return this.tracker.revision;
  }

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
    this.tracker.resetEdits();
    this._surface = undefined;
    this.processMessages(messages);
  }

  /**
   * Apply agent messages. Pass `baseRevision` (the `revision` the agent last saw) to opt
   * into conflict checks; it may also ride in a body's `metadata.extensions.sterling`.
   */
  processMessages(messages: Message[], options: { baseRevision?: number } = {}): void {
    if (!this.isConnected) {
      this.pending.push(...messages.map((m) => this.withBase(m, options.baseRevision)));
      return;
    }
    for (const message of messages) {
      const base = options.baseRevision ?? baseRevisionOf(message);
      const conflict = findConflict(message, this.tracker, base);
      if (conflict.length) {
        this.emitConflict(message, conflict, base ?? 0);
        continue;
      }
      this.applyingAgent = true;
      try {
        const clean = stripSterlingMetadata(message);
        this.processor.processMessages([this.replaceInvalidComponents(clean)] as never);
      } catch (err) {
        this.emitError({ surfaceId: this.surfaceId ?? '', message: String((err as Error)?.message ?? err) });
      } finally {
        this.applyingAgent = false;
      }
      this.tracker.clearEdits(pathsWritten(message));
      this.tracker.bump();
    }
  }

  /** Carry an options-level baseRevision into a queued message's Sterling metadata. */
  private withBase(message: Message, baseRevision?: number): Message {
    if (baseRevision === undefined) return message;
    const key = ['updateDataModel', 'updateComponents', 'createSurface'].find((k) => message[k]);
    if (!key) return message;
    const body = message[key];
    const metadata = body.metadata ?? {};
    const extensions = { ...(metadata.extensions ?? {}), sterling: { baseRevision } };
    return { ...message, [key]: { ...body, metadata: { ...metadata, extensions } } };
  }

  private emitConflict(message: Message, paths: string[], baseRevision: number): void {
    const detail: SterlingConflictDetail = {
      surfaceId: (message.updateDataModel ?? message.updateComponents ?? message.createSurface)?.surfaceId ?? '',
      baseRevision,
      revision: this.tracker.revision,
      paths,
      current: Object.fromEntries(paths.map((p) => [p, this.dataModel?.get(p)])),
      message,
    };
    queueMicrotask(() =>
      this.dispatchEvent(new CustomEvent('sterling-conflict', { detail, bubbles: true, composed: true })),
    );
  }

  /** Stamp outbound actions with the revision and the user's edited values. */
  private stamp(message: Message): Message {
    if (!message?.action) return message;
    const edits = Object.fromEntries(this.tracker.editedPaths().map((p) => [p, this.dataModel?.get(p)]));
    const metadata = message.action.metadata ?? {};
    const extensions = { ...(metadata.extensions ?? {}), sterling: { revision: this.tracker.revision, edits } };
    return { ...message, action: { ...message.action, metadata: { ...metadata, extensions } } };
  }

  /** Record writes that do not come from agent messages as user edits. */
  private trackUserEdits(dataModel: { set(path: string, ...rest: unknown[]): unknown; get(path: string): unknown }) {
    this.dataModel = dataModel;
    const original = dataModel.set.bind(dataModel);
    dataModel.set = (path: string, ...rest: unknown[]) => {
      if (!this.applyingAgent) this.tracker.recordUserEdit(path);
      return original(path, ...rest);
    };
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
          new CustomEvent('sterling-action', {
            detail: this.stamp(message as Message),
            bubbles: true,
            composed: true,
          }),
        );
      },
      unifiedOutbound: true,
    } as never);
    processor.onSurfaceCreated((s: { id: string; dataModel: any }) => {
      if (!this.surfaceId) {
        this.surfaceId = s.id;
        this.autoSurfaceId = true;
      }
      if (s.id === this.surfaceId) {
        this._surface = s;
        this.trackUserEdits(s.dataModel);
      }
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
