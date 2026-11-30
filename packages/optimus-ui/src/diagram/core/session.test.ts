import { describe, expect, it, vi } from 'vitest';
import type { DiagramSessionState } from '@openng/optimus-ui/types/diagram';
import { createDiagramSession } from './session';
import { makeSession, model, node, nodeOf, sample } from './session-testing';
import { createDiagramStore } from './store';

describe('state and subscription', () => {
    it('exposes an immutable snapshot that is stable until something changes', () => {
        const { session } = makeSession();
        const a = session.getSnapshot();

        expect(session.getSnapshot()).toBe(a);
        expect(Object.isFrozen(a)).toBe(true);
        expect(a).toMatchObject({ pageId: 'page', selectedIds: [], focusedId: null, activeTool: 'select', connectionType: 'polyline', interacting: false, marquee: null, guides: [] });
        expect(a.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
        expect(a.size).toEqual({ width: 800, height: 600 });

        session.select(['a']);

        expect(session.getSnapshot()).not.toBe(a);
        expect(a.selectedIds).toEqual([]);
    });

    it('notifies subscribers, supports unsubscribe and isolates failing listeners', () => {
        const { session } = makeSession();
        const seen: DiagramSessionState['selectedIds'][] = [];
        const off = session.subscribe((s) => seen.push(s.selectedIds));

        session.subscribe(() => {
            throw new Error('boom');
        });
        session.select(['a']);
        session.select(['a']);
        off();
        session.select(['b']);

        expect(seen).toEqual([['a']]);
    });

    it('reports the model revision of the store', () => {
        const { session, store } = makeSession();

        expect(session.modelRevision).toBe(0);
        session.edit({ kind: 'move', delta: { x: 5, y: 0 } }, ['a']);

        expect(session.modelRevision).toBe(store.revision);
        expect(store.revision).toBe(1);
    });
});

describe('selection', () => {
    it('replaces, adds and toggles, ignoring unknown or hidden IDs', () => {
        const { session } = makeSession();

        session.select(['a']);
        expect(session.getSnapshot().selectedIds).toEqual(['a']);

        session.select(['b', 'ab'], 'add');
        expect(session.getSnapshot().selectedIds).toEqual(['a', 'b', 'ab']);

        session.select(['b', 'c'], 'toggle');
        expect(session.getSnapshot().selectedIds).toEqual(['a', 'ab', 'c']);

        session.select(['nope', 'a'], 'replace');
        expect(session.getSnapshot().selectedIds).toEqual(['a']);

        session.select([]);
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });

    it('omits entities on hidden layers', () => {
        const input = model([node('a'), node('h', 0, 0, { layerId: 'hidden' })], [], {
            layers: [
                { id: 'layer', pageId: 'page', name: 'L' },
                { id: 'hidden', pageId: 'page', name: 'H', visible: false }
            ]
        });
        const { session } = makeSession(input);

        session.select(['a', 'h']);

        expect(session.getSnapshot().selectedIds).toEqual(['a']);
    });

    it('selects all visible nodes and connectors', () => {
        const { session } = makeSession();

        session.selectAll();

        expect(new Set(session.getSnapshot().selectedIds)).toEqual(new Set(['a', 'b', 'c', 'ab']));
    });

    it('never creates an undo entry', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.focus('b');
        session.panBy(10, 10);
        session.zoomAt(2);
        session.setTool('pan');

        expect(store.historySize).toBe(0);
        expect(store.revision).toBe(0);
    });

    it('drops selection and focus of removed records after a commit', () => {
        const { session, store } = makeSession();

        session.select(['a', 'c']);
        session.focus('c');
        store.transact({
            id: 't1',
            origin: { kind: 'api' },
            commands: [
                { kind: 'remove', collection: 'connectors', id: 'ab' },
                { kind: 'remove', collection: 'nodes', id: 'c' }
            ]
        });

        expect(session.getSnapshot().selectedIds).toEqual(['a']);
        expect(session.getSnapshot().focusedId).toBeNull();
    });

    it('restores the selection and focus when an undo reintroduces deleted records', () => {
        const { session } = makeSession();

        session.select(['a', 'b']);
        session.focus('b');
        expect(session.deleteSelection().status).toBe('committed');
        expect(session.getSnapshot().selectedIds).toEqual([]);

        expect(session.undo().status).toBe('committed');
        expect(session.getSnapshot().selectedIds).toEqual(['a', 'b']);
        expect(session.getSnapshot().focusedId).toBe('b');
    });

    it('forgets removal memory after an import or remote commit', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.deleteSelection();
        store.transact({ id: 'r', origin: { kind: 'remote' }, commands: [{ kind: 'update', collection: 'nodes', id: 'b', changes: { rotation: 10 } }] });
        session.undo();

        expect(session.getSnapshot().selectedIds).toEqual([]);
    });

    it('selects a label on its owner and clears it when the selection changes', () => {
        const input = model([node('a', 0, 0, { labels: [{ id: 'l1', text: 'Hello', position: { x: 10, y: 10 } }] }), node('b', 200, 0)]);
        const { session } = makeSession(input);

        session.selectLabel('a', 'l1');
        expect(session.getSnapshot().selectedLabel).toEqual({ ownerId: 'a', labelId: 'l1' });
        expect(session.getSnapshot().selectedIds).toEqual(['a']);

        session.selectLabel('a', 'missing');
        expect(session.getSnapshot().selectedLabel).toEqual({ ownerId: 'a', labelId: 'l1' });

        session.select(['b']);
        expect(session.getSnapshot().selectedLabel).toBeNull();
    });
});

describe('focus and navigation', () => {
    it('focuses visible entities without selecting them', () => {
        const { session } = makeSession();

        session.focus('b');
        expect(session.getSnapshot()).toMatchObject({ focusedId: 'b', selectedIds: [] });

        session.focus('missing');
        expect(session.getSnapshot().focusedId).toBe('b');

        session.focus(null);
        expect(session.getSnapshot().focusedId).toBeNull();
    });

    it('moves next and previous in paint order with wrap-around', () => {
        const { session } = makeSession();
        const order = session.geometry.orderedIds;

        expect(session.navigate('next')).toBe(order[0]);
        expect(session.navigate('next')).toBe(order[1]);
        expect(session.navigate('previous')).toBe(order[0]);
        expect(session.navigate('previous')).toBe(order[order.length - 1]);
        expect(session.navigate('next')).toBe(order[0]);
    });

    it('navigates spatially with the arrows', () => {
        const { session } = makeSession();

        session.focus('a');
        // The connector between the two nodes is an item of its own and sits closest.
        expect(session.navigate('right')).toBe('ab');
        expect(session.navigate('right')).toBe('b');
        expect(session.navigate('right')).toBe('c');
        expect(session.navigate('right')).toBeNull();
        expect(session.navigate('left')).toBe('b');
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });

    it('follows a connection toward its source and target', () => {
        const { session } = makeSession();

        session.focus('ab');
        expect(session.navigate('target')).toBe('b');
        expect(session.navigate('source')).toBe('ab');
        expect(session.navigate('source')).toBe('a');
    });

    it('reveals an off-screen target without selecting it', () => {
        const { session } = makeSession(model([node('a', 0, 0), node('far', 5000, 0)]));

        session.focus('a');
        session.navigate('right');

        expect(session.getSnapshot().focusedId).toBe('far');
        expect(session.getSnapshot().viewport.x).toBeLessThan(-4000);
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });
});

describe('tools and preferences', () => {
    it('switches tools and ignores no-op changes', () => {
        const { session } = makeSession();
        const listener = vi.fn();

        session.subscribe(listener);
        session.setTool('pan');
        session.setTool('pan');

        expect(session.getSnapshot().activeTool).toBe('pan');
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('changing the connection type cancels a connection preview', () => {
        const { session } = makeSession();

        session.connections.begin({ kind: 'node', nodeId: 'a' }, { x: 10, y: 10 });
        expect(session.connections.active).toBe(true);

        session.setConnectionType('bezier');

        expect(session.getSnapshot().connectionType).toBe('bezier');
        expect(session.connections.active).toBe(false);
        expect(session.connections.getSnapshot().status).toBe('cancelled');

        session.setConnectionType('nope' as never);
        expect(session.getSnapshot().connectionType).toBe('bezier');
    });

    it('applies aid options with their defaults and clears guides', () => {
        const { session } = makeSession();

        expect(session.aidOptions).toMatchObject({ grid: false, snap: false, gridSize: 20, tolerance: 6, geometry: true, ports: true, maxCandidates: 128 });
        session.configureAids({ snap: true, grid: true, gridSize: 10, maxCandidates: 9999 });

        expect(session.aidOptions).toMatchObject({ snap: true, grid: true, gridSize: 10, maxCandidates: 512 });
    });

    it('pins and unpins IDs and tracks the active editor and navigation target', () => {
        const { session } = makeSession();

        session.pin(['a', 'b']);
        session.pin(['a']);
        expect(session.pinnedIds).toEqual(['a', 'b']);
        session.unpin(['a']);
        expect(session.pinnedIds).toEqual(['b']);
        session.unpin();
        expect(session.pinnedIds).toEqual([]);

        session.setActiveEditor('inspector');
        expect(session.getSnapshot().activeEditorId).toBe('inspector');

        session.navigationRequest = { pageId: 'page', nodeId: 'a' };
        expect(session.navigationRequest).toEqual({ pageId: 'page', nodeId: 'a' });
        session.navigationRequest = null;
        expect(session.navigationRequest).toBeNull();
        expect(session.navigationTarget('a')).toBeNull();
    });

    it('configure applies several option groups at once', () => {
        const { session } = makeSession();

        session.configure({ navigationOptions: { minZoom: 0.5, maxZoom: 2 }, editingOptions: { readOnly: true }, aidOptions: { snap: true }, connectionType: 'orthogonal', portHitRadius: 10, size: { width: 400, height: 300 } });

        expect(session.getSnapshot()).toMatchObject({ connectionType: 'orthogonal', size: { width: 400, height: 300 } });
        expect(session.editor.readOnly).toBe(true);
        expect(session.aidOptions.snap).toBe(true);
        session.zoomAt(10);
        expect(session.getSnapshot().viewport.zoom).toBe(2);
    });
});

describe('viewport', () => {
    it('converts coordinates through the camera', () => {
        const { session } = makeSession();

        session.panBy(20, 10);
        session.zoomAt(2, { x: 20, y: 10 });

        expect(session.worldToScreen({ x: 0, y: 0 })).toEqual({ x: 20, y: 10 });
        expect(session.screenToWorld({ x: 220, y: 110 })).toEqual({ x: 100, y: 50 });
    });

    it('resizes without refitting and ignores invalid sizes', () => {
        const { session } = makeSession();

        session.panBy(5, 5);
        session.resize(1000, 700);
        session.resize(-1, 5);

        expect(session.getSnapshot().size).toEqual({ width: 1000, height: 700 });
        expect(session.getSnapshot().viewport).toEqual({ x: 5, y: 5, zoom: 1 });
    });

    it('fits the whole scene, a selection and reports false when empty', () => {
        const { session } = makeSession();

        expect(session.fit()).toBe(true);
        const all = session.getSnapshot().viewport.zoom;

        expect(session.fit(['a'])).toBe(true);
        expect(session.getSnapshot().viewport.zoom).toBeGreaterThan(all);
        expect(session.fit(['missing'])).toBe(false);
        expect(makeSession(model([])).session.fit()).toBe(false);
    });

    it('honors fitMaxZoom in fit but not in manual zoom', () => {
        const { session } = makeSession(sample(), { navigationOptions: { fitMaxZoom: 1.15 } });

        session.fit(['a']);
        expect(session.getSnapshot().viewport.zoom).toBe(1.15);
        session.zoomAt(3);
        expect(session.getSnapshot().viewport.zoom).toBe(3);
    });

    it('frames and reveals a target without selecting it', () => {
        const { session } = makeSession();

        expect(session.frame('c')).toBe(true);
        expect(session.frame('missing')).toBe(false);
        expect(session.frame('c', { minZoom: -1 })).toBe(false);

        session.zoomAt(1);
        expect(session.reveal('c')).toBe(true);
        expect(session.worldToScreen({ x: 450, y: 25 })).toEqual({ x: 400, y: 300 });
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });

    it('keeps the view inside scroll bounds', () => {
        const { session } = makeSession(sample(), { navigationOptions: { scrollBounds: { x: -40, y: -40, width: 760, height: 360 } } });

        // Smaller than the viewport at zoom 1: centered, so panning cannot move it.
        session.panBy(5000, 5000);
        expect(session.getSnapshot().viewport.x).toBe(60);

        session.zoomAt(2);
        session.panBy(5000, 5000);
        expect(session.getSnapshot().viewport).toEqual({ x: 80, y: 80, zoom: 2 });
    });

    it('pans with the wheel and zooms around the pointer with the command key', () => {
        const { session } = makeSession();

        session.wheel({ point: { x: 100, y: 100 }, deltaX: 10, deltaY: 20 });
        expect(session.getSnapshot().viewport).toEqual({ x: -10, y: -20, zoom: 1 });

        session.wheel({ point: { x: 100, y: 100 }, deltaX: 0, deltaY: -100, command: true });
        expect(session.getSnapshot().viewport.zoom).toBeGreaterThan(1);
        const world = session.screenToWorld({ x: 100, y: 100 });

        expect(world.x).toBeCloseTo(110, 6);
        expect(world.y).toBeCloseTo(120, 6);
    });
});

describe('geometry cache', () => {
    it('follows commits incrementally', () => {
        const { session } = makeSession();

        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
        session.edit({ kind: 'move', delta: { x: 30, y: 0 } }, ['a']);

        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(30);
        expect(session.geometry.revision).toBeGreaterThan(0);
    });

    it('shows a store preview and drops it when it ends', () => {
        const { session, store } = makeSession();

        store.beginPreview('p', 'a', { bounds: { x: 77, y: 0, width: 100, height: 50 }, rotation: 0 });
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(77);
        store.cancelPreview('p');
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
    });

    it('keeps session previews when scene options are replaced', () => {
        const { session } = makeSession();

        session.beginEdit({ kind: 'move', delta: { x: 40, y: 0 } }, ['a']);
        session.configureScene({ labelMeasurements: new Map() });

        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(40);
        session.editor.cancel();
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
    });
});

describe('pages', () => {
    const twoPages = () =>
        model([node('a'), node('p2', 0, 0, { pageId: 'second', layerId: 'layer2' })], [], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });

    it('switches page: new scene, cleared selection and camera, same history', () => {
        const { session, store } = makeSession(twoPages());

        session.select(['a']);
        session.panBy(50, 50);
        expect(session.setPage('second')).toBe(true);

        expect(session.pageId).toBe('second');
        expect(session.getSnapshot()).toMatchObject({ pageId: 'second', selectedIds: [], viewport: { x: 0, y: 0, zoom: 1 } });
        expect(session.geometry.nodes.has('p2')).toBe(true);
        expect(session.geometry.nodes.has('a')).toBe(false);
        expect(store.historySize).toBe(0);

        expect(session.setPage('missing')).toBe(false);
        expect(session.pageId).toBe('second');
    });

    it('cancels a running gesture when the page changes', () => {
        const { session } = makeSession(twoPages());

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } });
        session.setPage('second');

        expect(session.editor.active).toBe(false);
        expect(session.geometry.nodes.size).toBe(1);
    });
});

describe('history', () => {
    it('undoes and redoes through the editor policy', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'move', delta: { x: 10, y: 0 } }, ['a']);
        expect(session.undo().status).toBe('committed');
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(session.redo().status).toBe('committed');
        expect(nodeOf(store, 'a').bounds.x).toBe(10);
        expect(session.redo().status).toBe('rejected');
    });

    it('blocks replay in read-only mode and under a locked record', () => {
        const { session, store } = makeSession();

        session.edit({ kind: 'move', delta: { x: 10, y: 0 } }, ['a']);
        session.configureEditing({ constraints: new Map([['a', { locked: true }]]) });
        expect(session.undo().status).toBe('rejected');
        expect(store.canUndo).toBe(true);

        session.configureEditing({ readOnly: true });
        expect(session.undo().status).toBe('rejected');

        session.configureEditing({});
        expect(session.undo().status).toBe('committed');
    });

    it('drops a running edit before replaying', () => {
        const { session } = makeSession();

        session.edit({ kind: 'move', delta: { x: 10, y: 0 } }, ['a']);
        session.select(['b']);
        session.beginEdit({ kind: 'move', delta: { x: 5, y: 0 } });
        session.undo();

        expect(session.editor.active).toBe(false);
    });
});

describe('dispose', () => {
    it('disposes the editors before its own wiring and turns every call into a no-op', () => {
        const { session, store } = makeSession();
        const order: string[] = [];

        session.select(['a']);
        session.beginEdit({ kind: 'move', delta: { x: 10, y: 0 } });
        const spy = vi.spyOn(session.editor, 'dispose').mockImplementation(() => void order.push('editor'));
        const cancel = vi.spyOn(store, 'cancelPreview');
        const listener = vi.fn();

        session.subscribe(listener);
        session.dispose();
        order.push('done');
        session.dispose();

        expect(order).toEqual(['editor', 'done']);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(cancel).not.toHaveBeenCalled();

        session.select(['b']);
        session.setTool('pan');
        expect(session.beginPointer({ id: 1, type: 'mouse', point: { x: 1, y: 1 } })).toBe(false);
        expect(session.edit({ kind: 'delete' }).status).toBe('rejected');
        expect(session.undo().status).toBe('rejected');
        expect(listener).not.toHaveBeenCalled();
    });

    it('stops reacting to commits after dispose and leaves the store usable', () => {
        const { session, store } = makeSession();

        session.dispose();
        const result = store.transact({ id: 'x', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'a', changes: { rotation: 5 } }] });

        expect(result.status).toBe('committed');
        expect(store.getRecord('nodes', 'a')!.rotation).toBe(5);
    });

    it('does not fail when the store is disposed first', () => {
        const made = createDiagramStore(sample());

        if (!made.ok) throw new Error('invalid');

        const session = createDiagramSession(made.value, 'page');

        made.value.dispose();

        expect(() => session.dispose()).not.toThrow();
    });
});

describe('two sessions on one store', () => {
    it('never reuse transaction IDs and see each other’s commits', () => {
        const made = createDiagramStore(sample());

        if (!made.ok) throw new Error('invalid');

        const one = createDiagramSession(made.value, 'page');
        const two = createDiagramSession(made.value, 'page');

        expect(one.edit({ kind: 'move', delta: { x: 5, y: 0 } }, ['a']).status).toBe('committed');
        expect(two.edit({ kind: 'move', delta: { x: 5, y: 0 } }, ['a']).status).toBe('committed');
        expect(two.geometry.nodes.get('a')!.worldBounds.x).toBe(10);
        expect(one.geometry.nodes.get('a')!.worldBounds.x).toBe(10);
    });
});
