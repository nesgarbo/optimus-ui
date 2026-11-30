import { describe, expect, it, vi } from 'vitest';
import type { DiagramCommand, DiagramCommit, DiagramModel, DiagramNodeRecord, DiagramStore, DiagramStoreOptions, DiagramTransaction } from '@openng/optimus-ui/types/diagram';
import { createDiagramStore } from './store';
import { planDiagramRemoval } from './references';

const node = (id: string, x = 0, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x, y: 0, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });

const sample = (): DiagramModel => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [node('a'), node('b', 200)],
    connectors: [{ id: 'c1', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'a' }, target: { kind: 'node', nodeId: 'b' }, waypoints: [], labels: [] }]
});

const make = (options?: DiagramStoreOptions, model: unknown = sample()): DiagramStore => {
    const r = createDiagramStore(model, options);

    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));

    return r.value;
};

let counter = 0;
const tx = (commands: DiagramCommand[], extra: Partial<DiagramTransaction> = {}): DiagramTransaction => ({ id: `t${++counter}`, origin: { kind: 'api' }, commands, ...extra });
const move = (id: string, x: number): DiagramCommand => ({ kind: 'update', collection: 'nodes', id, changes: { bounds: { x, y: 0, width: 100, height: 50 } } });
const x = (store: DiagramStore, id: string) => store.getRecord('nodes', id)!.bounds.x;

describe('createDiagramStore', () => {
    it('validates the candidate and returns diagnostics instead of throwing', () => {
        const bad = sample();

        bad.nodes[0].bounds.width = 0;

        const r = createDiagramStore(bad);

        expect(r.ok).toBe(false);
        expect(createDiagramStore(null).ok).toBe(false);
    });

    it('validates its options', () => {
        for (const options of [
            { mode: 'x' },
            { revision: -1 },
            { revision: 1.5 },
            { historyLimit: -1 },
            { receiptLimit: 0 },
            { receiptLimit: 'forever' },
            { notationModules: [{ id: '' }] },
            {
                notationModules: [
                    { id: 'm', validate: () => [] },
                    { id: 'm', validate: () => [] }
                ]
            }
        ]) {
            expect(createDiagramStore(sample(), options as DiagramStoreOptions).ok).toBe(false);
        }
    });

    it('uses managed mode, revision 0 and a clean state by default', () => {
        const store = make();

        expect(store.revision).toBe(0);
        expect(store.isDirty).toBe(false);
        expect(store.canUndo).toBe(false);
        expect(store.canRedo).toBe(false);
        expect(store.historySize).toBe(0);
        expect(store.pendingProposal).toBeUndefined();
        expect(store.acknowledgedSaveRevision).toBe(0);
    });

    it('starts at the given revision', () => {
        const store = make({ revision: 7 });

        expect(store.revision).toBe(7);
        expect(store.acknowledgedSaveRevision).toBe(7);
        expect(store.transact(tx([move('a', 1)])).revision).toBe(8);
    });

    it('does not share state with the input and hands out frozen snapshots', () => {
        const input = sample();
        const store = make(undefined, input);

        input.nodes[0].bounds.x = 999;

        expect(x(store, 'a')).toBe(0);
        expect(Object.isFrozen(store.getSnapshot())).toBe(true);
        expect(Object.isFrozen(store.getSnapshot().nodes[0].bounds)).toBe(true);
    });

    it('rejects a model refused by a notation module', () => {
        const r = createDiagramStore(sample(), { notationModules: [{ id: 'm', validate: () => [{ code: 'notation-error', path: '/nodes/0', message: 'no' }] }] });

        expect(r.ok).toBe(false);
    });
});

describe('commands', () => {
    it('adds a record at the end or at an index', () => {
        const store = make();

        expect(store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('c', 400) }])).status).toBe('committed');
        expect(store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('d', 500), index: 0 }])).status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['d', 'a', 'b', 'c']);
    });

    it('rejects adds with a used ID, a bad index or an invalid record, and changes nothing', () => {
        const store = make();
        const before = store.getSnapshot();

        for (const command of [
            { kind: 'add', collection: 'nodes', record: node('a') },
            { kind: 'add', collection: 'nodes', record: node('z'), index: 9 },
            { kind: 'add', collection: 'nodes', record: node('z'), index: 1.5 },
            { kind: 'add', collection: 'nodes', record: { ...node('z'), bounds: { x: 0, y: 0, width: 0, height: 1 } } },
            { kind: 'add', collection: 'nodes', record: { ...node('z'), layerId: 'ghost' } },
            { kind: 'add', collection: 'layers', record: { id: 'a', pageId: 'page', name: 'dup of a node' } }
        ] as DiagramCommand[]) {
            const r = store.transact(tx([command]));

            expect(r.status).toBe('rejected');
            expect(r.diagnostics.length).toBeGreaterThan(0);
        }

        expect(store.getSnapshot()).toBe(before);
        expect(store.revision).toBe(0);
    });

    it('replaces a record, and rejects replacing a missing one', () => {
        const store = make();

        expect(store.transact(tx([{ kind: 'replace', collection: 'nodes', record: node('a', 55) }])).status).toBe('committed');
        expect(x(store, 'a')).toBe(55);
        expect(store.transact(tx([{ kind: 'replace', collection: 'nodes', record: node('zz') }])).status).toBe('rejected');
    });

    it('updates by merging, removes keys set to undefined and refuses ID changes', () => {
        const store = make();

        store.transact(tx([{ kind: 'update', collection: 'nodes', id: 'a', changes: { data: { t: 1 } } }]));
        expect(store.getRecord('nodes', 'a')!.data).toEqual({ t: 1 });
        expect(store.getRecord('nodes', 'a')!.type).toBe('rectangle');

        store.transact(tx([{ kind: 'update', collection: 'nodes', id: 'a', changes: { data: undefined } }]));
        expect(store.getRecord('nodes', 'a')!.data).toBeUndefined();

        expect(store.transact(tx([{ kind: 'update', collection: 'nodes', id: 'a', changes: { id: 'q' } as never }])).status).toBe('rejected');
        expect(store.transact(tx([{ kind: 'update', collection: 'nodes', id: 'ghost', changes: {} }])).status).toBe('rejected');
        expect(store.transact(tx([{ kind: 'update', collection: 'nodes', id: 'a', changes: { rotation: Infinity } }])).status).toBe('rejected');
    });

    it('keeps referential integrity: a referenced record cannot be removed alone', () => {
        const store = make();
        const r = store.transact(tx([{ kind: 'remove', collection: 'nodes', id: 'a' }]));

        expect(r.status).toBe('rejected');
        expect(r.diagnostics[0].code).toBe('invalid-reference');
        expect(store.getRecord('nodes', 'a')).toBeDefined();
    });

    it('removes a node with its connectors in one batch', () => {
        const store = make();
        const plan = planDiagramRemoval(store.getSnapshot(), ['a']);

        expect(plan.connectorIds).toEqual(['c1']);
        expect(store.transact(tx(plan.commands)).status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['b']);
        expect(store.getOrder('connectors')).toEqual([]);
    });

    it('plans a removal that takes descendants, attached nodes and owned connectors along', () => {
        const model = sample();

        model.nodes.push(node('child', 5, { parentId: 'a' }), node('badge', 5, { attachment: { nodeId: 'a', side: 'top', offset: 0 } }));
        model.connectors.push({ id: 'c2', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'child' }, target: { kind: 'point', point: { x: 1, y: 1 } }, waypoints: [], labels: [] });

        const store = make(undefined, model);
        const plan = planDiagramRemoval(store.getSnapshot(), ['a']);

        expect(plan.nodeIds.sort()).toEqual(['a', 'badge', 'child']);
        expect(plan.connectorIds.sort()).toEqual(['c1', 'c2']);
        expect(store.transact(tx(plan.commands)).status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['b']);
    });

    it('reorders a collection and demands a full permutation', () => {
        const store = make();

        expect(store.transact(tx([{ kind: 'reorder', collection: 'nodes', ids: ['b', 'a'] }])).status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['b', 'a']);

        for (const ids of [['a'], ['a', 'a'], ['a', 'ghost'], ['a', 'b', 'b']]) expect(store.transact(tx([{ kind: 'reorder', collection: 'nodes', ids }])).status).toBe('rejected');
    });

    it('replaces the whole model atomically', () => {
        const store = make();
        const next = sample();

        next.nodes = [node('only')];
        next.connectors = [];

        expect(store.transact(tx([{ kind: 'replace-model', model: next }])).status).toBe('committed');
        expect(store.getOrder('nodes')).toEqual(['only']);
        expect(store.transact(tx([{ kind: 'replace-model', model: { ...next, schemaVersion: 2 } as never }])).status).toBe('rejected');
    });

    it('rejects unknown commands and collections', () => {
        const store = make();

        expect(store.transact(tx([{ kind: 'nope' } as never])).status).toBe('rejected');
        expect(store.transact(tx([{ kind: 'remove', collection: 'things', id: 'a' } as never])).status).toBe('rejected');
        expect(store.transact(tx(null as never)).status).toBe('rejected');
    });

    it('applies all commands or none', () => {
        const store = make();
        const r = store.transact(tx([move('a', 77), { kind: 'update', collection: 'nodes', id: 'b', changes: { rotation: NaN } }]));

        expect(r.status).toBe('rejected');
        expect(x(store, 'a')).toBe(0);
    });

    it('sees earlier commands of the same batch', () => {
        const store = make();
        const r = store.transact(
            tx([
                { kind: 'add', collection: 'nodes', record: node('n') },
                { kind: 'add', collection: 'connectors', record: { ...sample().connectors[0], id: 'c9', target: { kind: 'node', nodeId: 'n' } } }
            ])
        );

        expect(r.status).toBe('committed');
        expect(store.getIncoming('n')).toEqual(['c9']);
    });

    it('shares the records a transaction did not touch', () => {
        const store = make();
        const b = store.getRecord('nodes', 'b');
        const nodes = store.getSnapshot().connectors;

        store.transact(tx([move('a', 9)]));

        expect(store.getRecord('nodes', 'b')).toBe(b);
        expect(store.getSnapshot().connectors).toBe(nodes);
    });
});

describe('results and receipts', () => {
    it('reports noop when nothing authored changes, without advancing the revision', () => {
        const store = make();
        const r = store.transact(tx([move('a', 0)]));

        expect(r.status).toBe('noop');
        expect(store.revision).toBe(0);
        expect(store.historySize).toBe(0);
    });

    it('keeps redo available after a noop', () => {
        const store = make();

        store.transact(tx([move('a', 5)]));
        store.undo('u1');
        store.transact(tx([move('a', 0)]));

        expect(store.canRedo).toBe(true);
    });

    it('answers duplicate for a decided transaction ID, whatever the first outcome', () => {
        const store = make();
        const ok = tx([move('a', 5)]);
        const bad = tx([{ kind: 'remove', collection: 'nodes', id: 'a' }]);
        const noop = tx([move('b', 200)]);

        expect(store.transact(ok).status).toBe('committed');
        expect(store.transact(ok).status).toBe('duplicate');
        expect(store.transact(bad).status).toBe('rejected');
        expect(store.transact(bad).status).toBe('duplicate');
        expect(store.transact(noop).status).toBe('noop');
        expect(store.transact(noop).status).toBe('duplicate');
        expect(store.revision).toBe(1);
    });

    it('answers stale for a base revision that is not current, without using up the ID', () => {
        const store = make();
        const t = tx([move('a', 5)], { baseRevision: 3 });

        expect(store.transact(t).status).toBe('stale');
        expect(store.transact({ ...t, baseRevision: 0 }).status).toBe('committed');
    });

    it('rejects malformed transactions without using a receipt', () => {
        const store = make();

        expect(store.transact({ id: '', origin: { kind: 'api' }, commands: [] }).status).toBe('rejected');
        expect(store.transact({ id: 'k', origin: { kind: 'robot' } as never, commands: [] }).status).toBe('rejected');
        expect(store.transact(null as never).status).toBe('rejected');
        expect(store.transact({ id: 'k', origin: { kind: 'api' }, commands: [move('a', 3)] }).status).toBe('committed');
    });

    it('forgets the oldest receipts first when receiptLimit is reached', () => {
        const store = make({ receiptLimit: 2 });
        const first = tx([move('a', 1)]);

        store.transact(first);
        store.transact(tx([move('a', 2)]));
        expect(store.transact(first).status).toBe('duplicate');

        store.transact(tx([move('a', 3)]));

        // The expired ID is evaluated normally again, so it applies a second time.
        expect(store.transact(first).status).toBe('committed');
        expect(x(store, 'a')).toBe(1);
    });

    it('does not renew a receipt by reading it', () => {
        const store = make({ receiptLimit: 2 });
        const first = tx([move('a', 1)]);

        store.transact(first);
        store.transact(tx([move('a', 2)]));
        store.transact(first);
        store.transact(tx([move('a', 3)]));

        expect(store.transact(first).status).toBe('committed');
    });

    it('keeps every receipt with receiptLimit lifetime', () => {
        const store = make({ receiptLimit: 'lifetime' });
        const first = tx([move('a', 1)]);

        store.transact(first);

        for (let i = 0; i < 5000; i++) store.transact(tx([move('a', i + 2)]));

        expect(store.transact(first).status).toBe('duplicate');
    });
});

describe('patches and commits', () => {
    it('emits record, order and metadata patches in a commit', () => {
        const store = make();
        const commits: DiagramCommit[] = [];

        store.subscribeCommits((c) => commits.push(c));
        store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('c', 300), index: 0 }, move('b', 250), { kind: 'remove', collection: 'connectors', id: 'c1' }]));

        const [commit] = commits;

        expect(commit).toMatchObject({ revision: 1, baseRevision: 0, origin: { kind: 'api' } });
        expect(commit.model).toBe(store.getSnapshot());

        const kinds = commit.patches.map((p) => (p.kind === 'record' ? `record:${p.collection}:${p.id}:${p.before ? 'b' : '-'}${p.after ? 'a' : '-'}` : `${p.kind}`));

        expect(kinds).toEqual(expect.arrayContaining(['record:nodes:c:-a', 'record:nodes:b:ba', 'record:connectors:c1:b-', 'order']));
        expect(commit.patches.find((p) => p.kind === 'order' && p.collection === 'nodes')).toMatchObject({ before: ['a', 'b'], after: ['c', 'a', 'b'] });
    });

    it('emits a metadata patch when the model data changes', () => {
        const store = make();
        const commits: DiagramCommit[] = [];

        store.subscribeCommits((c) => commits.push(c));
        store.transact(tx([{ kind: 'replace-model', model: { ...sample(), data: { title: 'x' } } }]));

        expect(commits[0].patches).toEqual([expect.objectContaining({ kind: 'metadata', after: expect.objectContaining({ data: { title: 'x' } }) })]);
    });

    it('freezes commits, patches and the origin', () => {
        const store = make();
        let commit!: DiagramCommit;

        store.subscribeCommits((c) => (commit = c));
        store.transact({ id: 'f', origin: { kind: 'user', actorId: 'me' }, commands: [move('a', 4)] });

        expect(Object.isFrozen(commit)).toBe(true);
        expect(Object.isFrozen(commit.patches)).toBe(true);
        expect(Object.isFrozen(commit.origin)).toBe(true);
        expect(commit.origin).toEqual({ kind: 'user', actorId: 'me' });
    });
});

describe('history', () => {
    it('undoes and redoes one transaction as one unit', () => {
        const store = make();

        store.transact(tx([move('a', 10), move('b', 20)]));

        expect(store.historySize).toBe(1);
        expect(store.undo('u').status).toBe('committed');
        expect([x(store, 'a'), x(store, 'b')]).toEqual([0, 200]);
        expect(store.canRedo).toBe(true);
        expect(store.redo('r').status).toBe('committed');
        expect([x(store, 'a'), x(store, 'b')]).toEqual([10, 20]);
    });

    it('advances the revision on undo and redo and labels the origin', () => {
        const store = make();
        const origins: string[] = [];

        store.transact(tx([move('a', 10)]));
        store.subscribeCommits((c) => origins.push(c.origin.kind));
        store.undo('u');
        store.redo('r');

        expect(store.revision).toBe(3);
        expect(origins).toEqual(['undo', 'redo']);
    });

    it('restores records by reference, so undo returns to the saved content', () => {
        const store = make();
        const original = store.getRecord('nodes', 'a');

        store.transact(tx([move('a', 10)]));
        store.undo('u');

        expect(store.getRecord('nodes', 'a')).toBe(original);
        expect(store.isDirty).toBe(false);
    });

    it('restores the position of a removed record and undoes adds', () => {
        const store = make();

        store.transact(
            tx([
                { kind: 'remove', collection: 'connectors', id: 'c1' },
                { kind: 'remove', collection: 'nodes', id: 'a' }
            ])
        );
        store.undo('u1');
        expect(store.getOrder('nodes')).toEqual(['a', 'b']);
        expect(store.getOrder('connectors')).toEqual(['c1']);

        store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('n'), index: 0 }]));
        store.undo('u2');
        expect(store.getOrder('nodes')).toEqual(['a', 'b']);
        expect(store.getRecord('nodes', 'n')).toBeUndefined();
    });

    it('undoes a reorder and a model replacement', () => {
        const store = make();

        store.transact(tx([{ kind: 'reorder', collection: 'nodes', ids: ['b', 'a'] }]));
        store.undo('u1');
        expect(store.getOrder('nodes')).toEqual(['a', 'b']);

        store.transact(tx([{ kind: 'replace-model', model: { ...sample(), data: { v: 2 }, nodes: [node('q')], connectors: [] } }]));
        store.undo('u2');
        expect(store.getOrder('nodes')).toEqual(['a', 'b']);
        expect(store.getSnapshot().data).toBeUndefined();
    });

    it('clears redo when a new edit commits', () => {
        const store = make();

        store.transact(tx([move('a', 10)]));
        store.undo('u');
        store.transact(tx([move('a', 30)]));

        expect(store.canRedo).toBe(false);
        expect(store.redo('r').status).toBe('rejected');
    });

    it('discards the oldest entries at historyLimit', () => {
        const store = make({ historyLimit: 2 });

        for (let i = 1; i <= 4; i++) store.transact(tx([move('a', i)]));

        expect(store.historySize).toBe(2);
        store.undo('u1');
        store.undo('u2');
        expect(x(store, 'a')).toBe(2);
        expect(store.canUndo).toBe(false);
        expect(store.undo('u3').status).toBe('rejected');
    });

    it('keeps no entries with historyLimit 0', () => {
        const store = make({ historyLimit: 0 });

        store.transact(tx([move('a', 1)]));

        expect(store.historySize).toBe(0);
        expect(store.canUndo).toBe(false);
    });

    it('does not record rejected, stale, duplicate or cancelled attempts', () => {
        const store = make({ beforeTransaction: (p) => p.id !== 'veto' });
        const ok = tx([move('a', 1)]);

        store.transact(ok);
        store.transact(ok);
        store.transact(tx([move('a', 2)], { baseRevision: 99 }));
        store.transact(tx([{ kind: 'remove', collection: 'nodes', id: 'a' }]));
        store.transact({ id: 'veto', origin: { kind: 'api' }, commands: [move('a', 3)] });

        expect(store.historySize).toBe(1);
    });

    it('inspects the patches a replay would apply without replaying', () => {
        const store = make();

        store.transact(tx([move('a', 10)]));

        const undo = store.inspectHistory('undo');

        expect(undo).toEqual([expect.objectContaining({ kind: 'record', id: 'a', after: expect.objectContaining({ bounds: expect.objectContaining({ x: 0 }) }) })]);
        expect(store.inspectHistory('redo')).toEqual([]);
        expect(x(store, 'a')).toBe(10);
    });

    it('requires a unique ID for undo and redo', () => {
        const store = make();

        store.transact(tx([move('a', 10)]));
        store.undo('same');

        expect(store.redo('same').status).toBe('duplicate');
    });
});

describe('controlled mode', () => {
    it('holds a proposal until the host acknowledges it', () => {
        const store = make({ mode: 'controlled' });
        const proposals: string[] = [];

        store.subscribeProposals((p) => proposals.push(p.id));

        const r = store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });

        expect(r.status).toBe('pending');
        expect(proposals).toEqual(['p1']);
        expect(x(store, 'a')).toBe(0);
        expect(store.revision).toBe(0);
        expect(store.pendingProposal).toMatchObject({ id: 'p1', baseRevision: 0 });
        expect(store.pendingProposal!.model.nodes[0].bounds.x).toBe(50);
        expect(store.historySize).toBe(0);

        const ack = store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 0, revision: 1 });

        expect(ack.status).toBe('committed');
        expect(x(store, 'a')).toBe(50);
        expect(store.revision).toBe(1);
        expect(store.pendingProposal).toBeUndefined();
        expect(store.historySize).toBe(1);
    });

    it('refuses a second transaction while a proposal is pending', () => {
        const store = make({ mode: 'controlled' });

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });

        const r = store.transact(tx([move('b', 5)]));

        expect(r.status).toBe('rejected');
        expect(r.diagnostics[0].code).toBe('busy');
        expect(store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [] }).status).toBe('duplicate');
        expect(store.canUndo).toBe(false);
    });

    it('rejects a proposal at the host without committing or recording history', () => {
        const store = make({ mode: 'controlled' });

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });

        expect(store.acknowledge({ transactionId: 'p1', status: 'rejected', baseRevision: 0 }).status).toBe('rejected');
        expect(store.pendingProposal).toBeUndefined();
        expect(x(store, 'a')).toBe(0);
        expect(store.historySize).toBe(0);
    });

    it('answers stale to a mismatched acknowledgement and leaves the proposal pending', () => {
        const store = make({ mode: 'controlled' });

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });

        expect(store.acknowledge({ transactionId: 'other', status: 'accepted', baseRevision: 0, revision: 1 }).status).toBe('stale');
        expect(store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 5, revision: 6 }).status).toBe('stale');
        expect(store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 0, revision: 9 }).status).toBe('stale');
        expect(store.pendingProposal?.id).toBe('p1');
    });

    it('answers duplicate to a repeated acknowledgement and never applies twice', () => {
        const store = make({ mode: 'controlled' });
        const ack = { transactionId: 'p1', status: 'accepted' as const, baseRevision: 0, revision: 1 };

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });
        store.acknowledge(ack);

        expect(store.acknowledge(ack).status).toBe('duplicate');
        expect(store.revision).toBe(1);
    });

    it('cancels the pending proposal', () => {
        const store = make({ mode: 'controlled' });

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });

        expect(store.cancelProposal('nope').status).toBe('stale');
        expect(store.cancelProposal('p1').status).toBe('cancelled');
        expect(store.pendingProposal).toBeUndefined();
        expect(store.cancelProposal('p1').status).toBe('duplicate');
        expect(store.transact(tx([move('a', 1)])).status).toBe('pending');
    });

    it('turns undo and redo into proposals whose history effect applies on acceptance', () => {
        const store = make({ mode: 'controlled' });

        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });
        store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 0, revision: 1 });

        expect(store.undo('u1').status).toBe('pending');
        expect(store.canUndo).toBe(false);
        expect(store.historySize).toBe(1);
        store.acknowledge({ transactionId: 'u1', status: 'rejected', baseRevision: 1 });
        expect(store.historySize).toBe(1);
        expect(x(store, 'a')).toBe(50);

        store.undo('u2');
        store.acknowledge({ transactionId: 'u2', status: 'accepted', baseRevision: 1, revision: 2 });
        expect(x(store, 'a')).toBe(0);
        expect(store.canRedo).toBe(true);
        expect(store.historySize).toBe(0);
    });

    it('only takes acknowledgements and synchronization in controlled mode', () => {
        const store = make();

        expect(store.acknowledge({ transactionId: 'p', status: 'accepted', baseRevision: 0, revision: 1 }).diagnostics[0].code).toBe('ownership-mode');
        expect(store.synchronize(sample(), 4, 's').diagnostics[0].code).toBe('ownership-mode');
    });

    describe('synchronize', () => {
        it('installs a newer snapshot, clears history and finalizes the pending proposal as stale', () => {
            const store = make({ mode: 'controlled' });
            const commits: DiagramCommit[] = [];

            store.transact({ id: 'p0', origin: { kind: 'user' }, commands: [move('b', 1)] });
            store.acknowledge({ transactionId: 'p0', status: 'accepted', baseRevision: 0, revision: 1 });
            store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 50)] });
            store.subscribeCommits((c) => commits.push(c));

            const remote = sample();

            remote.nodes[1].bounds.x = 321;

            expect(store.synchronize(remote, 5, 's1').status).toBe('committed');
            expect(store.revision).toBe(5);
            expect(x(store, 'b')).toBe(321);
            expect(store.pendingProposal).toBeUndefined();
            expect(store.historySize).toBe(0);
            expect(store.canRedo).toBe(false);
            expect(commits).toHaveLength(1);
            expect(commits[0]).toMatchObject({ revision: 5, baseRevision: 1, origin: { kind: 'remote' } });
            // The old pending proposal is decided, so its remembered ID is a duplicate.
            expect(store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 1, revision: 2 }).status).toBe('duplicate');
        });

        it('treats an equal snapshot at the current revision as a noop and a different one as stale', () => {
            const store = make({ mode: 'controlled' });

            expect(store.synchronize(sample(), 0, 's1').status).toBe('noop');

            const other = sample();

            other.nodes[0].bounds.x = 9;

            expect(store.synchronize(other, 0, 's2').status).toBe('stale');
            expect(store.synchronize(other, -1, 's3').status).toBe('rejected');
        });

        it('treats an older snapshot as stale', () => {
            const store = make({ mode: 'controlled', revision: 4 });

            expect(store.synchronize(sample(), 2, 's1').status).toBe('stale');
        });

        it('rejects an invalid snapshot and the ID of the pending proposal', () => {
            const store = make({ mode: 'controlled' });
            const bad = sample();

            bad.nodes[0].bounds.width = 0;

            expect(store.synchronize(bad, 3, 's1').status).toBe('rejected');
            expect(store.revision).toBe(0);

            store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 5)] });

            expect(store.synchronize(sample(), 3, 'p1').status).toBe('rejected');
            expect(store.pendingProposal?.id).toBe('p1');
        });

        it('keeps unchanged records by reference and notifies only changed entities', () => {
            const store = make({ mode: 'controlled' });
            const a = store.getRecord('nodes', 'a');
            const seen: string[] = [];
            const remote = sample();

            remote.nodes[1].bounds.x = 1;
            store.subscribeEntity('a', () => seen.push('a'));
            store.subscribeEntity('b', () => seen.push('b'));
            store.synchronize(remote, 2, 's');

            expect(store.getRecord('nodes', 'a')).toBe(a);
            expect(seen).toEqual(['b']);
        });

        it('ends an active preview', () => {
            const store = make({ mode: 'controlled' });
            const events: unknown[] = [];

            store.beginPreview('tok', 'a', { bounds: { x: 1, y: 1, width: 10, height: 10 }, rotation: 0 });
            store.subscribePreviews((e) => events.push(e.value));
            store.synchronize(sample(), 2, 's');

            expect(store.activePreviewId).toBeUndefined();
            expect(events).toEqual([null]);
        });
    });
});

describe('beforeTransaction', () => {
    it('cancels a transaction when it returns false', () => {
        const store = make({ beforeTransaction: () => false });
        const r = store.transact(tx([move('a', 5)]));

        expect(r.status).toBe('cancelled');
        expect(x(store, 'a')).toBe(0);
        expect(store.revision).toBe(0);
    });

    it('rejects a transaction when it throws', () => {
        const store = make({
            beforeTransaction: () => {
                throw new Error('boom');
            }
        });
        const r = store.transact(tx([move('a', 5)]));

        expect(r.status).toBe('rejected');
        expect(r.diagnostics[0].code).toBe('proposal-rejected');
        expect(JSON.stringify(r)).not.toContain('boom');
    });

    it('receives the proposal and may let it pass', () => {
        const seen: string[] = [];
        const store = make({ beforeTransaction: (p) => void seen.push(`${p.id}:${p.baseRevision}:${p.patches.length}`) });

        store.transact({ id: 'x1', origin: { kind: 'api' }, commands: [move('a', 5)] });

        expect(seen).toEqual(['x1:0:1']);
        expect(x(store, 'a')).toBe(5);
    });

    it('rejects writes made from inside the hook', () => {
        let inner: string | undefined;
        const store: DiagramStore = make({
            beforeTransaction: () => {
                inner = store.transact(tx([move('b', 1)])).status;
            }
        });

        store.transact(tx([move('a', 5)]));

        expect(inner).toBe('rejected');
        expect(x(store, 'b')).toBe(200);
    });

    it('also vets undo and redo', () => {
        let allow = true;
        const store = make({ beforeTransaction: () => allow });

        store.transact(tx([move('a', 5)]));
        allow = false;

        expect(store.undo('u').status).toBe('cancelled');
        expect(x(store, 'a')).toBe(5);
    });
});

describe('observers', () => {
    it('isolates failing observers and reports them', () => {
        const errors: unknown[] = [];
        const store = make({ onObserverError: (e) => errors.push(e) });
        const seen = vi.fn();

        store.subscribeCommits(() => {
            throw new Error('one');
        });
        store.subscribeCommits(seen);
        store.subscribeTransactions(() => {
            throw new Error('two');
        });

        expect(store.transact(tx([move('a', 5)])).status).toBe('committed');
        expect(seen).toHaveBeenCalledTimes(1);
        expect(errors).toHaveLength(2);
        expect(x(store, 'a')).toBe(5);
    });

    it('survives an error handler that throws as well', () => {
        const store = make({
            onObserverError: () => {
                throw new Error('handler');
            }
        });

        store.subscribeCommits(() => {
            throw new Error('one');
        });

        expect(store.transact(tx([move('a', 5)])).status).toBe('committed');
    });

    it('swallows observer errors when there is no handler', () => {
        const store = make();

        store.subscribeCommits(() => {
            throw new Error('one');
        });

        expect(store.transact(tx([move('a', 5)])).status).toBe('committed');
    });

    it('tells entity subscribers the new record, or undefined after removal', () => {
        const store = make();
        const seen: (number | undefined)[] = [];
        const off = store.subscribeEntity('a', (r) => seen.push((r as DiagramNodeRecord | undefined)?.bounds.x));

        store.transact(tx([move('a', 5)]));
        store.transact(tx([move('b', 5)]));
        store.transact(tx(planDiagramRemoval(store.getSnapshot(), ['a']).commands));
        off();
        store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('a', 9) }]));

        expect(seen).toEqual([5, undefined]);
    });

    it('reports every outcome, pending ones included, to transaction observers', () => {
        const store = make({ mode: 'controlled' });
        const statuses: string[] = [];

        store.subscribeTransactions((r) => statuses.push(r.status));
        store.transact({ id: 'p1', origin: { kind: 'user' }, commands: [move('a', 5)] });
        store.acknowledge({ transactionId: 'p1', status: 'accepted', baseRevision: 0, revision: 1 });

        expect(statuses).toEqual(['pending', 'committed']);
    });

    it('stops notifying after unsubscribe and allows observers to write', () => {
        const store = make();
        const seen = vi.fn();
        const off = store.subscribeCommits(seen);

        store.subscribeCommits((c) => {
            if (c.revision === 1) store.transact(tx([move('b', 1)]));
        });
        store.transact(tx([move('a', 5)]));
        off();
        store.transact(tx([move('a', 6)]));

        expect(seen).toHaveBeenCalledTimes(2);
        expect(x(store, 'b')).toBe(1);
    });
});

describe('queries', () => {
    it('finds entities, records and orders', () => {
        const store = make();

        expect(store.getEntity('a')).toBe(store.getRecord('nodes', 'a'));
        expect(store.getEntity('c1')).toBe(store.getRecord('connectors', 'c1'));
        expect(store.getEntity('layer')).toBeDefined();
        expect(store.getEntity('page')).toBeDefined();
        expect(store.getEntity('ghost')).toBeUndefined();
        expect(store.getRecord('layers', 'a')).toBeUndefined();
        expect(store.getOrder('pages')).toEqual(['page']);
        expect(store.getOrder('connectors')).toEqual(['c1']);
    });

    it('indexes incoming and outgoing connectors and keeps them current', () => {
        const store = make();

        expect(store.getOutgoing('a')).toEqual(['c1']);
        expect(store.getIncoming('b')).toEqual(['c1']);
        expect(store.getIncoming('a')).toEqual([]);

        store.transact(tx([{ kind: 'add', collection: 'connectors', record: { ...sample().connectors[0], id: 'c2', source: { kind: 'node', nodeId: 'b' }, target: { kind: 'node', nodeId: 'a' } } }]));

        expect(store.getIncoming('a')).toEqual(['c2']);
        expect(store.getOutgoing('b')).toEqual(['c2']);
    });
});

describe('previews', () => {
    const value = { bounds: { x: 5, y: 6, width: 70, height: 30 }, rotation: 10 };

    it('keeps a preview apart from the model and tells subscribers', () => {
        const store = make();
        const events: unknown[] = [];

        store.subscribePreviews((e) => events.push(e));

        const r = store.beginPreview('tok', 'a', value);

        expect(r.status).toBe('pending');
        expect(store.activePreviewId).toBe('tok');
        expect(store.getPreview('a')).toEqual(value);
        expect(store.getPreview('b')).toBeUndefined();
        expect(x(store, 'a')).toBe(0);
        expect(store.revision).toBe(0);

        expect(store.updatePreview('tok', { ...value, rotation: 20 }).ok).toBe(true);
        expect(store.cancelPreview('tok')).toBe(true);
        expect(store.getPreview('a')).toBeUndefined();
        expect(events).toEqual([
            { nodeId: 'a', value },
            { nodeId: 'a', value: { ...value, rotation: 20 } },
            { nodeId: 'a', value: null }
        ]);
    });

    it('is owned by its token', () => {
        const store = make();

        store.beginPreview('tok', 'a', value);

        expect(store.updatePreview('other', value).ok).toBe(false);
        expect(store.cancelPreview('other')).toBe(false);
        expect(store.finishPreview('other', 'f').status).toBe('rejected');
        expect(store.beginPreview('second', 'b', value).status).toBe('rejected');
        expect(store.activePreviewId).toBe('tok');
        expect(store.cancelPreview()).toBe(true);
        expect(store.cancelPreview()).toBe(false);
    });

    it('rejects a preview for a missing node or bad geometry', () => {
        const store = make();

        expect(store.beginPreview('t', 'ghost', value).status).toBe('rejected');
        expect(store.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 0, height: 1 }, rotation: 0 }).status).toBe('rejected');
        expect(store.beginPreview('t', 'a', { bounds: { x: NaN, y: 0, width: 1, height: 1 }, rotation: 0 }).status).toBe('rejected');
        expect(store.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: Infinity }).status).toBe('rejected');
        expect(store.beginPreview('', 'a', value).status).toBe('rejected');
        store.beginPreview('t', 'a', value);
        expect(store.updatePreview('t', { bounds: { x: 0, y: 0, width: -1, height: 1 }, rotation: 0 }).ok).toBe(false);
        expect(store.getPreview('a')).toEqual(value);
    });

    it('commits as one undoable update of bounds and rotation', () => {
        const store = make();

        store.beginPreview('tok', 'a', value);

        const r = store.commitPreview('tok', 'f1');

        expect(r.status).toBe('committed');
        expect(store.activePreviewId).toBeUndefined();
        expect(store.getRecord('nodes', 'a')).toMatchObject({ bounds: value.bounds, rotation: 10 });
        expect(store.historySize).toBe(1);
        store.undo('u');
        expect(x(store, 'a')).toBe(0);
    });

    it('commits nothing when the preview equals the node', () => {
        const store = make();

        store.beginPreview('tok', 'a', { bounds: { x: 0, y: 0, width: 100, height: 50 }, rotation: 0 });

        expect(store.finishPreview('tok', 'f1').status).toBe('noop');
        expect(store.activePreviewId).toBeUndefined();
    });

    it('is blocked by a pending proposal and ends when its node is removed', () => {
        const controlled = make({ mode: 'controlled' });

        controlled.transact({ id: 'p', origin: { kind: 'user' }, commands: [move('a', 5)] });

        expect(controlled.beginPreview('t', 'b', value).diagnostics[0].code).toBe('busy');

        const store = make();

        store.beginPreview('t', 'a', value);
        store.transact(tx(planDiagramRemoval(store.getSnapshot(), ['a']).commands));

        expect(store.activePreviewId).toBeUndefined();
    });
});

describe('saving', () => {
    it('tracks dirty state against the acknowledged content, not the revision', () => {
        const store = make();

        store.transact(tx([move('a', 5)]));
        expect(store.isDirty).toBe(true);

        const cp = store.createSaveCheckpoint();

        expect(cp.revision).toBe(1);
        expect(cp.model).toBe(store.getSnapshot());
        expect(store.acknowledgeSave(cp)).toBe(true);
        expect(store.isDirty).toBe(false);
        expect(store.acknowledgedSaveRevision).toBe(1);

        store.transact(tx([move('a', 6)]));
        store.undo('u');

        // The content is the saved content again, although the revision moved on.
        expect(store.isDirty).toBe(false);
        expect(store.revision).toBe(3);
    });

    it('does not mark newer edits as saved', () => {
        const store = make();

        store.transact(tx([move('a', 5)]));

        const cp = store.createSaveCheckpoint();

        store.transact(tx([move('a', 6)]));

        expect(store.acknowledgeSave(cp)).toBe(true);
        expect(store.isDirty).toBe(true);
    });

    it('refuses foreign, forged and older checkpoints', () => {
        const store = make();
        const other = make();

        store.transact(tx([move('a', 5)]));

        const older = store.createSaveCheckpoint();

        store.transact(tx([move('a', 6)]));

        const newer = store.createSaveCheckpoint();

        expect(store.acknowledgeSave(other.createSaveCheckpoint())).toBe(false);
        expect(store.acknowledgeSave({ revision: 2, model: store.getSnapshot() })).toBe(false);
        expect(store.acknowledgeSave(newer)).toBe(true);
        expect(store.acknowledgeSave(older)).toBe(false);
        expect(store.acknowledgedSaveRevision).toBe(2);
    });

    it('starts dirty after an edit and clean at the initial content', () => {
        const store = make();

        store.transact(tx([move('a', 5)]));
        store.undo('u');

        expect(store.isDirty).toBe(false);
    });
});

describe('notation modules', () => {
    it('validate every candidate and reject the transaction with their diagnostics', () => {
        const store = make({
            notationModules: [
                {
                    id: 'limit',
                    validate: (m) => (m.nodes.length > 2 ? [{ code: 'notation-error', path: '/nodes', message: 'At most two nodes.' }] : [])
                }
            ]
        });

        expect(store.hasNotationModule('limit')).toBe(true);
        expect(store.hasNotationModule('other')).toBe(false);

        const r = store.transact(tx([{ kind: 'add', collection: 'nodes', record: node('c') }]));

        expect(r.status).toBe('rejected');
        expect(r.diagnostics[0]).toMatchObject({ code: 'notation-error', path: '/nodes' });
        expect(store.getOrder('nodes')).toEqual(['a', 'b']);
    });

    it('reports a throwing module as a diagnostic', () => {
        const r = createDiagramStore(sample(), {
            notationModules: [
                {
                    id: 'bad',
                    validate: () => {
                        throw new Error('boom');
                    }
                }
            ]
        });

        expect(r.ok).toBe(false);
        expect(JSON.stringify(r)).not.toContain('boom');

        const later = make({
            notationModules: [
                {
                    id: 'flaky',
                    validate: (m) => {
                        if (m.nodes.length > 2) throw new Error('boom');
                        return [];
                    }
                }
            ]
        });

        expect(later.transact(tx([{ kind: 'add', collection: 'nodes', record: node('c') }])).diagnostics[0].code).toBe('notation-error');
    });

    it('also vets a synchronized snapshot', () => {
        const store = make({ mode: 'controlled', notationModules: [{ id: 'm', validate: (m) => (m.nodes.length > 2 ? [{ code: 'notation-error', path: '', message: 'no' }] : []) }] });
        const remote = sample();

        remote.nodes.push(node('c'));

        expect(store.synchronize(remote, 3, 's').status).toBe('rejected');
    });
});

describe('validateCommands', () => {
    it('reports what a transaction would report, with no effect', () => {
        const store = make();

        expect(store.validateCommands([move('a', 5)])).toEqual([]);
        expect(store.validateCommands([{ kind: 'remove', collection: 'nodes', id: 'a' }])[0].code).toBe('invalid-reference');
        expect(store.validateCommands([{ kind: 'bogus' } as never])[0].code).toBe('invalid-command');
        expect(x(store, 'a')).toBe(0);
        expect(store.revision).toBe(0);
    });
});

describe('dispose', () => {
    it('refuses writes, stops observers and keeps reads working', () => {
        const store = make();
        const seen = vi.fn();

        store.subscribeCommits(seen);
        store.dispose();

        expect(store.transact(tx([move('a', 5)])).diagnostics[0].code).toBe('disposed');
        expect(store.undo('u').status).toBe('rejected');
        expect(store.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0 }).status).toBe('rejected');
        expect(store.createSaveCheckpoint()).toBeDefined();
        expect(store.acknowledgeSave(store.createSaveCheckpoint())).toBe(false);
        expect(store.subscribeCommits(seen)).toBeTypeOf('function');
        expect(seen).not.toHaveBeenCalled();
        expect(x(store, 'a')).toBe(0);
        expect(store.canUndo).toBe(false);

        store.dispose();
    });

    it('drops a pending proposal and an active preview', () => {
        const store = make({ mode: 'controlled' });

        store.beginPreview('t', 'a', { bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0 });
        store.cancelPreview();
        store.transact({ id: 'p', origin: { kind: 'user' }, commands: [move('a', 5)] });
        store.dispose();

        expect(store.pendingProposal).toBeUndefined();
        expect(store.acknowledge({ transactionId: 'p', status: 'accepted', baseRevision: 0, revision: 1 }).status).toBe('rejected');
    });
});
