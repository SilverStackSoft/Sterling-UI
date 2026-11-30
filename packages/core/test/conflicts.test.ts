import { describe, it, expect } from 'vitest';
import { overlaps, pathsTouched, findConflict, EditTracker } from '../src/conflicts.js';

const dataUpdate = (path: string, baseRevision?: number) => ({
  version: '1.0',
  updateDataModel: {
    surfaceId: 's',
    path,
    value: 'x',
    ...(baseRevision === undefined ? {} : { metadata: { extensions: { sterling: { baseRevision } } } }),
  },
});

describe('overlaps', () => {
  it('matches equal paths and slash-bounded prefixes in either direction', () => {
    expect(overlaps('/a/b', '/a/b')).toBe(true);
    expect(overlaps('/a', '/a/b')).toBe(true);
    expect(overlaps('/a/b', '/a')).toBe(true);
    expect(overlaps('/', '/a')).toBe(true);
  });
  it('does not match siblings that share a name prefix', () => {
    expect(overlaps('/a/b', '/a/bc')).toBe(false);
    expect(overlaps('/x', '/y')).toBe(false);
  });
});

describe('pathsTouched', () => {
  it('uses the updateDataModel path, defaulting to root', () => {
    expect(pathsTouched(dataUpdate('/project/owner'))).toEqual(['/project/owner']);
    expect(pathsTouched({ version: '1.0', updateDataModel: { surfaceId: 's', value: {} } })).toEqual(['/']);
  });
  it('collects absolute @path bindings inside components', () => {
    const msg = {
      version: '1.0',
      updateComponents: {
        surfaceId: 's',
        components: [
          { id: 'a', component: 'Text', text: { '@path': '/project/owner' } },
          { id: 'b', component: 'Text', text: { '@path': 'relative' } },
          { id: 'c', component: 'Table', rows: { '@path': '/tasks' }, columns: [] },
        ],
      },
    };
    expect(pathsTouched(msg).sort()).toEqual(['/project/owner', '/tasks']);
  });
});

describe('findConflict', () => {
  const tracker = () => {
    const t = new EditTracker();
    t.bump(); // agent message -> rev 1
    t.recordUserEdit('/project/owner'); // user edit -> rev 2
    return t;
  };
  it('no baseRevision means no conflict (last writer wins)', () => {
    expect(findConflict(dataUpdate('/project/owner'), tracker())).toEqual([]);
  });
  it('stale baseRevision on the edited path conflicts', () => {
    expect(findConflict(dataUpdate('/project/owner', 1), tracker())).toEqual(['/project/owner']);
  });
  it('stale baseRevision on a parent path conflicts', () => {
    expect(findConflict(dataUpdate('/project', 1), tracker())).toEqual(['/project/owner']);
  });
  it('stale baseRevision on an unrelated path applies', () => {
    expect(findConflict(dataUpdate('/budget', 1), tracker())).toEqual([]);
  });
  it('baseRevision at or after the edit applies', () => {
    expect(findConflict(dataUpdate('/project/owner', 2), tracker())).toEqual([]);
  });
});

describe('EditTracker', () => {
  it('bumps revision on agent messages and user edits', () => {
    const t = new EditTracker();
    expect(t.bump()).toBe(1);
    t.recordUserEdit('/a');
    expect(t.revision).toBe(2);
    expect(t.editedPaths()).toEqual(['/a']);
    expect(t.editedSince(1)).toEqual(['/a']);
    expect(t.editedSince(2)).toEqual([]);
  });
});

describe('stripSterlingMetadata', () => {
  it('removes metadata from update bodies, keeps it on createSurface', async () => {
    const { stripSterlingMetadata } = await import('../src/conflicts.js');
    expect(stripSterlingMetadata(dataUpdate('/a', 1))).toEqual({ version: '1.0', updateDataModel: { surfaceId: 's', path: '/a', value: 'x' } });
    const create = { version: '1.0', createSurface: { surfaceId: 's', metadata: { extensions: { sterling: { baseRevision: 1 } } } } };
    expect(stripSterlingMetadata(create)).toBe(create);
  });
});

describe('review fixes', () => {
  it('resetEdits keeps the revision counting up', () => {
    const t = new EditTracker();
    t.bump();
    t.recordUserEdit('/a');
    t.resetEdits();
    expect(t.revision).toBe(2);
    expect(t.editedPaths()).toEqual([]);
  });

  it('clearEdits drops edits overlapping paths an agent wrote', () => {
    const t = new EditTracker();
    t.recordUserEdit('/project/owner');
    t.recordUserEdit('/budget');
    t.clearEdits(['/project']);
    expect(t.editedPaths()).toEqual(['/budget']);
  });

  it('a baseRevision from the future is treated as stale', () => {
    const t = new EditTracker();
    t.bump();
    t.recordUserEdit('/project/owner');
    expect(findConflict(dataUpdate('/project/owner', 99), t)).toEqual(['/project/owner']);
  });

  it('pathsWritten lists data the message writes', async () => {
    const { pathsWritten } = await import('../src/conflicts.js');
    expect(pathsWritten(dataUpdate('/a/b'))).toEqual(['/a/b']);
    expect(pathsWritten({ version: '1.0', createSurface: { surfaceId: 's', dataModel: { a: 1 } } })).toEqual(['/']);
    expect(pathsWritten({ version: '1.0', updateComponents: { surfaceId: 's', components: [] } })).toEqual([]);
  });
});
