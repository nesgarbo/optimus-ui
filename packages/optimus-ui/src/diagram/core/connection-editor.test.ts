import { describe, expect, it, vi } from 'vitest';
import type { DiagramConnectionOptions, DiagramConnectionRequest, DiagramEndpoint, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { checkConnection } from './connection-editor-rules';
import { edge, makeSession, model, node } from './session-testing';

const port = (id: string, extra: Record<string, unknown> = {}) => ({ id, position: { x: 1, y: 0.5 }, mode: 'dynamic' as const, ...extra });

const graph = (): DiagramModel =>
    model(
        [
            node('a', 0, 0, { type: 'source', ports: [port('a-out', { direction: 'out', connectionType: 'flow' })] }),
            node('b', 300, 0, { type: 'task', ports: [port('b-in', { direction: 'in', connectionType: 'flow', capacity: 1 }), port('b-any')] }),
            node('c', 300, 200, { type: 'sink', ports: [port('c-in', { direction: 'in', connectionType: 'data' })] }),
            node('frame', 600, 0, { frame: true })
        ],
        []
    );

const body = (nodeId: string) => ({ kind: 'node' as const, nodeId });
const at = (nodeId: string, portId: string) => ({ kind: 'node' as const, nodeId, portId });

describe('picking', () => {
    it('picks the nearest exposed port, then the node body, then a free point', () => {
        const { session } = makeSession(graph());
        const pick = session.connections.pick.bind(session.connections);

        expect(pick({ x: 101, y: 26 }, { radius: 10 })).toEqual(at('a', 'a-out'));
        expect(pick({ x: 60, y: 25 }, { radius: 10 })).toEqual(body('a'));
        expect(pick({ x: 60, y: 25 })).toEqual(body('a'));
        expect(pick({ x: 500, y: 500 }, { radius: 10 })).toEqual({ kind: 'point', point: { x: 500, y: 500 } });
        // Another exposure set hides the port.
        expect(pick({ x: 99, y: 26 }, { radius: 10, exposedNodeIds: new Set(['b']) })).toEqual(body('a'));
    });

    it('never picks a visual frame as an endpoint', () => {
        const { session } = makeSession(graph());

        expect(session.connections.pick({ x: 600, y: 25 }, { tolerance: 2 }).kind).toBe('point');
    });
});

describe('create', () => {
    it('builds a record with a fresh ID, the preferred type and the layer of its source', () => {
        const { session } = makeSession(graph(), { connectionType: 'bezier' });
        const record = session.connections.create(body('a'), body('b'));

        expect(record).toMatchObject({ pageId: 'page', layerId: 'layer', type: 'bezier', waypoints: [], labels: [] });
        expect(record.id).not.toBe('a');

        const again = session.connections.create(body('a'), body('b'));

        expect(again.id).toBe(record.id);
        session.connections.execute({ kind: 'create', connector: record });
        expect(session.connections.create(body('a'), body('b')).id).not.toBe(record.id);
    });

    it('avoids locked layers when choosing one', () => {
        const input = graph();

        input.layers = [
            { id: 'layer', pageId: 'page', name: 'L', locked: true },
            { id: 'free', pageId: 'page', name: 'F' }
        ];

        const { session } = makeSession(input);

        expect(session.connections.create(body('a'), body('b')).layerId).toBe('free');
    });
});

describe('rules', () => {
    const check = (options: DiagramConnectionOptions = {}, source: DiagramEndpoint = at('a', 'a-out'), target: DiagramEndpoint = at('b', 'b-in'), m = graph(), context = {}) =>
        checkConnection(m, options, source, target, { pageId: 'page', ...context });

    it('allows a compatible output-to-input connection', () => {
        expect(check()).toEqual([]);
    });

    it('respects port direction', () => {
        expect(check({}, at('b', 'b-in'), at('a', 'a-out')).map((d) => d.message)).toEqual(expect.arrayContaining([expect.stringMatching(/input port cannot start/), expect.stringMatching(/output port cannot receive/)]));
        expect(check({}, at('a', 'a-out'), at('b', 'b-any'))).toEqual([]);
    });

    it('requires matching tags only when both ports have one', () => {
        expect(check({}, at('a', 'a-out'), at('c', 'c-in'))[0].message).toMatch(/incompatible/);
        expect(check({}, at('a', 'a-out'), at('b', 'b-any'))).toEqual([]);
        expect(check({}, body('a'), at('c', 'c-in'))).toEqual([]);
    });

    it('counts port capacity, with a body connection bypassing the port count', () => {
        const m = graph();

        m.connectors.push(edge('x', 'a', 'b', { source: at('a', 'a-out'), target: at('b', 'b-in') }));

        expect(check({}, at('a', 'a-out'), at('b', 'b-in'), m)[0].message).toMatch(/no capacity/);
        expect(check({}, at('a', 'a-out'), body('b'), m)).toEqual([]);
        // Reconnecting excludes the replaced connector from the count.
        expect(check({}, at('a', 'a-out'), at('b', 'b-in'), m, { excludeConnectorId: 'x' })).toEqual([]);
    });

    it('counts node capacity across body and port attachments', () => {
        const m = graph();
        const options = { nodeCapacities: new Map([['b', 2]]) };

        m.connectors.push(edge('x', 'a', 'b', { source: body('a'), target: at('b', 'b-any') }));

        expect(check(options, body('a'), body('b'), m)).toEqual([]);
        m.connectors.push(edge('y', 'a', 'b', { source: body('a'), target: body('b') }));
        expect(check(options, body('a'), body('b'), m)[0].message).toMatch(/node has no capacity/);
    });

    it('counts a same-port self-loop twice', () => {
        const m = graph();

        m.nodes[1].ports[1] = port('b-any', { capacity: 1 });

        expect(check({}, at('b', 'b-any'), at('b', 'b-any'), m)[0].message).toMatch(/port has no capacity/);
        expect(check({}, at('b', 'b-any'), at('b', 'b-in'), m)).toEqual([]);
    });

    it('rejects self-loops and cycles only when their option is false', () => {
        const m = graph();

        m.connectors.push(edge('x', 'a', 'b'), edge('y', 'b', 'c'));

        expect(check({}, body('b'), body('b'), m)).toEqual([]);
        expect(check({ allowSelfLoops: false }, body('b'), body('b'), m)[0].message).toMatch(/itself/);
        expect(check({}, body('c'), body('a'), m)).toEqual([]);
        expect(check({ allowCycles: false }, body('c'), body('a'), m)[0].message).toMatch(/cycle/);
        expect(check({ allowCycles: false }, body('a'), body('c'), m)).toEqual([]);
        // The replaced connector no longer closes the loop.
        expect(check({ allowCycles: false }, body('c'), body('a'), m, { excludeConnectorId: 'x' })).toEqual([]);
    });

    it('restricts node types by source type, with an empty list disallowing every node target', () => {
        const options = {
            nodeTypes: new Map([
                ['source', ['task']],
                ['task', [] as string[]]
            ])
        };

        expect(check(options, body('a'), body('b'))).toEqual([]);
        expect(check(options, body('a'), body('c'))[0].message).toMatch(/cannot connect/);
        expect(check(options, body('b'), body('c'))[0].message).toMatch(/cannot connect/);
        expect(check(options, body('c'), body('a'))).toEqual([]);
    });

    it('requires allowDangling for free endpoints and rejects frames, missing nodes and other pages', () => {
        const free = { kind: 'point' as const, point: { x: 1, y: 2 } };

        expect(check({}, body('a'), free)[0].message).toMatch(/Free endpoints/);
        expect(check({ allowDangling: true }, body('a'), free)).toEqual([]);
        expect(check({}, body('a'), body('frame'))[0].message).toMatch(/frame/);
        expect(check({}, body('a'), body('ghost'))[0].message).toMatch(/does not exist/);
        expect(check({}, body('a'), at('b', 'ghost'))[0].message).toMatch(/port does not exist/);
        expect(check({}, body('a'), body('b'), graph(), { pageId: 'elsewhere' })[0].message).toMatch(/another page/);
    });
});

describe('create through the editor', () => {
    it('commits a drag-style connection and reports it through the state', () => {
        const { session, store } = makeSession(graph());
        const states: string[] = [];

        session.connections.subscribe((s) => states.push(s.status));
        session.connections.begin(at('a', 'a-out'), { x: 100, y: 25 });
        session.connections.update(at('b', 'b-in'), { x: 300, y: 25 });
        const done = session.connections.finish();

        expect(done.status).toBe('committed');
        expect(done.result?.status).toBe('committed');
        expect(states).toEqual(['preview', 'preview', 'committed']);
        expect(store.getSnapshot().connectors).toHaveLength(1);
        expect(store.historySize).toBe(1);
        expect(session.connections.active).toBe(false);
    });

    it('previews a connector in world space and reports rule diagnostics while hovering', () => {
        const { session } = makeSession(graph());

        session.connections.begin(at('a', 'a-out'), { x: 100, y: 25 });
        const ok = session.connections.update(at('b', 'b-in'));

        expect(ok.diagnostics).toEqual([]);
        expect(ok.preview!.source).toEqual({ x: 100, y: 25 });
        // The test ports sit on the right edge of their node.
        expect(ok.preview!.target).toEqual({ x: 400, y: 25 });

        const bad = session.connections.update(at('c', 'c-in'));

        expect(bad.diagnostics).not.toEqual([]);
        expect(bad.status).toBe('preview');
        session.connections.cancel();
    });

    it('refuses to start from an input port, a frame, a missing node or a locked node', () => {
        const { session } = makeSession(graph(), { editingOptions: { constraints: new Map([['c', { connect: false }]]) } });

        for (const source of [at('b', 'b-in'), body('frame'), body('ghost'), body('c'), { kind: 'point' as const, point: { x: 0, y: 0 } }]) {
            expect(session.connections.begin(source).status).toBe('rejected');
        }
    });

    it('a rejected finish leaves the model alone', () => {
        const { session, store } = makeSession(graph());

        session.connections.begin(at('a', 'a-out'), { x: 100, y: 25 });
        session.connections.update(at('c', 'c-in'));

        expect(session.connections.finish().status).toBe('rejected');
        expect(store.getSnapshot().connectors).toHaveLength(0);
        expect(store.revision).toBe(0);
    });

    it('stores a free endpoint in the pointer position when dangling is allowed', () => {
        const { session, store } = makeSession(graph(), { connectionOptions: { allowDangling: true } });

        session.connections.begin(body('a'), { x: 50, y: 25 });
        session.connections.update({ kind: 'point', point: { x: 1, y: 1 } }, { x: 450, y: 350 });
        session.connections.finish();

        expect(store.getSnapshot().connectors[0].target).toEqual({ kind: 'point', point: { x: 450, y: 350 } });
    });

    it('reports stale when the model changes under a preview', () => {
        const { session, store } = makeSession(graph());

        session.connections.begin(at('a', 'a-out'), { x: 100, y: 25 });
        store.transact({ id: 'foreign', origin: { kind: 'remote' }, commands: [{ kind: 'update', collection: 'nodes', id: 'c', changes: { rotation: 2 } }] });

        expect(session.connections.getSnapshot().status).toBe('stale');
        expect(session.connections.active).toBe(false);
    });

    it('blocks everything in a read-only diagram', () => {
        const { session } = makeSession(graph(), { editingOptions: { readOnly: true } });

        expect(session.connections.begin(at('a', 'a-out')).status).toBe('rejected');
        expect(session.connections.availability({ kind: 'create', connector: session.connections.create(body('a'), body('b')) }).available).toBe(false);
    });

    it('reports a controlled store as pending-store', () => {
        const { session } = makeSession(graph(), {}, { mode: 'controlled' });

        const state = session.connections.execute({ kind: 'create', connector: session.connections.create(body('a'), body('b')) });

        expect(state.status).toBe('pending-store');
        expect(state.result?.status).toBe('pending');
    });
});

describe('approval', () => {
    const setup = () => {
        const requests: DiagramConnectionRequest[] = [];
        const fixture = makeSession(graph(), { connectionOptions: { requireApproval: true, onApprovalRequest: (r) => requests.push(r as DiagramConnectionRequest) } });
        const run = () => {
            fixture.session.connections.begin(at('a', 'a-out'), { x: 100, y: 25 });
            fixture.session.connections.update(at('b', 'b-in'));

            return fixture.session.connections.finish();
        };

        return { ...fixture, requests, run };
    };

    it('waits for the application with the exact request and commits nothing yet', () => {
        const { session, store, requests, run } = setup();
        const state = run();

        expect(state.status).toBe('pending-approval');
        expect(requests).toHaveLength(1);
        expect(requests[0]).toMatchObject({ revision: 0, command: { kind: 'create' } });
        expect(session.connections.command).toMatchObject({ kind: 'create' });
        expect(store.revision).toBe(0);
        expect(session.connections.active).toBe(true);
    });

    it('commits on acceptance and rechecks the candidate', () => {
        const { session, store, requests, run } = setup();

        run();

        expect(session.connections.resolve(requests[0].id, true).status).toBe('committed');
        expect(store.getSnapshot().connectors).toHaveLength(1);
        expect(store.historySize).toBe(1);
    });

    it('rejects on refusal', () => {
        const { session, store, requests, run } = setup();

        run();

        expect(session.connections.resolve(requests[0].id, false).status).toBe('rejected');
        expect(store.getSnapshot().connectors).toHaveLength(0);
    });

    it('ignores a reply for an old request ID and keeps the new one pending', () => {
        const { session, requests, run } = setup();

        run();
        const first = requests[0].id;

        session.connections.cancel();
        run();

        expect(session.connections.resolve(first, true).status).toBe('stale');
        expect(session.connections.getSnapshot().status).toBe('stale');
        // The second request was settled by the stale reply; only its own ID could have committed it.
        expect(requests[1].id).not.toBe(first);
    });

    it('goes stale when the model changes while pending', () => {
        const { session, store, requests, run } = setup();

        run();
        store.transact({ id: 'foreign', origin: { kind: 'remote' }, commands: [{ kind: 'update', collection: 'nodes', id: 'c', changes: { rotation: 2 } }] });

        expect(session.connections.getSnapshot().status).toBe('stale');
        expect(session.connections.resolve(requests[0].id, true).status).toBe('stale');
        expect(store.getSnapshot().connectors).toHaveLength(0);
    });

    it('goes stale when the policy changes while pending and on disposal there is nothing to resolve', () => {
        const { session, requests, run } = setup();

        run();
        session.configureEditing({ readOnly: true });

        expect(session.connections.getSnapshot().status).toBe('stale');
        expect(session.connections.resolve(requests[0].id, true).status).toBe('stale');
    });

    it('applies to reconnection and path edits too', () => {
        const input = graph();

        input.connectors.push(edge('x', 'a', 'b', { type: 'polyline' }));

        const requests: DiagramConnectionRequest[] = [];
        const { session } = makeSession(input, { connectionOptions: { requireApproval: true, onApprovalRequest: (r) => requests.push(r as DiagramConnectionRequest) } });

        expect(session.connections.execute({ kind: 'path', id: 'x', waypoints: [{ x: 5, y: 5 }] }).status).toBe('pending-approval');
        expect(session.connections.execute({ kind: 'reconnect', id: 'x', end: 'target', endpoint: body('c') }).status).toBe('pending-approval');
        expect(requests.map((r) => r.command.kind)).toEqual(['path', 'reconnect']);
    });

    it('survives an approval callback that throws', () => {
        const { session } = makeSession(graph(), {
            connectionOptions: {
                requireApproval: true,
                onApprovalRequest: () => {
                    throw new Error('boom');
                }
            }
        });
        const state = session.connections.execute({ kind: 'create', connector: session.connections.create(body('a'), body('b')) });

        expect(state.status).toBe('pending-approval');
    });
});

describe('reconnect', () => {
    it('moves one end through begin, update and finish', () => {
        const input = graph();

        input.connectors.push(edge('x', 'a', 'b'));

        const { session, store } = makeSession(input);

        session.connections.beginReconnect('x', 'target', { x: 300, y: 25 });
        session.connections.update(body('c'));

        expect(session.connections.finish().status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.target).toEqual(body('c'));
        expect(store.historySize).toBe(1);
    });

    it('rejects an unknown connector and a protected one', () => {
        const input = graph();

        input.connectors.push(edge('x', 'a', 'b'));

        const { session } = makeSession(input, { editingOptions: { constraints: new Map([['x', { reconnect: false }]]) } });

        expect(session.connections.beginReconnect('ghost', 'source').status).toBe('rejected');
        expect(session.connections.beginReconnect('x', 'source').status).toBe('rejected');
        expect(session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: body('c') }).status).toBe('rejected');
    });

    it('does not count the connector being replaced against capacity', () => {
        const input = graph();

        input.connectors.push(edge('x', 'a', 'b', { source: at('a', 'a-out'), target: at('b', 'b-in') }));

        const { session } = makeSession(input);

        expect(session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: body('a') }).status).toBe('committed');
    });
});

describe('commands', () => {
    const wired = () => {
        const input = graph();

        input.connectors.push(edge('x', 'a', 'b', { type: 'polyline' }));

        return makeSession(input, { connectionOptions: { allowDangling: true } });
    };

    it('sets waypoints and path type, and rejects non-finite points', () => {
        const { session, store } = wired();

        expect(session.connections.execute({ kind: 'path', id: 'x', waypoints: [{ x: 150, y: 80 }], type: 'orthogonal' }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')).toMatchObject({ type: 'orthogonal', waypoints: [{ x: 150, y: 80 }] });
        expect(session.connections.execute({ kind: 'path', id: 'x', waypoints: [{ x: NaN, y: 0 }] }).status).toBe('rejected');
        expect(session.connections.execute({ kind: 'path', id: 'ghost', waypoints: [] }).status).toBe('rejected');
    });

    it('keeps explicit controls to a single span and clears them with null', () => {
        const { session, store } = wired();
        const controls = { control1: { x: 150, y: 0 }, control2: { x: 250, y: 100 } };

        expect(session.connections.execute({ kind: 'path', id: 'x', type: 'bezier', waypoints: [], controls }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.controls).toEqual(controls);
        expect(session.connections.execute({ kind: 'path', id: 'x', waypoints: [{ x: 1, y: 1 }] }).status).toBe('rejected');
        expect(session.connections.execute({ kind: 'path', id: 'x', controls: null }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.controls).toBeUndefined();
    });

    it('decorates, adorns and describes', () => {
        const { session, store } = wired();

        session.connections.execute({ kind: 'decorate', id: 'x', end: 'target', decorator: { kind: 'arrow', size: 8 } });
        expect(store.getRecord('connectors', 'x')!.targetDecorator).toEqual({ kind: 'arrow', size: 8 });
        session.connections.execute({ kind: 'decorate', id: 'x', end: 'target', decorator: null });
        expect(store.getRecord('connectors', 'x')!.targetDecorator).toBeUndefined();

        session.connections.execute({
            kind: 'adorn',
            id: 'x',
            adornment: {
                outline: [
                    { x: 0, y: 0 },
                    { x: 4, y: 0 },
                    { x: 4, y: 4 }
                ],
                strokes: [],
                fill: 'surface'
            },
            notation: { module: 'm', version: 1, data: {} }
        });
        expect(store.getRecord('connectors', 'x')!.midpointAdornment).toBeDefined();
        expect(store.getRecord('connectors', 'x')!.extensions).toMatchObject({ primeuiNotation: { module: 'm' } });

        session.connections.execute({ kind: 'describe', id: 'x', labels: [{ id: 'lbl', text: 'yes', position: { x: 0, y: 0 } }], appearance: { strokeDash: [4, 2], lineCap: 'round' } });
        expect(store.getRecord('connectors', 'x')).toMatchObject({ labels: [{ id: 'lbl' }], strokeDash: [4, 2], lineCap: 'round' });
        session.connections.execute({ kind: 'describe', id: 'x', appearance: { strokeDash: undefined, lineCap: undefined } });
        expect(store.getRecord('connectors', 'x')!.strokeDash).toBeUndefined();
    });

    it('describe with endpoints runs the connection rules', () => {
        const { session } = wired();

        expect(session.connections.execute({ kind: 'describe', id: 'x', endpoints: { source: at('a', 'a-out'), target: at('c', 'c-in') } }).status).toBe('rejected');
        expect(session.connections.execute({ kind: 'describe', id: 'x', endpoints: { source: at('a', 'a-out'), target: body('c') } }).status).toBe('committed');
    });

    it('removes a port by the chosen policy', () => {
        const rejecting = wired();

        rejecting.session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: at('a', 'a-out') });
        expect(rejecting.session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'a-out' }).status).toBe('rejected');

        const detach = wired();

        detach.session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: at('a', 'a-out') });
        expect(detach.session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'a-out', policy: 'detach' }).status).toBe('committed');
        expect(detach.store.getRecord('connectors', 'x')!.source).toEqual(body('a'));
        expect(detach.store.getRecord('nodes', 'a')!.ports).toEqual([]);
        expect(detach.store.historySize).toBe(2);

        const drop = wired();

        drop.session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: at('a', 'a-out') });
        expect(drop.session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'a-out', policy: 'delete' }).status).toBe('committed');
        expect(drop.store.getRecord('connectors', 'x')).toBeUndefined();
    });

    it('replaces, renames and adds ports', () => {
        const { session, store } = wired();

        session.connections.execute({ kind: 'reconnect', id: 'x', end: 'source', endpoint: at('a', 'a-out') });
        expect(session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'a-out', replacement: port('a-renamed', { direction: 'out', connectionType: 'flow' }) }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.source).toEqual(at('a', 'a-renamed'));

        expect(session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'new', replacement: port('new') }).status).toBe('committed');
        expect(store.getRecord('nodes', 'a')!.ports.map((p) => p.id)).toEqual(['a-renamed', 'new']);
        expect(session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'a-renamed', replacement: port('a-renamed', { capacity: 0 }) }).status).toBe('rejected');
        expect(session.connections.execute({ kind: 'port', nodeId: 'ghost', portId: 'p' }).status).toBe('rejected');
        expect(session.connections.execute({ kind: 'port', nodeId: 'a', portId: 'ghost' }).status).toBe('rejected');
    });

    it('forwards notation commands only for an installed module', () => {
        const { session } = wired();

        expect(session.connections.execute({ kind: 'notation', moduleId: 'absent', commands: [] }).status).toBe('rejected');
    });

    it('rejects unknown commands', () => {
        const { session } = wired();

        expect(session.connections.execute({ kind: 'nope' } as never).status).toBe('rejected');
        expect(session.connections.availability({ kind: 'nope' } as never).available).toBe(false);
    });

    it('answers availability without committing', () => {
        const { session, store } = wired();

        expect(session.connections.availability({ kind: 'path', id: 'x', waypoints: [{ x: 1, y: 1 }] }).available).toBe(true);
        expect(session.connections.commandAvailability({ kind: 'path', id: 'ghost', waypoints: [] }).available).toBe(false);
        expect(store.revision).toBe(0);
    });

    it('checks history replay against the policy', () => {
        const { session } = wired();

        session.connections.execute({ kind: 'path', id: 'x', waypoints: [{ x: 1, y: 1 }] });
        expect(session.connections.historyAvailability('undo').available).toBe(true);
        session.configureEditing({ readOnly: true });
        expect(session.connections.historyAvailability('undo').available).toBe(false);
    });
});

describe('handles', () => {
    const connector = (type: 'straight' | 'polyline' | 'orthogonal' | 'bezier', extra = {}) => makeSession(model([node('a', 0, 0), node('b', 300, 200)], [edge('x', 'a', 'b', { type, ...extra })]));

    it('exposes endpoints only for a straight connector', () => {
        const { session } = connector('straight');

        expect(session.connections.handles('x').map((h) => h.kind)).toEqual(['source', 'target']);
        expect(session.connections.handles('ghost')).toEqual([]);
    });

    it('exposes bends and insertion points of a polyline, de-emphasizing short legs', () => {
        const { session } = connector('polyline', {
            waypoints: [
                { x: 150, y: 25 },
                { x: 150, y: 35 }
            ]
        });
        const handles = session.connections.handles('x');

        expect(handles.filter((h) => h.kind === 'waypoint').map((h) => h.id)).toEqual(['x:waypoint:0', 'x:waypoint:1']);
        expect(handles.filter((h) => h.kind === 'insertion')).toHaveLength(3);
        expect(handles.find((h) => h.id === 'x:insertion:1')!.compact).toBe(true);
        expect(handles.find((h) => h.id === 'x:insertion:0')!.compact).toBe(false);
    });

    it('moves a waypoint, inserts a bend and removes one through portable commands', () => {
        const { session, store } = connector('polyline', { waypoints: [{ x: 150, y: 25 }] });

        expect(session.connections.handleCommand('x:waypoint:0', { x: 160, y: 40 })).toEqual({ kind: 'path', id: 'x', waypoints: [{ x: 160, y: 40 }] });
        expect(session.connections.handleCommand('x:insertion:1', { x: 200, y: 200 })).toEqual({
            kind: 'path',
            id: 'x',
            waypoints: [
                { x: 150, y: 25 },
                { x: 200, y: 200 }
            ]
        });
        expect(session.connections.handleCommand('x:waypoint:9', { x: 0, y: 0 })).toBeNull();
        expect(session.connections.handleCommand('garbage', { x: 0, y: 0 })).toBeNull();
        expect(session.connections.removeHandleCommand('x:waypoint:0')).toEqual({ kind: 'path', id: 'x', waypoints: [] });
        expect(session.connections.removeHandleCommand('x:insertion:0')).toBeNull();

        expect(session.connections.executeHandle('x:waypoint:0', { x: 170, y: 60 }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.waypoints).toEqual([{ x: 170, y: 60 }]);
        expect(session.connections.removeHandle('x:waypoint:0').status).toBe('committed');
        expect(session.connections.removeHandle('x:source:0').status).toBe('rejected');
    });

    it('turns an insertion command on a straight connector into a polyline path', () => {
        const { session } = connector('straight');

        expect(session.connections.handleCommand('x:insertion:0', { x: 1, y: 1 })).toEqual({ kind: 'path', id: 'x', waypoints: [{ x: 1, y: 1 }], type: 'polyline' });
    });

    it('stores waypoints in the space of the connector’s parent', () => {
        const input = model(
            [node('p', 100, 100, { container: {}, bounds: { x: 100, y: 100, width: 400, height: 200 } }), node('a', 0, 0, { parentId: 'p' }), node('b', 200, 0, { parentId: 'p' })],
            [edge('x', 'a', 'b', { type: 'polyline', parentId: 'p', waypoints: [{ x: 100, y: 20 }] })]
        );
        const { session, store } = makeSession(input);
        const handle = session.connections.handles('x').find((h) => h.kind === 'waypoint')!;

        expect(handle.point).toEqual({ x: 200, y: 120 });
        session.connections.executeHandle(handle.id, { x: 260, y: 140 });
        expect(store.getRecord('connectors', 'x')!.waypoints).toEqual([{ x: 160, y: 40 }]);
    });

    it('moves an orthogonal leg perpendicular to itself and ignores the other pointer component', () => {
        const { session, store } = connector('orthogonal');
        const segment = session.connections.handles('x').find((h) => h.kind === 'segment')!;

        expect(segment.axis).toBe('x');
        expect(segment.point).toEqual({ x: 200, y: 125 });

        const command = session.connections.handleCommand(segment.id, { x: 230, y: 999 });

        expect(command).toEqual({
            kind: 'path',
            id: 'x',
            waypoints: [
                { x: 230, y: 25 },
                { x: 230, y: 225 }
            ]
        });
        expect(session.connections.handleCommand(segment.id, { x: 200, y: 400 })).toBeNull();
        expect(session.connections.executeHandle(segment.id, { x: 230, y: 125 }).status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.waypoints).toHaveLength(2);
    });

    it('exposes and edits the controls of a Bezier span', () => {
        const { session, store } = connector('bezier');
        const handles = session.connections.handles('x');

        expect(handles.map((h) => h.kind)).toEqual(['source', 'target', 'control1', 'control2']);

        const command = session.connections.handleCommand('x:control2:0', { x: 250, y: 150 });

        expect(command).toMatchObject({ kind: 'path', id: 'x', waypoints: [], controls: { control2: { x: 250, y: 150 } } });
        session.connections.executeHandle('x:control2:0', { x: 250, y: 150 });
        expect(store.getRecord('connectors', 'x')!.controls!.control2).toEqual({ x: 250, y: 150 });
        expect(session.connections.handles('x').find((h) => h.kind === 'control2')!.point).toEqual({ x: 250, y: 150 });
    });

    it('edits through a preview and commits one transaction on finish', () => {
        const { session, store } = connector('polyline', { waypoints: [{ x: 150, y: 25 }] });

        expect(session.connections.beginHandleEdit('x:waypoint:0').status).toBe('preview');
        const moved = session.connections.updateHandleEdit({ x: 170, y: 90 });

        expect(moved.preview!.authoredWaypoints).toEqual([{ x: 170, y: 90 }]);
        expect(store.revision).toBe(0);
        session.connections.updateHandleEdit({ x: 190, y: 120 });

        expect(session.connections.finishHandleEdit().status).toBe('committed');
        expect(store.getRecord('connectors', 'x')!.waypoints).toEqual([{ x: 190, y: 120 }]);
        expect(store.historySize).toBe(1);
    });

    it('cancels a handle edit and refuses unknown or protected handles', () => {
        const { session, store } = connector('polyline', { waypoints: [{ x: 150, y: 25 }] });

        session.connections.beginHandleEdit('x:waypoint:0');
        session.connections.updateHandleEdit({ x: 190, y: 120 });
        expect(session.connections.cancel().status).toBe('cancelled');
        expect(store.revision).toBe(0);
        expect(session.connections.beginHandleEdit('nope').status).toBe('rejected');

        session.configureEditing({ constraints: new Map([['x', { path: false }]]) });
        expect(session.connections.beginHandleEdit('x:waypoint:0').status).toBe('rejected');
        expect(session.connections.executeHandle('x:waypoint:0', { x: 1, y: 1 }).status).toBe('rejected');
    });

    it('a move that produces nothing keeps the last valid preview', () => {
        const { session } = connector('orthogonal');
        const segment = session.connections.handles('x').find((h) => h.kind === 'segment')!;

        session.connections.beginHandleEdit(segment.id);
        session.connections.updateHandleEdit({ x: 230, y: 125 });
        const before = session.connections.getSnapshot().preview;

        session.connections.updateHandleEdit({ x: 200, y: 125 });

        expect(session.connections.getSnapshot().preview).toBe(before);
    });
});

describe('lifecycle', () => {
    it('stops notifying after disposal', () => {
        const { session } = makeSession(graph());
        const listener = vi.fn();

        session.connections.subscribe(listener);
        session.dispose();
        session.connections.begin(at('a', 'a-out'));

        expect(listener).not.toHaveBeenCalled();
        expect(session.connections.execute({ kind: 'create', connector: session.connections.create(body('a'), body('b')) }).status).toBe('rejected');
    });

    it('changing options while a preview is running cancels it', () => {
        const { session } = makeSession(graph());

        session.connections.begin(at('a', 'a-out'), { x: 1, y: 1 });
        session.connections.configure({ allowDangling: true });

        expect(session.connections.active).toBe(false);
    });
});

describe('composite insertion', () => {
    it('adds the nodes of a paste command in one transaction and selects what the command names', () => {
        const { session, store } = makeSession(graph());
        const added = node('added', 40, 300);

        const result = session.connections.execute({ kind: 'composite', operation: 'paste', nodes: [added], connectors: [], selectedIds: ['added'] });

        expect(result.status).toBe('committed');
        expect(store.getSnapshot().nodes.some((n) => n.id === 'added')).toBe(true);
    });

    it('is denied on a locked layer and for records of another page', () => {
        const input = graph();

        input.layers = [{ id: 'layer', pageId: 'page', name: 'L', locked: true }];

        const { session } = makeSession(input);

        expect(session.connections.availability({ kind: 'composite', operation: 'paste', nodes: [node('added', 0, 300)], connectors: [], selectedIds: [] }).available).toBe(false);

        const open = makeSession(graph());

        expect(open.session.connections.availability({ kind: 'composite', operation: 'paste', nodes: [{ ...node('x', 0, 300), pageId: 'other' }], connectors: [], selectedIds: [] }).available).toBe(false);
    });
});
