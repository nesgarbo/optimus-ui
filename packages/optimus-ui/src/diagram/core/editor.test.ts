import { describe, expect, it } from 'vitest';
import { applyMatrix } from './geometry';
import { edge, makeSession, model, node, nodeOf, sample } from './session-testing';

const world = (session: ReturnType<typeof makeSession>['session'], id: string, x: number, y: number) => applyMatrix(session.geometry.nodes.get(id)!.transform, { x, y });

describe('move', () => {
    it('moves the selection by a world delta in one transaction', () => {
        const { session, store } = makeSession();

        session.select(['a', 'b']);
        const result = session.edit({ kind: 'move', delta: { x: 10, y: 5 } });

        expect(result.status).toBe('committed');
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 10, y: 5 });
        expect(nodeOf(store, 'b').bounds).toMatchObject({ x: 210, y: 5 });
        expect(store.historySize).toBe(1);
        expect(session.undo().status).toBe('committed');
        expect(nodeOf(store, 'b').bounds).toMatchObject({ x: 200, y: 0 });
    });

    it('uses an explicit ID list without selecting it', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'move', delta: { x: 1, y: 1 } }, ['c']);

        expect(nodeOf(store, 'c').bounds).toMatchObject({ x: 401, y: 1 });
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });

    it('treats a zero move as a no-op without a history entry', () => {
        const { session, store } = makeSession();

        expect(session.edit({ kind: 'move', delta: { x: 0, y: 0 } }, ['a']).status).toBe('noop');
        expect(store.historySize).toBe(0);
    });

    it('rejects non-finite movement and unknown or empty targets', () => {
        const { session } = makeSession();

        expect(session.edit({ kind: 'move', delta: { x: NaN, y: 0 } }, ['a']).status).toBe('rejected');
        expect(session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['ghost']).status).toBe('rejected');
        expect(session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, []).status).toBe('rejected');
        expect(session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['ab']).status).toBe('rejected');
    });

    it('moves a parent and its selected child once, not twice', () => {
        const input = model([node('p', 0, 0, { container: {} }), node('k', 10, 10, { parentId: 'p' })]);
        const { session, store } = makeSession(input);

        session.edit({ kind: 'move', delta: { x: 20, y: 0 } }, ['p', 'k']);

        expect(nodeOf(store, 'p').bounds.x).toBe(20);
        expect(nodeOf(store, 'k').bounds.x).toBe(10);
    });

    it('converts the world delta into the parent space of a rotated container', () => {
        const input = model([node('p', 0, 0, { container: {}, rotation: 90 }), node('k', 10, 10, { parentId: 'p' })]);
        const { session, store } = makeSession(input);
        const before = world(session, 'k', 0, 0);

        session.edit({ kind: 'move', delta: { x: 30, y: 0 } }, ['k']);

        const after = world(session, 'k', 0, 0);

        expect(after.x - before.x).toBeCloseTo(30, 6);
        expect(after.y - before.y).toBeCloseTo(0, 6);
        expect(nodeOf(store, 'k').bounds.x).toBeCloseTo(10, 6);
        expect(nodeOf(store, 'k').bounds.y).toBeCloseTo(-20, 6);
    });

    it('rejects an independent move of an attached node but moves it with its host', () => {
        const input = model([node('host'), node('badge', 0, -30, { attachment: { nodeId: 'host', side: 'top', offset: 0.5 } })]);
        const { session } = makeSession(input);

        expect(session.edit({ kind: 'move', delta: { x: 5, y: 0 } }, ['badge']).status).toBe('rejected');
        expect(session.edit({ kind: 'move', delta: { x: 5, y: 0 } }, ['host', 'badge']).status).toBe('committed');
    });
});

describe('resize', () => {
    it('scales from the north-west anchor by default', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'resize', scaleX: 2, scaleY: 3 }, ['a']);

        expect(nodeOf(store, 'a').bounds).toEqual({ x: 0, y: 0, width: 200, height: 150 });
    });

    it('keeps the chosen anchor fixed', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'resize', scaleX: 2, scaleY: 1, anchor: 'se' }, ['a']);
        expect(nodeOf(store, 'a').bounds).toEqual({ x: -100, y: 0, width: 200, height: 50 });

        session.edit({ kind: 'resize', scaleX: 1, scaleY: 2, anchor: 'center' }, ['b']);
        expect(nodeOf(store, 'b').bounds).toEqual({ x: 200, y: -25, width: 100, height: 100 });
    });

    it('keeps the opposite corner fixed in world space for a rotated node', () => {
        const { session } = makeSession(model([node('r', 100, 100, { rotation: 30 })]));
        const corner = world(session, 'r', 0, 0);

        session.edit({ kind: 'resize', scaleX: 2, scaleY: 1.5, anchor: 'nw' }, ['r']);

        const after = world(session, 'r', 0, 0);

        expect(after.x).toBeCloseTo(corner.x, 6);
        expect(after.y).toBeCloseTo(corner.y, 6);
        expect(session.geometry.nodes.get('r')!.localBounds.width).toBe(200);
    });

    it('rejects invalid scales and does not clamp out-of-range sizes', () => {
        const constraints = new Map([['a', { minWidth: 50, maxWidth: 150, minHeight: 20, maxHeight: 60 }]]);
        const { session, store } = makeSession(sample(), { editingOptions: { constraints } });

        for (const [sx, sy] of [
            [0, 1],
            [-1, 1],
            [NaN, 1],
            [1, Infinity]
        ])
            expect(session.edit({ kind: 'resize', scaleX: sx, scaleY: sy }, ['a']).status).toBe('rejected');

        expect(session.edit({ kind: 'resize', scaleX: 1.6, scaleY: 1 }, ['a']).status).toBe('rejected');
        expect(session.edit({ kind: 'resize', scaleX: 0.4, scaleY: 1 }, ['a']).status).toBe('rejected');
        expect(nodeOf(store, 'a').bounds.width).toBe(100);
        expect(session.edit({ kind: 'resize', scaleX: 1.5, scaleY: 1 }, ['a']).status).toBe('committed');
        expect(nodeOf(store, 'a').bounds.width).toBe(150);
    });

    it('applies the minimum size of one world unit by default', () => {
        const { session } = makeSession();

        expect(session.edit({ kind: 'resize', scaleX: 0.005, scaleY: 1 }, ['a']).status).toBe('rejected');
    });

    it('preserves the aspect with the greatest change, X winning a tie', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'resize', scaleX: 1.5, scaleY: 2, preserveAspect: true }, ['a']);
        expect(nodeOf(store, 'a').bounds).toMatchObject({ width: 200, height: 100 });

        session.edit({ kind: 'resize', scaleX: 1.2, scaleY: 0.5, preserveAspect: true }, ['b']);
        expect(nodeOf(store, 'b').bounds).toMatchObject({ width: 50, height: 25 });
    });

    it('preserves the aspect for nodes whose constraint asks for it', () => {
        const { session, store } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { aspectRatio: true }]]) } });

        session.edit({ kind: 'resize', scaleX: 2, scaleY: 1 }, ['a']);

        expect(nodeOf(store, 'a').bounds).toMatchObject({ width: 200, height: 100 });
    });

    it('scales several nodes around an anchor of their combined frame', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'resize', scaleX: 0.5, scaleY: 1, anchor: 'nw' }, ['a', 'b']);

        // Centers 50 and 250 move to 25 and 125 around the fixed left edge of the 0..300 frame.
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 0, width: 50 });
        expect(nodeOf(store, 'b').bounds).toMatchObject({ x: 100, width: 50 });
    });
});

describe('rotate', () => {
    it('turns a lone node around its own center and keeps its position', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'rotate', degrees: 30 }, ['a']);

        expect(nodeOf(store, 'a').rotation).toBe(30);
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 0, y: 0 });
    });

    it('turns several nodes around the center of their combined bounds', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'rotate', degrees: 180 }, ['a', 'b']);

        // The frame is 0..300 wide, so a half turn swaps the two nodes' places.
        expect(nodeOf(store, 'a').bounds.x).toBeCloseTo(200, 6);
        expect(nodeOf(store, 'b').bounds.x).toBeCloseTo(0, 6);
        expect(nodeOf(store, 'a').rotation).toBe(180);
        expect(nodeOf(store, 'b').rotation).toBe(180);
    });

    it('accepts an explicit finite center and rejects a bad angle', () => {
        const { session, store } = makeSession();

        expect(session.edit({ kind: 'rotate', degrees: 90, center: { x: 0, y: 0 } }, ['b']).status).toBe('committed');
        expect(nodeOf(store, 'b').bounds.x).toBeCloseTo(-75, 6);
        expect(nodeOf(store, 'b').bounds.y).toBeCloseTo(225, 6);
        expect(session.edit({ kind: 'rotate', degrees: NaN }, ['a']).status).toBe('rejected');
        expect(session.edit({ kind: 'rotate', degrees: 5, center: { x: NaN, y: 0 } }, ['a']).status).toBe('rejected');
    });

    it('rotates a child within its owner by its local angle', () => {
        const input = model([node('p', 0, 0, { container: {}, rotation: 20 }), node('k', 10, 10, { parentId: 'p' })]);
        const { session, store } = makeSession(input);

        session.edit({ kind: 'rotate', degrees: 15 }, ['p', 'k']);

        expect(nodeOf(store, 'p').rotation).toBe(35);
        expect(nodeOf(store, 'k').rotation).toBe(0);
    });
});

describe('align and distribute', () => {
    it('aligns to the edges of the union of the selected roots', () => {
        const input = model([node('a', 0, 0), node('b', 200, 40), node('c', 400, 100, { bounds: { x: 400, y: 100, width: 60, height: 20 } })]);
        const { session, store } = makeSession(input);

        session.edit({ kind: 'align', axis: 'y', edge: 'start' }, ['a', 'b', 'c']);
        expect(['a', 'b', 'c'].map((id) => nodeOf(store, id).bounds.y)).toEqual([0, 0, 0]);

        session.edit({ kind: 'align', axis: 'x', edge: 'end' }, ['a', 'b', 'c']);
        expect(nodeOf(store, 'a').bounds.x + 100).toBe(460);
        expect(nodeOf(store, 'c').bounds.x + 60).toBe(460);

        session.edit({ kind: 'align', axis: 'y', edge: 'center' }, ['a', 'c']);
        expect(nodeOf(store, 'c').bounds.y + 10).toBe(nodeOf(store, 'a').bounds.y + 25);
    });

    it('needs two nodes to align and three to distribute', () => {
        const { session } = makeSession();

        expect(session.availability({ kind: 'align', axis: 'x', edge: 'start' }, ['a']).available).toBe(false);
        expect(session.availability({ kind: 'distribute', axis: 'x' }, ['a', 'b']).available).toBe(false);
        expect(session.availability({ kind: 'distribute', axis: 'x' }, ['a', 'b', 'c']).available).toBe(true);
    });

    it('distributes with equal gaps between sorted bodies', () => {
        const input = model([node('a', 0, 0), node('b', 110, 0), node('c', 400, 0)]);
        const { session, store } = makeSession(input);

        session.edit({ kind: 'distribute', axis: 'x' }, ['c', 'a', 'b']);

        expect(nodeOf(store, 'b').bounds.x).toBe(200);
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(nodeOf(store, 'c').bounds.x).toBe(400);
        expect(session.edit({ kind: 'distribute', axis: 'x' }, ['a', 'b', 'c']).status).toBe('noop');
    });

    it('produces a negative gap for a crowded selection instead of failing', () => {
        const input = model([node('a', 0, 0), node('b', 20, 0), node('c', 150, 0)]);
        const { session, store } = makeSession(input);

        expect(session.edit({ kind: 'distribute', axis: 'x' }, ['a', 'b', 'c']).status).toBe('committed');
        expect(nodeOf(store, 'b').bounds.x).toBe(75);
    });
});

describe('order', () => {
    const stack = () => model([node('n1'), node('n2'), node('n3'), node('n4')], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3')]);

    it('moves to the front and back', () => {
        const { session, store } = makeSession(stack());

        session.edit({ kind: 'order', direction: 'front' }, ['n1', 'n2']);
        expect(store.getOrder('nodes')).toEqual(['n3', 'n4', 'n1', 'n2']);

        session.edit({ kind: 'order', direction: 'back' }, ['n4']);
        expect(store.getOrder('nodes')).toEqual(['n4', 'n3', 'n1', 'n2']);
    });

    it('moves one step and keeps the relative order of the selection', () => {
        const { session, store } = makeSession(stack());

        session.edit({ kind: 'order', direction: 'forward' }, ['n1', 'n2']);
        expect(store.getOrder('nodes')).toEqual(['n3', 'n1', 'n2', 'n4']);

        session.edit({ kind: 'order', direction: 'backward' }, ['n2']);
        expect(store.getOrder('nodes')).toEqual(['n3', 'n2', 'n1', 'n4']);
    });

    it('reorders nodes and connectors independently', () => {
        const { session, store } = makeSession(stack());

        session.edit({ kind: 'order', direction: 'front' }, ['e1', 'n1']);

        expect(store.getOrder('connectors')).toEqual(['e2', 'e1']);
        expect(store.getOrder('nodes')).toEqual(['n2', 'n3', 'n4', 'n1']);
    });

    it('stays inside the layer and reports a no-op without a history entry', () => {
        const input = model([node('x1'), node('y1', 0, 0, { layerId: 'upper' }), node('x2')], [], {
            layers: [
                { id: 'layer', pageId: 'page', name: 'A' },
                { id: 'upper', pageId: 'page', name: 'B' }
            ]
        });
        const { session, store } = makeSession(input);

        session.edit({ kind: 'order', direction: 'front' }, ['x1']);
        // x1 and x2 swap their slots; y1 stays where it was.
        expect(store.getOrder('nodes')).toEqual(['x2', 'y1', 'x1']);

        expect(session.edit({ kind: 'order', direction: 'front' }, ['x1']).status).toBe('noop');
        expect(store.historySize).toBe(1);
    });
});

describe('delete and duplicate', () => {
    it('deletes with the connectors and descendants the model needs removed', () => {
        const input = model([node('p', 0, 0, { container: {} }), node('k', 5, 5, { parentId: 'p' }), node('o', 300, 0)], [edge('ko', 'k', 'o')]);
        const { session, store } = makeSession(input);

        expect(session.edit({ kind: 'delete' }, ['p']).status).toBe('committed');
        expect(store.getRecord('nodes', 'k')).toBeUndefined();
        expect(store.getRecord('connectors', 'ko')).toBeUndefined();
        expect(store.getRecord('nodes', 'o')).toBeDefined();
        expect(store.historySize).toBe(1);
    });

    it('rejects a delete when a cascaded record is protected', () => {
        const { session, store } = makeSession(sample(), { editingOptions: { constraints: new Map([['ab', { delete: false }]]) } });

        expect(session.edit({ kind: 'delete' }, ['a']).status).toBe('rejected');
        expect(store.getRecord('nodes', 'a')).toBeDefined();
    });

    it('duplicates the selected graph with new IDs and selects the copies', () => {
        const { session, store } = makeSession();

        const result = session.edit({ kind: 'duplicate', offset: { x: 10, y: 10 } }, ['a', 'b', 'ab']);

        expect(result.status).toBe('committed');
        expect(result.createdIds?.length).toBe(3);
        expect(store.getSnapshot().nodes.length).toBe(5);
        expect(store.getSnapshot().connectors.length).toBe(2);
        expect(new Set(session.getSnapshot().selectedIds)).toEqual(new Set(result.createdIds));
        expect(session.geometry.nodes.get(result.createdIds!.find((id) => store.getRecord('nodes', id))!)!.worldBounds.x).toBe(10);
    });

    it('does not duplicate into a locked layer', () => {
        const input = model([node('a')], [], { layers: [{ id: 'layer', pageId: 'page', name: 'L', locked: true }] });
        const { session } = makeSession(input);

        expect(session.availability({ kind: 'duplicate' }, ['a']).available).toBe(false);
    });
});

describe('policy', () => {
    it('blocks every edit when read-only but keeps selection and navigation', () => {
        const { session, store } = makeSession(sample(), { editingOptions: { readOnly: true } });

        session.select(['a']);
        session.panBy(5, 5);

        for (const command of [{ kind: 'move', delta: { x: 1, y: 0 } }, { kind: 'delete' }, { kind: 'rotate', degrees: 5 }, { kind: 'duplicate' }] as const) {
            expect(session.availability(command).available).toBe(false);
            expect(session.edit(command).status).toBe('rejected');
        }

        expect(session.getSnapshot().selectedIds).toEqual(['a']);
        expect(store.revision).toBe(0);
    });

    it('applies per-record flags, locks and constraints', () => {
        const constraints = new Map([
            ['a', { move: false, resize: false }],
            ['b', { locked: true }]
        ]);
        const { session } = makeSession(sample(), { editingOptions: { constraints } });

        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['a']).available).toBe(false);
        expect(session.availability({ kind: 'resize', scaleX: 2, scaleY: 1 }, ['a']).available).toBe(false);
        expect(session.availability({ kind: 'rotate', degrees: 5 }, ['a']).available).toBe(true);
        expect(session.availability({ kind: 'rotate', degrees: 5 }, ['b']).available).toBe(false);
        expect(session.availability({ kind: 'delete' }, ['b']).diagnostics[0].message).toMatch(/locked/);
    });

    it('lets a locked ancestor block its descendants but not inherit operation flags', () => {
        const input = model([node('p', 0, 0, { container: {} }), node('k', 5, 5, { parentId: 'p' })]);
        const flagged = makeSession(input, { editingOptions: { constraints: new Map([['p', { move: false }]]) } });
        const locked = makeSession(input, { editingOptions: { constraints: new Map([['p', { locked: true }]]) } });

        expect(flagged.session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['k']).available).toBe(true);
        expect(locked.session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['k']).available).toBe(false);
    });

    it('rejects the whole transform when one affected descendant is constrained', () => {
        const input = model([node('p', 0, 0, { container: {} }), node('k', 5, 5, { parentId: 'p' })]);
        const { session } = makeSession(input, { editingOptions: { constraints: new Map([['k', { move: false }]]) } });

        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['p']).available).toBe(false);
        expect(session.availability({ kind: 'rotate', degrees: 1 }, ['p']).available).toBe(true);
    });

    it('blocks locked and hidden layers', () => {
        const layers = [
            { id: 'layer', pageId: 'page', name: 'A' },
            { id: 'locked', pageId: 'page', name: 'B', locked: true },
            { id: 'hidden', pageId: 'page', name: 'C', visible: false }
        ];
        const input = model([node('a'), node('l', 0, 0, { layerId: 'locked' }), node('h', 0, 0, { layerId: 'hidden' })], [], { layers });
        const { session } = makeSession(input);

        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['a']).available).toBe(true);
        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['l']).available).toBe(false);
        expect(session.availability({ kind: 'delete' }, ['l']).available).toBe(false);
        // Hidden layers have no visible nodes to act on at all.
        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['h']).available).toBe(false);
    });

    it('is eligibility only: execute plans again and can still reject', () => {
        const { session } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { minWidth: 90 }]]) } });

        // Availability does not look at the scale; the plan does.
        expect(session.availability({ kind: 'resize', scaleX: 0.5, scaleY: 1 }, ['a']).available).toBe(true);
        expect(session.edit({ kind: 'resize', scaleX: 0.5, scaleY: 1 }, ['a']).status).toBe('rejected');
    });

    it('is busy while a controlled proposal is pending', () => {
        const { session, store } = makeSession(sample(), {}, { mode: 'controlled' });

        const first = session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['a']);

        expect(first.status).toBe('pending');
        expect(store.pendingProposal).toBeDefined();
        expect(session.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['b']).available).toBe(false);
        expect(session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['b']).status).toBe('rejected');
    });

    it('reports the diagnostics a history replay would hit', () => {
        const { session } = makeSession();

        expect(session.editor.historyAvailability('undo').available).toBe(false);
        session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['a']);
        expect(session.editor.historyAvailability('undo').available).toBe(true);
        expect(session.editor.historyAvailability('redo').available).toBe(false);
    });

    it('offers shared checks for other editors', () => {
        const { session } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { connect: false }]]) } });

        expect(session.editor.connectionPermission(['a'], 'connect').available).toBe(false);
        expect(session.editor.connectionPermission(['b'], 'connect').available).toBe(true);
        expect(session.editor.creationAvailability('layer').available).toBe(true);
        expect(session.editor.creationAvailability('missing').available).toBe(false);
        expect(session.editor.permission(['a'], 'structure').available).toBe(true);
    });
});

describe('preview lifecycle', () => {
    it('previews through the geometry cache and commits once on finish', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        expect(session.beginEdit({ kind: 'move', delta: { x: 0, y: 0 } }).status).toBe('pending');
        expect(session.updateEdit({ kind: 'move', delta: { x: 40, y: 0 } }).status).toBe('pending');
        expect(session.updateEdit({ kind: 'move', delta: { x: 90, y: 10 } }).status).toBe('pending');

        expect(session.geometry.nodes.get('a')!.worldBounds).toMatchObject({ x: 90, y: 10 });
        expect(session.geometry.nodes.get('a')!.sizeSource).toBe('preview');
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(store.revision).toBe(0);

        expect(session.finishEdit().status).toBe('committed');
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 90, y: 10 });
        expect(store.historySize).toBe(1);
        expect(session.geometry.nodes.get('a')!.sizeSource).toBe('model');
    });

    it('moves attached connectors along with a preview', () => {
        const { session } = makeSession();

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 0, y: 100 } });

        expect(session.geometry.connectors.get('ab')!.source.y).toBeCloseTo(100, 6);
        session.editor.cancel();
        expect(session.geometry.connectors.get('ab')!.source.y).toBeCloseTo(25, 6);
    });

    it('cancel discards the preview with no history entry', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 40, y: 0 } });

        expect(session.editor.cancel()?.status).toBe('cancelled');
        expect(session.editor.cancel()).toBeUndefined();
        expect(store.revision).toBe(0);
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
    });

    it('keeps the last valid frame when an update is rejected', () => {
        const { session } = makeSession();

        session.select(['a']);
        session.beginEdit({ kind: 'resize', scaleX: 1, scaleY: 1 });
        session.updateEdit({ kind: 'resize', scaleX: 2, scaleY: 1 });

        expect(session.updateEdit({ kind: 'resize', scaleX: -1, scaleY: 1 }).status).toBe('rejected');
        expect(session.geometry.nodes.get('a')!.localBounds.width).toBe(200);

        session.finishEdit();
        expect(session.store.getRecord('nodes', 'a')!.bounds.width).toBe(200);
    });

    it('rejects a begin the policy forbids and a non-geometry command', () => {
        const { session } = makeSession(sample(), { editingOptions: { readOnly: true } });

        session.select(['a']);
        expect(session.beginEdit({ kind: 'move', delta: { x: 1, y: 0 } }).status).toBe('rejected');
        expect(session.editor.active).toBe(false);
        expect(session.updateEdit({ kind: 'move', delta: { x: 1, y: 0 } }).status).toBe('rejected');
        expect(session.finishEdit().status).toBe('rejected');
        expect(makeSession().session.beginEdit({ kind: 'delete' }, ['a']).status).toBe('rejected');
    });

    it('reports stale when the model changed during the gesture and commits nothing', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } });
        store.transact({ id: 'foreign', origin: { kind: 'remote' }, commands: [{ kind: 'update', collection: 'nodes', id: 'c', changes: { rotation: 1 } }] });

        expect(session.finishEdit().status).toBe('stale');
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(session.geometry.nodes.get('a')!.sizeSource).toBe('model');
    });

    it('re-checks policy on finish and cancels the gesture when the policy changes', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } });
        session.configureEditing({ readOnly: true });

        expect(session.editor.active).toBe(false);
        expect(store.revision).toBe(0);
    });

    it('one preview at a time: a new begin replaces the old one', () => {
        const { session } = makeSession();

        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } }, ['a']);
        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } }, ['b']);

        expect(session.editor.activeIds).toEqual(['b']);
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
        expect(session.geometry.nodes.get('b')!.worldBounds.x).toBe(210);
    });
});

describe('shortcuts configuration', () => {
    it('exposes the legacy editing shortcuts and policy change subscription', () => {
        const shortcuts = [{ key: 'x', action: { kind: 'delete' as const } }];
        const { session } = makeSession(sample(), { editingOptions: { shortcuts } });
        let policyChanges = 0;

        session.editor.subscribePolicyChanges(() => policyChanges++);
        expect(session.editor.shortcuts).toEqual(shortcuts);
        session.configureEditing({ readOnly: false });
        expect(session.editor.shortcuts).toBeUndefined();
        expect(policyChanges).toBe(1);
    });
});
