/**
 * Sterling conflict layer: stops an agent update from silently overwriting what the
 * user just edited. Pure logic; the surface wires it to A2UI.
 *
 * Agent updates opt in by carrying `metadata.extensions.sterling.baseRevision`: the
 * surface revision the agent last saw. If the user has since edited a data path the
 * update touches, the update is rejected and the agent is told.
 */
type Message = Record<string, any>;

const norm = (p: string) => {
  const s = p.startsWith('/') ? p : `/${p}`;
  return s.length > 1 && s.endsWith('/') ? s.slice(0, -1) : s;
};

/** True when two data-model paths are equal or one contains the other. */
export function overlaps(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  return x === y || x === '/' || y === '/' || y.startsWith(`${x}/`) || x.startsWith(`${y}/`);
}

function bodyOf(message: Message): Message | undefined {
  return message.updateDataModel ?? message.updateComponents ?? message.createSurface;
}

/** The surface revision the agent based this message on, if it opted in. */
export function baseRevisionOf(message: Message): number | undefined {
  const rev = bodyOf(message)?.metadata?.extensions?.sterling?.baseRevision;
  return typeof rev === 'number' ? rev : undefined;
}

function collectBindings(value: unknown, out: Set<string>): void {
  if (Array.isArray(value)) value.forEach((v) => collectBindings(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if ((k === '@path' || k === 'path') && typeof v === 'string' && v.startsWith('/')) out.add(norm(v));
      else collectBindings(v, out);
    }
  }
}

/** Data-model paths a message writes or (for components) binds to. */
export function pathsTouched(message: Message): string[] {
  if (message.updateDataModel) return [norm(message.updateDataModel.path ?? '/')];
  const body = message.updateComponents ?? message.createSurface;
  if (!body) return [];
  const out = new Set<string>();
  if (body.dataModel) out.add('/');
  collectBindings(body.components ?? [], out);
  return [...out];
}

/** Data-model paths a message writes values to (not merely binds to). */
export function pathsWritten(message: Message): string[] {
  if (message.updateDataModel) return [norm(message.updateDataModel.path ?? '/')];
  if (message.createSurface?.dataModel) return ['/'];
  return [];
}

export class EditTracker {
  revision = 0;
  private edits = new Map<string, number>();

  /** Advance the revision (an agent message was applied). */
  bump(): number {
    return ++this.revision;
  }

  recordUserEdit(path: string): void {
    this.edits.set(norm(path), this.bump());
  }

  /** Forget edits that an applied agent write has replaced. */
  clearEdits(paths: string[]): void {
    for (const edited of [...this.edits.keys()]) {
      if (paths.some((p) => overlaps(edited, p))) this.edits.delete(edited);
    }
  }

  /** New screen: forget all edits but keep counting, so old baseRevisions stay stale. */
  resetEdits(): void {
    this.edits.clear();
  }

  editedSince(rev: number): string[] {
    return [...this.edits].filter(([, r]) => r > rev).map(([p]) => p);
  }

  editedPaths(): string[] {
    return [...this.edits.keys()];
  }
}

/**
 * A2UI 1.0 only allows `metadata` on createSurface; drop Sterling's metadata from update
 * bodies before they reach A2UI so its strict validation accepts them.
 */
export function stripSterlingMetadata(message: Message): Message {
  for (const key of ['updateDataModel', 'updateComponents']) {
    const body = message[key];
    if (body?.metadata) {
      const { metadata: _m, ...rest } = body;
      return { ...message, [key]: rest };
    }
  }
  return message;
}

/**
 * User-edited paths this message would overwrite; empty when it may be applied.
 * `baseRevision` defaults to the one in the message's Sterling metadata.
 */
export function findConflict(
  message: Message,
  tracker: EditTracker,
  baseRevision: number | undefined = baseRevisionOf(message),
): string[] {
  if (baseRevision === undefined) return [];
  // A revision from the future was not issued by this surface: treat it as fully stale.
  const base = baseRevision > tracker.revision ? 0 : baseRevision;
  if (base >= tracker.revision) return [];
  const touched = pathsTouched(message);
  return tracker.editedSince(base).filter((edited) => touched.some((t) => overlaps(edited, t)));
}
