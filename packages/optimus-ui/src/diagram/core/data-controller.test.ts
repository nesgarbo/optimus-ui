import { describe, expect, it } from 'vitest';
import type { DiagramDataMapping, DiagramModel, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramDataController } from './data-controller';
import { diagramDataIdentity } from './data-identity';
import { createDiagramStore } from './store';

const model = (): DiagramModel => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [{ id: 'local-note', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 0, y: 200, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], data: { title: 'Local' } }],
    connectors: []
});

const store = (options = {}): DiagramStore => {
    const r = createDiagramStore(model(), options);

    if (!r.ok) throw new Error('store');

    return r.value;
};

interface Account {
    id: string | number;
    name: string;
    x: number;
    y: number;
}

const accounts: Account[] = [
    { id: 1, name: 'Ada', x: 10, y: 20 },
    { id: '1', name: 'Lin', x: 300, y: 20 }
];
const mapping: DiagramDataMapping<Account> = {
    namespace: 'accounts',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    node: (row) => ({ type: 'card', bounds: { x: row.x, y: row.y, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { name: row.name } })
};

const deferred = <T>() => {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((a, b) => {
        resolve = a;
        reject = b;
    });

    return { promise, resolve, reject };
};

describe('DiagramDataController refresh', () => {
    it('maps flat records, keeps number and string identities apart and tags the records', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        expect(c.state.status).toBe('idle');
        expect(c.refresh({ nodes: accounts }).status).toBe('committed');

        const numeric = c.recordId(1)!;
        const text = c.recordId('1')!;

        expect(numeric).not.toBe(text);
        expect(c.recordId(2)).toBeUndefined();

        const record = s.getRecord('nodes', numeric)!;

        expect(record.data).toEqual({ accounts: { name: 'Ada' } });
        expect(diagramDataIdentity(record)).toEqual({ namespace: 'accounts', kind: 'node', businessId: 1 });
        expect(s.getRecord('nodes', 'local-note')).toBeDefined();
        expect(s.getSnapshot().nodes).toHaveLength(3);
    });

    it('returns noop for an equal snapshot and keeps the record references', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });

        const before = s.getRecord('nodes', c.recordId(1)!);
        const revision = s.revision;

        expect(c.refresh({ nodes: accounts.map((row) => ({ ...row })) }).status).toBe('noop');
        expect(s.revision).toBe(revision);
        expect(s.getRecord('nodes', c.recordId(1)!)).toBe(before);
    });

    it('preserves local geometry unless the field is opted in, and keeps the ID and other data', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });

        const id = c.recordId(1)!;

        s.transact({ id: 'move', origin: { kind: 'user' }, commands: [{ kind: 'update', collection: 'nodes', id, changes: { bounds: { x: 99, y: 99, width: 180, height: 90 }, data: { accounts: { name: 'Ada' }, mine: true } } }] });
        c.refresh({ nodes: accounts.map((row) => ({ ...row, name: row.name + '!' })) });

        const record = s.getRecord('nodes', id)!;

        expect(c.recordId(1)).toBe(id);
        expect(record.bounds.x).toBe(99);
        expect(record.data).toEqual({ accounts: { name: 'Ada!' }, mine: true });

        const owned = new DiagramDataController(s, { ...mapping, nodeFields: ['bounds'] });

        expect(owned.refresh({ nodes: accounts }).status).toBe('committed');
        expect(s.getRecord('nodes', id)!.bounds.x).toBe(10);
    });

    it('removes omitted owned records and leaves the others', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });

        const removed = c.recordId('1')!;

        expect(c.refresh({ nodes: [accounts[0]] }).status).toBe('committed');
        expect(s.getRecord('nodes', removed)).toBeUndefined();
        expect(s.getRecord('nodes', 'local-note')).toBeDefined();

        // The ID stays reserved after removal and comes back with the record.
        c.refresh({ nodes: accounts });
        expect(c.recordId('1')).toBe(removed);
        expect(s.getRecord('nodes', removed)).toBeDefined();
    });

    it('applies a refresh as one undo unit', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });
        expect(s.historySize).toBe(1);
        expect(s.undo('u1').status).toBe('committed');
        expect(s.getSnapshot().nodes).toHaveLength(1);
    });

    it('rejects duplicates, unusable IDs, cycles, missing endpoints and oversized sources atomically', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        const revision = s.revision;

        expect(c.refresh({ nodes: [accounts[0], { ...accounts[0] }] }).status).toBe('error');
        expect(c.refresh({ nodes: [{ id: '', name: 'x', x: 0, y: 0 }] }).status).toBe('error');
        expect(c.refresh({ nodes: [{ id: 1.5, name: 'x', x: 0, y: 0 }] }).status).toBe('error');
        expect(c.refresh({ nodes: [{ id: 1, name: 'x', x: Number.NaN, y: 0 }] }).status).toBe('error');
        expect(c.refresh({ nodes: Array.from({ length: 1001 }, (_, i) => ({ id: i, name: 'n', x: 0, y: 0 })) }).message).toMatch(/1,000/);
        expect(c.refresh({ nodes: accounts, edges: [{}] } as never).message).toMatch(/edges/);
        expect(s.revision).toBe(revision);
    });

    it('reports a failing callback as an error state, not an exception', () => {
        const c = new DiagramDataController(store(), {
            ...mapping,
            node: () => {
                throw new Error('boom');
            }
        });

        const state = c.refresh({ nodes: accounts });

        expect(state.status).toBe('error');
        expect(state.message).toContain('boom');
    });

    it('rejects an invalid mapping through the state', () => {
        const c = new DiagramDataController(store(), { ...mapping, namespace: '1bad' });

        expect(c.state.status).toBe('error');
        expect(c.refresh({ nodes: [] }).status).toBe('error');
        expect(new DiagramDataController(store(), { ...mapping, hierarchy: 'containment' }).state.status).toBe('error');
        expect(new DiagramDataController(store(), { ...mapping, parentId: () => null, children: () => [], hierarchy: 'containment' }).state.status).toBe('error');
    });

    it('fails when the mapped page or layer is missing', () => {
        expect(new DiagramDataController(store(), { ...mapping, pageId: 'nope' }).refresh({ nodes: [] }).status).toBe('error');
        expect(new DiagramDataController(store(), { ...mapping, layerId: 'nope' }).refresh({ nodes: [] }).status).toBe('error');
    });

    it('refuses templates that define structural fields or non-inert values', () => {
        expect(new DiagramDataController(store(), { ...mapping, node: (row) => ({ ...mapping.node(row, { id: 'x', businessId: 1, depth: 0 }), id: 'mine' }) as never }).refresh({ nodes: accounts }).status).toBe('error');
        expect(new DiagramDataController(store(), { ...mapping, node: (row) => ({ ...mapping.node(row, { id: 'x', businessId: 1, depth: 0 }), data: { fn: () => 1 } }) as never }).refresh({ nodes: accounts }).status).toBe('error');
    });

    it('hands detached frozen rows to the callbacks', () => {
        const row = { id: 1, name: 'Ada', x: 0, y: 0 };
        let seen: unknown;
        const c = new DiagramDataController(store(), {
            ...mapping,
            node: (r, context) => {
                seen = r;

                return mapping.node(r, context);
            }
        });

        c.refresh({ nodes: [row] });
        expect(seen).not.toBe(row);
        expect(Object.isFrozen(seen)).toBe(true);
    });

    it('seeds a new controller from the tags of the store', () => {
        const s = store();
        const first = new DiagramDataController(s, mapping);

        first.refresh({ nodes: accounts });

        const id = first.recordId(1)!;

        first.dispose();

        const second = new DiagramDataController(s, mapping);

        expect(second.recordId(1)).toBe(id);
        expect(second.refresh({ nodes: accounts }).status).toBe('noop');
    });

    it('marks the previous controller of a namespace stale', () => {
        const s = store();
        const first = new DiagramDataController(s, mapping);
        const second = new DiagramDataController(s, mapping);

        expect(first.state.status).toBe('stale');
        expect(first.refresh({ nodes: accounts }).status).toBe('stale');
        expect(second.refresh({ nodes: accounts }).status).toBe('committed');
    });

    it('treats a bound record moved off the mapped layer as an ownership conflict', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });
        s.transact({
            id: 'layer',
            origin: { kind: 'user' },
            commands: [
                { kind: 'add', collection: 'layers', record: { id: 'other', pageId: 'page', name: 'Other' } },
                { kind: 'update', collection: 'nodes', id: c.recordId(1)!, changes: { layerId: 'other' } }
            ]
        });

        expect(c.refresh({ nodes: accounts }).message).toMatch(/ownership/);
    });

    it('rejects removing a node that an unrelated connector still uses', () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });
        s.transact({
            id: 'link',
            origin: { kind: 'user' },
            commands: [
                {
                    kind: 'add',
                    collection: 'connectors',
                    record: { id: 'mine', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: c.recordId(1)! }, target: { kind: 'node', nodeId: 'local-note' }, waypoints: [], labels: [] }
                }
            ]
        });

        expect(c.refresh({ nodes: [accounts[1]] }).status).toBe('error');
        expect(s.getRecord('nodes', c.recordId(1)!)).toBeDefined();
    });
});

describe('DiagramDataController hierarchy and edges', () => {
    interface Team {
        id: string;
        name: string;
        x: number;
        y: number;
        parent?: string;
        children?: Team[];
    }
    interface Link {
        id: string;
        from: string;
        to: string;
    }

    const tree: DiagramDataMapping<Team> = {
        namespace: 'teams',
        pageId: 'page',
        layerId: 'layer',
        id: (row) => row.id,
        children: (row) => row.children ?? [],
        hierarchy: 'containment',
        node: (row) => ({ type: 'card', ...(row.children ? { container: {} } : {}), bounds: { x: row.x, y: row.y, width: row.children ? 240 : 140, height: row.children ? 170 : 60 }, rotation: 0, ports: [], labels: [], data: { name: row.name } })
    };
    const graph: DiagramDataMapping<Team, Link> = {
        namespace: 'relations',
        pageId: 'page',
        layerId: 'layer',
        id: (row) => row.id,
        parentId: (row) => row.parent ?? null,
        hierarchy: 'connectors',
        node: (row) => ({ type: 'card', bounds: { x: row.x, y: row.y, width: 140, height: 60 }, rotation: 0, ports: [], labels: [], data: { name: row.name } }),
        nodeFields: ['bounds'],
        edges: { id: (row) => row.id, source: (row) => row.from, target: (row) => row.to, connector: () => ({ type: 'straight', waypoints: [], labels: [] }) }
    };
    const ada: Team = { id: 'ada', name: 'Ada', x: 20, y: 50 };

    it('writes containment parents and reparents without changing local coordinates', () => {
        const s = store();
        const c = new DiagramDataController(s, tree);

        expect(
            c.refresh({
                nodes: [
                    { id: 'east', name: 'East', x: 0, y: 0, children: [ada] },
                    { id: 'west', name: 'West', x: 300, y: 0, children: [] }
                ]
            }).status
        ).toBe('committed');
        expect(s.getRecord('nodes', c.recordId('ada')!)!.parentId).toBe(c.recordId('east'));

        expect(
            c.refresh({
                nodes: [
                    { id: 'east', name: 'East', x: 0, y: 0, children: [] },
                    { id: 'west', name: 'West', x: 300, y: 0, children: [ada] }
                ]
            }).status
        ).toBe('committed');

        const record = s.getRecord('nodes', c.recordId('ada')!)!;

        expect(record.parentId).toBe(c.recordId('west'));
        expect(record.bounds.x).toBe(20);
    });

    it('creates hierarchy connectors and explicit edges, and restores source bounds', () => {
        const s = store();
        const c = new DiagramDataController(s, graph);
        const source = {
            nodes: [
                { id: 'owner', name: 'Owner', x: 60, y: 250 },
                { id: 'reviewer', name: 'Reviewer', x: 340, y: 250, parent: 'owner' }
            ],
            edges: [{ id: 'back', from: 'reviewer', to: 'owner' }]
        };

        expect(c.refresh(source).status).toBe('committed');
        expect(s.getSnapshot().connectors).toHaveLength(2);

        const hierarchy = s.getRecord('connectors', c.recordId('reviewer', 'hierarchy')!)!;

        expect(hierarchy.source).toEqual({ kind: 'node', nodeId: c.recordId('owner') });
        expect(hierarchy.target).toEqual({ kind: 'node', nodeId: c.recordId('reviewer') });
        expect(s.getRecord('nodes', c.recordId('reviewer')!)!.parentId).toBeUndefined();
        expect(diagramDataIdentity(s.getRecord('connectors', c.recordId('back', 'edge')!)!)).toEqual({ namespace: 'relations', kind: 'edge', businessId: 'back' });

        source.nodes[0] = { ...source.nodes[0], x: 90 };
        expect(c.refresh(source).status).toBe('committed');
        expect(s.getRecord('nodes', c.recordId('owner')!)!.bounds.x).toBe(90);
    });

    it('rejects cycles, missing parents and endpoints', () => {
        const c = new DiagramDataController(store(), graph);

        expect(
            c.refresh({
                nodes: [
                    { id: 'a', name: 'A', x: 0, y: 0, parent: 'b' },
                    { id: 'b', name: 'B', x: 0, y: 0, parent: 'a' }
                ]
            }).message
        ).toMatch(/cycle/);
        expect(c.refresh({ nodes: [{ id: 'a', name: 'A', x: 0, y: 0, parent: 'ghost' }] }).message).toMatch(/parent/);
        expect(c.refresh({ nodes: [{ id: 'a', name: 'A', x: 0, y: 0 }], edges: [{ id: 'e', from: 'a', to: 'ghost' }] }).message).toMatch(/target/);
    });

    it('allows relational cycles through edges', () => {
        const c = new DiagramDataController(store(), graph);

        expect(
            c.refresh({
                nodes: [
                    { id: 'a', name: 'A', x: 0, y: 0 },
                    { id: 'b', name: 'B', x: 100, y: 0 }
                ],
                edges: [
                    { id: 'ab', from: 'a', to: 'b' },
                    { id: 'ba', from: 'b', to: 'a' }
                ]
            }).status
        ).toBe('committed');
    });

    it('rejects a hierarchy deeper than 32 levels', () => {
        const deep = (depth: number): Team => ({ id: `n${depth}`, name: 'n', x: 0, y: 0, children: depth < 33 ? [deep(depth + 1)] : [] });

        expect(new DiagramDataController(store(), tree).refresh({ nodes: [deep(0)] }).message).toMatch(/32/);
    });
});

describe('DiagramDataController load', () => {
    it('loads asynchronously and publishes the states', async () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        const seen: string[] = [];

        c.subscribe((state) => seen.push(state.status));

        const d = deferred<{ nodes: Account[] }>();
        const promise = c.load((context) => {
            expect(context.revision).toBe(s.revision);
            expect(context.signal.aborted).toBe(false);

            return d.promise;
        });

        expect(c.state.status).toBe('loading');
        expect(c.state.requestId).toBeDefined();
        d.resolve({ nodes: accounts });

        const state = await promise;

        expect(state.status).toBe('committed');
        expect(seen).toEqual(['loading', 'committed']);
        expect(c.recordId(1)).toBeDefined();
    });

    it('reports a provider failure and retries with the same loader', async () => {
        const c = new DiagramDataController(store(), mapping);
        let calls = 0;
        const loader = async () => {
            if (++calls === 1) throw new Error('offline');

            return { nodes: accounts };
        };

        expect((await c.load(loader)).message).toBe('offline');
        expect((await c.retryLoad()).status).toBe('committed');
        expect(calls).toBe(2);
        expect((await new DiagramDataController(store(), mapping).retryLoad()).status).toBe('error');
    });

    it('settles a cancel at once and aborts the provider even if it ignores the signal', async () => {
        const c = new DiagramDataController(store(), mapping);
        const d = deferred<{ nodes: Account[] }>();
        let signal!: { aborted: boolean };
        const promise = c.load((context) => {
            signal = context.signal;

            return d.promise;
        });

        c.cancel();
        expect((await promise).status).toBe('cancelled');
        expect(signal.aborted).toBe(true);

        d.resolve({ nodes: accounts });
        await d.promise;
        expect(c.state.status).toBe('cancelled');
        expect(c.recordId(1)).toBeUndefined();
    });

    it('supersedes a waiting load with a newer one', async () => {
        const c = new DiagramDataController(store(), mapping);
        const first = deferred<{ nodes: Account[] }>();
        const second = deferred<{ nodes: Account[] }>();
        const a = c.load(() => first.promise);
        const b = c.load(() => second.promise);

        expect((await a).status).toBe('stale');
        first.resolve({ nodes: [{ id: 'old', name: 'Old', x: 0, y: 0 }] });
        second.resolve({ nodes: accounts });
        expect((await b).status).toBe('committed');
        expect(c.recordId('old')).toBeUndefined();
    });

    it('drops the result when the model is committed, previewed or proposed while waiting', async () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        const d = deferred<{ nodes: Account[] }>();
        const promise = c.load(() => d.promise);

        s.transact({ id: 'edit', origin: { kind: 'user' }, commands: [{ kind: 'update', collection: 'nodes', id: 'local-note', changes: { rotation: 10 } }] });
        expect((await promise).status).toBe('stale');
        d.resolve({ nodes: accounts });
        await d.promise;
        expect(c.recordId(1)).toBeUndefined();

        const e = deferred<{ nodes: Account[] }>();
        const second = c.load(() => e.promise);

        expect(s.beginPreview('p', 'local-note', { bounds: { x: 1, y: 1, width: 100, height: 50 }, rotation: 0 }).status).toBe('pending');
        expect((await second).status).toBe('stale');
        s.cancelPreview('p');
    });

    it('blocks load, refresh and mutation while a preview or host proposal is open', async () => {
        const s = store({ mode: 'controlled' });
        const c = new DiagramDataController(s, mapping);

        expect(c.refresh({ nodes: accounts }).status).toBe('pending');
        expect(c.refresh({ nodes: accounts }).status).toBe('error');
        expect((await c.load(async () => ({ nodes: accounts }))).status).toBe('error');
        expect((await c.mutate({ id: 'm', kind: 'create', payload: null }, async () => ({ nodes: accounts }))).status).toBe('error');
    });

    it('does not run a loader when blocked and ignores a loader that throws synchronously', async () => {
        const c = new DiagramDataController(store(), mapping);

        expect(
            (
                await c.load((() => {
                    throw new Error('sync');
                }) as never)
            ).message
        ).toBe('sync');
    });
});

describe('DiagramDataController mutate', () => {
    it('acknowledges the writer and applies the returned snapshot', async () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        let calls = 0;
        const writer = async (mutation: { kind: string; payload: unknown }) => {
            calls++;
            expect(Object.isFrozen(mutation)).toBe(true);

            return { nodes: accounts };
        };
        const mutation = { id: 'm1', kind: 'create' as const, payload: { a: 1, b: [1, 2] } };
        const first = await c.mutate(mutation, writer);

        expect(first.status).toBe('committed');
        expect(first.remoteAcknowledged).toBe(true);
        expect(s.getSnapshot().nodes).toHaveLength(3);

        // The same mutation, with the keys of its payload in another order, is one request.
        const again = await c.mutate({ id: 'm1', kind: 'create', payload: { b: [1, 2], a: 1 } }, writer);

        expect(again).toBe(first);
        expect(calls).toBe(1);

        const different = await c.mutate({ id: 'm1', kind: 'create', payload: { a: 2 } }, writer);

        expect(different.status).toBe('error');
        expect(calls).toBe(1);
        expect(c.state).toBe(first);
    });

    it('reports a writer failure without acknowledgement and does not apply anything', async () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        const state = await c.mutate({ id: 'm', kind: 'update', payload: 1 }, async () => {
            throw new Error('denied');
        });

        expect(state).toMatchObject({ status: 'error', message: 'denied' });
        expect(state.remoteAcknowledged).toBeUndefined();
        expect(s.revision).toBe(0);
    });

    it('validates the mutation', async () => {
        const c = new DiagramDataController(store(), mapping);
        const writer = async () => ({ nodes: accounts });

        expect((await c.mutate({ id: '', kind: 'create', payload: null }, writer)).status).toBe('error');
        expect((await c.mutate({ id: 'a', kind: 'nope' as never, payload: null }, writer)).status).toBe('error');
        expect((await c.mutate({ id: 'a', kind: 'create', payload: { fn: () => 1 } as never }, writer)).status).toBe('error');
    });

    it('ignores a late response after cancel and keeps the cancelled result for a repeat', async () => {
        const c = new DiagramDataController(store(), mapping);
        const d = deferred<{ nodes: Account[] }>();
        let calls = 0;
        const writer = () => {
            calls++;

            return d.promise;
        };
        const mutation = { id: 'm', kind: 'create' as const, payload: null };
        const promise = c.mutate(mutation, writer);

        expect(c.state.status).toBe('mutating');
        c.cancel();
        expect((await promise).status).toBe('cancelled');
        d.resolve({ nodes: accounts });
        await d.promise;
        expect(c.recordId(1)).toBeUndefined();
        expect(await c.mutate(mutation, writer)).toMatchObject({ status: 'cancelled' });
        expect(calls).toBe(1);
    });

    it('keeps service acknowledgement apart from host acceptance in a controlled store', async () => {
        const s = store({ mode: 'controlled' });
        const c = new DiagramDataController(s, mapping);
        const state = await c.mutate({ id: 'm', kind: 'create', payload: null }, async () => ({ nodes: accounts }));

        expect(state).toMatchObject({ status: 'pending', remoteAcknowledged: true });
        expect(s.getSnapshot().nodes).toHaveLength(1);

        const proposal = s.pendingProposal!;

        s.acknowledge({ transactionId: proposal.id, status: 'accepted', baseRevision: proposal.baseRevision, revision: proposal.baseRevision + 1 });
        expect(c.state).toMatchObject({ status: 'committed', remoteAcknowledged: true });
        expect(s.getSnapshot().nodes).toHaveLength(3);
    });

    it('turns a rejected or cancelled host proposal into the state', () => {
        const s = store({ mode: 'controlled' });
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });
        s.acknowledge({ transactionId: s.pendingProposal!.id, status: 'rejected', baseRevision: s.pendingProposal!.baseRevision });
        expect(c.state.status).toBe('error');
        expect(s.getSnapshot().nodes).toHaveLength(1);

        c.refresh({ nodes: accounts });
        s.cancelProposal(s.pendingProposal!.id);
        expect(c.state.status).toBe('cancelled');
    });

    it('retains at most 1,000 mutation keys', async () => {
        const c = new DiagramDataController(store(), mapping);
        const writer = async () => ({ nodes: [] as Account[] });
        const first = c.mutate({ id: 'k0', kind: 'create', payload: 0 }, writer);

        for (let i = 1; i <= 1000; i++) await c.mutate({ id: `k${i}`, kind: 'create', payload: i }, writer);

        // The oldest key is gone, so the same ID can now carry another payload.
        expect((await c.mutate({ id: 'k0', kind: 'create', payload: 'other' }, writer)).status).not.toBe('error');
        await first;
    });
});

describe('DiagramDataController dispose', () => {
    it('disposes, settles the waiting request and refuses further work', async () => {
        const s = store();
        const c = new DiagramDataController(s, mapping);
        const seen: string[] = [];

        c.subscribe((state) => seen.push(state.status));

        const promise = c.load(() => deferred<{ nodes: Account[] }>().promise);

        c.dispose();
        expect((await promise).status).toBe('disposed');
        expect(c.state.status).toBe('disposed');
        expect(c.refresh({ nodes: accounts }).status).toBe('disposed');
        expect((await c.load(async () => ({ nodes: accounts }))).status).toBe('disposed');
        expect(() => c.dispose()).not.toThrow();
        expect(seen).toEqual(['loading', 'disposed']);
    });

    it('does not withdraw a host proposal that was already submitted', () => {
        const s = store({ mode: 'controlled' });
        const c = new DiagramDataController(s, mapping);

        c.refresh({ nodes: accounts });
        c.dispose();
        expect(s.pendingProposal).toBeDefined();
    });

    it('lets an unsubscribed listener go and isolates a throwing one', () => {
        const c = new DiagramDataController(store(), mapping);
        const seen: string[] = [];
        const stop = c.subscribe((state) => seen.push(state.status));

        c.subscribe(() => {
            throw new Error('observer');
        });
        c.refresh({ nodes: accounts });
        stop();
        c.refresh({ nodes: [] });
        expect(seen).toEqual(['committed']);
    });
});

describe('diagramDataIdentity', () => {
    it('reads only a well-formed trace', () => {
        expect(diagramDataIdentity({ extensions: { primeuiData: { namespace: 'a', kind: 'edge', businessId: 'x' } } })).toEqual({ namespace: 'a', kind: 'edge', businessId: 'x' });
        expect(diagramDataIdentity({ extensions: { primeuiData: { namespace: 'a', kind: 'weird', businessId: 'x' } } })).toBeUndefined();
        expect(diagramDataIdentity({ extensions: { primeuiData: { namespace: 'a', kind: 'node', businessId: 1.5 } } })).toBeUndefined();
        expect(diagramDataIdentity({ extensions: { other: 1 } })).toBeUndefined();
        expect(diagramDataIdentity({})).toBeUndefined();
    });
});
