import { describe, expect, it } from 'vitest';
import type { DiagramModel, DiagramSession } from '@openng/optimus-ui/types/diagram';
import { edge, makeSession, model, mouse, node, nodeOf, sample } from './session-testing';

const drag = (session: DiagramSession, from: [number, number], to: [number, number], extra: Parameters<typeof mouse>[3] = {}, via?: [number, number][]) => {
    expect(session.beginPointer(mouse(1, from[0], from[1], extra))).toBe(true);

    for (const p of via ?? []) session.movePointer(mouse(1, p[0], p[1], extra));

    session.movePointer(mouse(1, to[0], to[1], extra));
    session.endPointer(mouse(1, to[0], to[1], extra));
};

const ported = (): DiagramModel =>
    model(
        [
            node('a', 0, 0, { ports: [{ id: 'a-out', position: { x: 1, y: 0.5 }, mode: 'dynamic', direction: 'out', connectionType: 'flow' }] }),
            node('b', 300, 0, {
                ports: [
                    { id: 'b-in', position: { x: 0, y: 0.5 }, mode: 'dynamic', direction: 'in', connectionType: 'flow', capacity: 1 },
                    { id: 'b-out', position: { x: 1, y: 0.5 }, mode: 'dynamic', direction: 'out' }
                ]
            }),
            node('c', 300, 200, { ports: [{ id: 'c-in', position: { x: 0, y: 0.5 }, mode: 'dynamic', direction: 'in', connectionType: 'data' }] })
        ],
        []
    );

describe('selection by pointer', () => {
    it('selects the clicked node and clears on empty canvas', () => {
        const { session } = makeSession();

        drag(session, [50, 25], [50, 25]);
        expect(session.getSnapshot().selectedIds).toEqual(['a']);

        drag(session, [250, 25], [250, 25]);
        expect(session.getSnapshot().selectedIds).toEqual(['b']);

        drag(session, [600, 400], [600, 400]);
        expect(session.getSnapshot().selectedIds).toEqual([]);
        expect(session.getSnapshot().interacting).toBe(false);
    });

    it('toggles with the additive modifier and never moves on that press', () => {
        const { session, store } = makeSession();

        drag(session, [50, 25], [50, 25]);
        drag(session, [250, 25], [300, 25], { additive: true });
        expect(session.getSnapshot().selectedIds).toEqual(['a', 'b']);
        expect(nodeOf(store, 'b').bounds.x).toBe(200);

        drag(session, [250, 25], [250, 25], { additive: true });
        expect(session.getSnapshot().selectedIds).toEqual(['a']);
    });

    it('selects a connector by its line', () => {
        const { session } = makeSession();

        drag(session, [150, 25], [150, 25]);

        expect(session.getSnapshot().selectedIds).toEqual(['ab']);
    });

    it('ignores secondary buttons and a second pointer', () => {
        const { session } = makeSession();

        expect(session.beginPointer(mouse(1, 50, 25, { button: 2 }))).toBe(false);
        expect(session.beginPointer(mouse(1, 50, 25))).toBe(true);
        expect(session.beginPointer(mouse(2, 250, 25))).toBe(false);
        session.endPointer(mouse(1, 50, 25));
    });

    it('opens a page link on a double press', () => {
        const input = model([node('a', 0, 0, { link: { pageId: 'second' } })], [], {
            pages: [
                { id: 'page', name: 'P' },
                { id: 'second', name: 'Q' }
            ]
        });
        const { session } = makeSession(input);

        session.beginPointer(mouse(1, 50, 25, { detail: 2 }));
        session.endPointer(mouse(1, 50, 25));

        expect(session.navigationRequest).toEqual({ pageId: 'second' });
        expect(session.navigationTarget('a')).toEqual({ pageId: 'second' });
        expect(session.navigationTarget('missing')).toBeNull();
    });
});

describe('marquee', () => {
    it('selects what the rectangle touches, live, and clears the rectangle on release', () => {
        const { session } = makeSession();

        session.beginPointer(mouse(1, -20, -20));
        session.movePointer(mouse(1, 120, 80));

        expect(session.getSnapshot().marquee).toEqual({ x: -20, y: -20, width: 140, height: 100 });
        // The connector next to the node touches the rectangle too: it is an intersection query.
        expect(new Set(session.getSnapshot().selectedIds)).toEqual(new Set(['a', 'ab']));
        expect(session.getSnapshot().interacting).toBe(true);

        session.movePointer(mouse(1, 260, 80));
        expect(new Set(session.getSnapshot().selectedIds)).toEqual(new Set(['a', 'b', 'ab']));

        session.endPointer(mouse(1, 260, 80));
        expect(session.getSnapshot().marquee).toBeNull();
        expect(session.getSnapshot().selectedIds.length).toBe(3);
        expect(session.getSnapshot().interacting).toBe(false);
    });

    it('extends the previous selection with the additive modifier', () => {
        const { session } = makeSession();

        session.select(['c']);
        drag(session, [-20, -20], [120, 80], { additive: true });

        expect(new Set(session.getSnapshot().selectedIds)).toEqual(new Set(['c', 'a', 'ab']));
    });

    it('restores the starting selection when cancelled', () => {
        const { session } = makeSession();

        session.select(['c']);
        session.beginPointer(mouse(1, -20, -20, { additive: true }));
        session.movePointer(mouse(1, 120, 80, { additive: true }));
        session.cancelPointer(1);

        expect(session.getSnapshot().selectedIds).toEqual(['c']);
        expect(session.getSnapshot().marquee).toBeNull();
    });

    it('never creates history', () => {
        const { session, store } = makeSession();

        drag(session, [-20, -20], [600, 400]);

        expect(store.historySize).toBe(0);
    });
});

describe('pan', () => {
    it('pans with the pan tool, the middle button and a pan flag', () => {
        const { session } = makeSession();

        session.setTool('pan');
        drag(session, [100, 100], [130, 90]);
        expect(session.getSnapshot().viewport).toMatchObject({ x: 30, y: -10 });

        session.setTool('select');
        drag(session, [100, 100], [110, 100], { button: 1 });
        expect(session.getSnapshot().viewport.x).toBe(40);

        drag(session, [300, 300], [300, 310], { pan: true });
        expect(session.getSnapshot().viewport.y).toBe(0);
    });

    it('lets a touch drag on empty canvas pan and a touch tap clear the selection', () => {
        const { session } = makeSession();
        const touch = (x: number, y: number) => ({ id: 7, type: 'touch' as const, point: { x, y } });

        session.select(['a']);
        session.beginPointer(touch(600, 400));
        session.movePointer(touch(640, 420));
        session.endPointer(touch(640, 420));
        expect(session.getSnapshot().viewport).toMatchObject({ x: 40, y: 20 });
        expect(session.getSnapshot().selectedIds).toEqual(['a']);

        session.beginPointer(touch(600, 400));
        session.endPointer(touch(600, 400));
        expect(session.getSnapshot().selectedIds).toEqual([]);
    });
});

describe('move', () => {
    it('previews while dragging and commits one transaction on release', () => {
        const { session, store } = makeSession();

        session.beginPointer(mouse(1, 50, 25));
        session.movePointer(mouse(1, 52, 25));
        expect(session.geometry.nodes.get('a')!.sizeSource).toBe('model');

        session.movePointer(mouse(1, 90, 45));
        session.movePointer(mouse(1, 150, 85));

        expect(session.geometry.nodes.get('a')!.worldBounds).toMatchObject({ x: 100, y: 60 });
        expect(store.revision).toBe(0);
        expect(session.getSnapshot().interacting).toBe(true);

        session.endPointer(mouse(1, 150, 85));

        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 100, y: 60 });
        expect(store.revision).toBe(1);
        expect(store.historySize).toBe(1);
        expect(session.getSnapshot().interacting).toBe(false);

        session.undo();
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 0, y: 0 });
    });

    it('stays put below the drag threshold', () => {
        const { session, store } = makeSession();

        drag(session, [50, 25], [52, 26]);

        expect(store.revision).toBe(0);
    });

    it('accounts for the zoom when converting the pointer delta', () => {
        const { session, store } = makeSession();

        session.zoomAt(2, { x: 0, y: 0 });
        drag(session, [100, 50], [160, 50]);

        expect(nodeOf(store, 'a').bounds.x).toBe(30);
    });

    it('moves the whole selected group when a selected node is pressed', () => {
        const { session, store } = makeSession();

        session.select(['a', 'b']);
        drag(session, [50, 25], [80, 25]);

        expect(nodeOf(store, 'a').bounds.x).toBe(30);
        expect(nodeOf(store, 'b').bounds.x).toBe(230);
        expect(session.getSnapshot().selectedIds).toEqual(['a', 'b']);
        expect(store.historySize).toBe(1);
    });

    it('selects an unselected node first and moves only it', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        drag(session, [250, 25], [250, 125]);

        expect(session.getSnapshot().selectedIds).toEqual(['b']);
        expect(nodeOf(store, 'a').bounds.y).toBe(0);
        expect(nodeOf(store, 'b').bounds.y).toBe(100);
    });

    it('cancelling, pointer cancellation and Escape discard the preview', () => {
        const { session, store } = makeSession();

        session.beginPointer(mouse(1, 50, 25));
        session.movePointer(mouse(1, 150, 25));
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(100);
        session.cancelPointer(1);
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);

        session.beginPointer(mouse(2, 50, 25));
        session.movePointer(mouse(2, 150, 25));
        expect(session.runShortcut({ key: 'Escape' })).toBe(true);
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
        expect(session.getSnapshot().interacting).toBe(false);

        // The released pointer of a cancelled gesture does nothing.
        session.endPointer(mouse(2, 150, 25));
        expect(store.revision).toBe(0);
        expect(store.historySize).toBe(0);
    });

    it('selects but does not move in a read-only diagram or under a lock', () => {
        const readOnly = makeSession(sample(), { editingOptions: { readOnly: true } });

        drag(readOnly.session, [50, 25], [150, 25]);
        expect(readOnly.session.getSnapshot().selectedIds).toEqual(['a']);
        expect(readOnly.store.revision).toBe(0);

        const locked = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { move: false }]]) } });

        drag(locked.session, [50, 25], [150, 25]);
        expect(locked.store.revision).toBe(0);
        expect(locked.session.getSnapshot().interacting).toBe(false);
    });

    it('snaps to the geometry of another node and reports a guide, cleared on release', () => {
        const { session, store } = makeSession(model([node('a', 0, 3), node('b', 300, 0)]), { aidOptions: { snap: true, tolerance: 6 } });

        session.beginPointer(mouse(1, 50, 28));
        session.movePointer(mouse(1, 120, 28));

        expect(session.getSnapshot().guides.some((g) => g.axis === 'y' && g.kind === 'geometry')).toBe(true);
        expect(session.geometry.nodes.get('a')!.worldBounds.y).toBe(0);

        session.endPointer(mouse(1, 120, 28));
        expect(session.getSnapshot().guides).toEqual([]);
        expect(nodeOf(store, 'a').bounds).toMatchObject({ x: 70, y: 0 });
    });

    it('snaps to the grid when only the grid is on and Alt turns snapping off', () => {
        const aids = { snap: true, grid: true, gridSize: 20, geometry: false, ports: false };
        const first = makeSession(model([node('a', 0, 0)]), { aidOptions: aids });

        drag(first.session, [50, 25], [67, 38]);
        expect(nodeOf(first.store, 'a').bounds).toMatchObject({ x: 20, y: 20 });

        const second = makeSession(model([node('a', 0, 0)]), { aidOptions: aids });

        drag(second.session, [50, 25], [67, 38], { alt: true });
        expect(nodeOf(second.store, 'a').bounds).toMatchObject({ x: 17, y: 13 });
    });

    it('keeps connector geometry attached during the drag', () => {
        const { session } = makeSession();

        session.beginPointer(mouse(1, 50, 25));
        session.movePointer(mouse(1, 50, 125));

        expect(session.geometry.connectors.get('ab')!.source.y).toBeGreaterThan(90);
        session.cancelPointer();
    });
});

describe('resize handles', () => {
    it('exposes eight resize and four rotate handles at the selection frame', () => {
        const { session } = makeSession();

        expect(session.editHandles).toEqual([]);
        session.select(['a']);

        const handles = session.editHandles;

        expect(handles.filter((h) => h.id.startsWith('resize-')).length).toBe(8);
        expect(handles.filter((h) => h.id.startsWith('rotate-')).length).toBe(4);
        expect(handles.find((h) => h.id === 'resize-se')!.point).toEqual({ x: 100, y: 50 });
        expect(handles.find((h) => h.id === 'resize-n')!.point).toEqual({ x: 50, y: 0 });
        expect(handles.find((h) => h.id === 'rotate-se')!.point.x).toBeGreaterThan(100);
        expect(handles.every((h) => h.available)).toBe(true);
    });

    it('marks the handles unavailable with a reason in read-only mode and hides them for other tools', () => {
        const { session } = makeSession(sample(), { editingOptions: { readOnly: true } });

        session.select(['a']);
        expect(session.editHandles.every((h) => !h.available && h.reason.length > 0)).toBe(true);

        session.setTool('pan');
        expect(session.editHandles).toEqual([]);
    });

    it('resizes by dragging the corner opposite its anchor and commits once', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.beginPointer(mouse(1, 100, 50));
        session.movePointer(mouse(1, 130, 70));
        session.movePointer(mouse(1, 150, 80));

        expect(session.geometry.nodes.get('a')!.localBounds).toMatchObject({ width: 150, height: 80 });
        expect(store.revision).toBe(0);

        session.endPointer(mouse(1, 150, 80));

        expect(nodeOf(store, 'a').bounds).toEqual({ x: 0, y: 0, width: 150, height: 80 });
        expect(store.historySize).toBe(1);
    });

    it('resizes from the north-west corner keeping the south-east one fixed', () => {
        const { session, store } = makeSession(model([node('a', 100, 100)]));

        session.select(['a']);
        drag(session, [100, 100], [80, 90]);

        expect(nodeOf(store, 'a').bounds).toEqual({ x: 80, y: 90, width: 120, height: 60 });
    });

    it('moves only one axis for an edge handle', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        drag(session, [100, 25], [160, 80]);

        expect(nodeOf(store, 'a').bounds).toMatchObject({ width: 160, height: 50 });
    });

    it('keeps the aspect ratio with the shift key', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        drag(session, [100, 50], [200, 60], { shift: true });

        expect(nodeOf(store, 'a').bounds).toMatchObject({ width: 200, height: 100 });
    });

    it('keeps the last valid frame when the pointer crosses the anchor', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        session.beginPointer(mouse(1, 100, 50));
        session.movePointer(mouse(1, 150, 50));
        session.movePointer(mouse(1, -50, 50));

        expect(session.geometry.nodes.get('a')!.localBounds.width).toBe(150);
        session.endPointer(mouse(1, -50, 50));
        expect(nodeOf(store, 'a').bounds.width).toBe(150);
    });

    it('resizes a rotated node along its own axes', () => {
        const { session, store } = makeSession(model([node('a', 100, 100, { rotation: 90 })]));

        session.select(['a']);
        // The local south-east corner of a 90 degree node sits at world (100, 100 + ...); use the handle point.
        const handle = session.editHandles.find((h) => h.id === 'resize-se')!;

        session.beginPointer(mouse(1, handle.point.x, handle.point.y));
        session.movePointer(mouse(1, handle.point.x - 50, handle.point.y));
        session.endPointer(mouse(1, handle.point.x - 50, handle.point.y));

        // Moving along world -x is local +y for a quarter turn, so the height grows.
        expect(nodeOf(store, 'a').bounds.height).toBe(100);
        expect(nodeOf(store, 'a').bounds.width).toBe(100);
    });

    it('resizes several nodes around their combined frame', () => {
        const { session, store } = makeSession();

        session.select(['a', 'b']);
        // The union frame is 0..300 x 0..50; its south-east corner is at (300, 50).
        drag(session, [300, 50], [600, 50]);

        expect(nodeOf(store, 'a').bounds.width).toBe(200);
        // The center 250 of b moves to 500 under a double scale about the left edge, so its 200 wide body starts at 400.
        expect(nodeOf(store, 'b').bounds.x).toBeCloseTo(400, 6);
        expect(store.historySize).toBe(1);
    });

    it('can be started explicitly with beginHandle and refuses an unavailable handle', () => {
        const { session } = makeSession();

        session.select(['a']);
        expect(session.beginHandle('resize-se', mouse(1, 100, 50))).toBe(true);
        session.cancelPointer(1);
        expect(session.beginHandle('resize-nope', mouse(1, 0, 0))).toBe(false);
    });

    it('snaps the dragged corner of a single node when snapping is on', () => {
        const { session, store } = makeSession(model([node('a', 0, 0), node('b', 300, 0)]), { aidOptions: { snap: true } });

        session.select(['a']);
        drag(session, [100, 50], [297, 50]);

        expect(nodeOf(store, 'a').bounds.width).toBe(300);
    });
});

describe('rotate handles', () => {
    it('rotates around the node center by the pointer angle and flags rotating', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        const handle = session.editHandles.find((h) => h.id === 'rotate-se')!;

        session.beginPointer(mouse(1, handle.point.x, handle.point.y));
        expect(session.rotating).toBe(true);

        // The pivot is (50, 25); a quarter turn sends the pointer below the pivot to its left.
        const start = { x: handle.point.x - 50, y: handle.point.y - 25 };
        const turned = { x: 50 - start.y, y: 25 + start.x };

        session.movePointer(mouse(1, turned.x, turned.y));
        expect(session.geometry.nodes.get('a')!.sizeSource).toBe('preview');
        session.endPointer(mouse(1, turned.x, turned.y));

        expect(session.rotating).toBe(false);
        expect(nodeOf(store, 'a').rotation).toBeCloseTo(90, 6);
        expect(store.historySize).toBe(1);
    });

    it('snaps the relative angle to 15 degree steps with the shift key', () => {
        const { session, store } = makeSession();

        session.select(['a']);
        const handle = session.editHandles.find((h) => h.id === 'rotate-se')!;
        const r = Math.hypot(handle.point.x - 50, handle.point.y - 25);
        const base = Math.atan2(handle.point.y - 25, handle.point.x - 50);
        const target = base + (37 * Math.PI) / 180;

        session.beginPointer(mouse(1, handle.point.x, handle.point.y, { shift: true }));
        session.movePointer(mouse(1, 50 + r * Math.cos(target), 25 + r * Math.sin(target), { shift: true }));
        session.endPointer(mouse(1, 50 + r * Math.cos(target), 25 + r * Math.sin(target), { shift: true }));

        expect(nodeOf(store, 'a').rotation).toBe(30);
    });

    it('rotates several nodes around their combined center', () => {
        const { session, store } = makeSession();

        session.select(['a', 'b']);
        const handle = session.editHandles.find((h) => h.id === 'rotate-se')!;
        const pivot = { x: 150, y: 25 };
        const dx = handle.point.x - pivot.x;
        const dy = handle.point.y - pivot.y;

        session.beginPointer(mouse(1, handle.point.x, handle.point.y));
        session.movePointer(mouse(1, pivot.x - dx, pivot.y - dy));
        session.endPointer(mouse(1, pivot.x - dx, pivot.y - dy));

        expect(nodeOf(store, 'a').rotation).toBeCloseTo(180, 6);
        expect(nodeOf(store, 'a').bounds.x).toBeCloseTo(200, 6);
    });

    it('does not rotate a node whose rotate flag is off', () => {
        const { session } = makeSession(sample(), { editingOptions: { constraints: new Map([['a', { rotate: false }]]) } });

        session.select(['a']);
        const handle = session.editHandles.find((h) => h.id === 'rotate-se')!;

        expect(handle.available).toBe(false);
        expect(session.beginHandle(handle.id, mouse(1, handle.point.x, handle.point.y))).toBe(false);
    });
});

describe('connecting by pointer', () => {
    it('drags from a port to a compatible port: one connector, one undo step', () => {
        const { session, store } = makeSession(ported());

        session.select(['a']);
        session.beginPointer(mouse(1, 100, 25));
        session.movePointer(mouse(1, 200, 25));
        expect(session.connections.getSnapshot().status).toBe('preview');
        expect(session.connections.getSnapshot().preview).not.toBeNull();
        session.movePointer(mouse(1, 301, 26));
        expect(session.connections.getSnapshot().diagnostics).toEqual([]);
        session.endPointer(mouse(1, 301, 26));

        const created = store.getSnapshot().connectors;

        expect(created).toHaveLength(1);
        expect(created[0].source).toEqual({ kind: 'node', nodeId: 'a', portId: 'a-out' });
        expect(created[0].target).toEqual({ kind: 'node', nodeId: 'b', portId: 'b-in' });
        expect(created[0].type).toBe('polyline');
        expect(store.historySize).toBe(1);
        expect(session.getSnapshot().selectedIds).toEqual([created[0].id]);
        expect(session.connections.getSnapshot().status).toBe('committed');

        session.undo();
        expect(store.getSnapshot().connectors).toHaveLength(0);
    });

    it('rejects incompatible tags and reports diagnostics without committing', () => {
        const { session, store } = makeSession(ported());

        session.select(['a']);
        session.beginPointer(mouse(1, 100, 25));
        session.movePointer(mouse(1, 301, 226));
        expect(session.connections.getSnapshot().diagnostics[0].message).toMatch(/incompatible/);
        session.endPointer(mouse(1, 301, 226));

        expect(session.connections.getSnapshot().status).toBe('rejected');
        expect(store.getSnapshot().connectors).toHaveLength(0);
        expect(store.revision).toBe(0);
    });

    it('rejects a free endpoint by default and creates one when allowed', () => {
        const strict = makeSession(ported());

        strict.session.select(['a']);
        drag(strict.session, [100, 25], [600, 400]);
        expect(strict.session.connections.getSnapshot().status).toBe('rejected');
        expect(strict.store.getSnapshot().connectors).toHaveLength(0);

        const loose = makeSession(ported(), { connectionOptions: { allowDangling: true } });

        loose.session.select(['a']);
        drag(loose.session, [100, 25], [600, 400]);
        expect(loose.store.getSnapshot().connectors[0].target).toEqual({ kind: 'point', point: { x: 600, y: 400 } });
    });

    it('escape discards the preview with no history', () => {
        const { session, store } = makeSession(ported());

        session.select(['a']);
        session.beginPointer(mouse(1, 100, 25));
        session.movePointer(mouse(1, 200, 25));
        session.runShortcut({ key: 'Escape' });

        expect(session.connections.active).toBe(false);
        expect(session.connections.getSnapshot().status).toBe('cancelled');
        expect(store.revision).toBe(0);
    });

    it('a click on a port without travel is a cancelled drag', () => {
        const { session, store } = makeSession(ported());

        session.select(['a']);
        drag(session, [100, 25], [100, 25]);

        expect(session.connections.active).toBe(false);
        expect(store.revision).toBe(0);
    });

    it('uses the acquired endpoint when the host supplies one and skips ports with null', () => {
        const { session, store } = makeSession(ported());

        session.select(['a']);
        expect(session.beginConnectionPointer(mouse(1, 100, 25), { kind: 'node', nodeId: 'a', portId: 'a-out' })).toBe(true);
        session.moveConnectionPointer(mouse(1, 10, 10), { kind: 'node', nodeId: 'b', portId: 'b-in' });
        expect(session.connections.getSnapshot().preview).not.toBeNull();
        session.endConnectionPointer(mouse(1, 10, 10), { kind: 'node', nodeId: 'b', portId: 'b-in' });
        expect(store.getSnapshot().connectors[0].target).toMatchObject({ portId: 'b-in' });

        // `null` skips port picking: the body of b is chosen even over its input port.
        session.beginConnectionPointer(mouse(2, 100, 25), { kind: 'node', nodeId: 'a', portId: 'a-out' });
        session.moveConnectionPointer(mouse(2, 301, 26), null);
        session.endConnectionPointer(mouse(2, 301, 26), null);
        expect(store.getSnapshot().connectors[1].target).toEqual({ kind: 'node', nodeId: 'b' });
    });

    it('works with the connect tool: click the source body, then click the target body', () => {
        const { session, store } = makeSession();

        session.setTool('connect');
        session.beginPointer(mouse(1, 250, 25));
        session.endPointer(mouse(1, 250, 25));
        expect(session.connections.active).toBe(true);

        session.movePointer(mouse(1, 450, 25));
        expect(session.connections.getSnapshot().preview).not.toBeNull();

        session.beginPointer(mouse(1, 450, 25));
        session.endPointer(mouse(1, 450, 25));

        expect(store.getSnapshot().connectors.some((c) => c.source.kind === 'node' && c.source.nodeId === 'b' && c.target.kind === 'node' && c.target.nodeId === 'c')).toBe(true);
        expect(store.historySize).toBe(1);
    });

    it('activates a click connection from a keyboard endpoint', () => {
        const { session, store } = makeSession(ported());

        session.activateConnection({ kind: 'node', nodeId: 'a', portId: 'a-out' });
        expect(session.connections.active).toBe(true);
        session.hoverConnectionPointer(mouse(1, 301, 26));
        session.activateConnection({ kind: 'node', nodeId: 'b', portId: 'b-in' });

        expect(store.getSnapshot().connectors).toHaveLength(1);
    });
});

describe('editing connectors by pointer', () => {
    const wired = (type: 'straight' | 'polyline' | 'orthogonal' | 'bezier' = 'polyline', waypoints = [] as { x: number; y: number }[]) => model([node('a', 0, 0), node('b', 300, 0), node('c', 300, 200)], [edge('ab', 'a', 'b', { type, waypoints })]);

    it('drags the target handle to another node and reconnects in one transaction', () => {
        const { session, store } = makeSession(wired());

        session.select(['ab']);
        const target = session.connections.handles('ab').find((h) => h.kind === 'target')!;

        session.beginPointer(mouse(1, target.point.x, target.point.y));
        session.movePointer(mouse(1, 340, 200));
        session.movePointer(mouse(1, 350, 225));
        session.endPointer(mouse(1, 350, 225));

        expect(store.getRecord('connectors', 'ab')!.target).toEqual({ kind: 'node', nodeId: 'c' });
        expect(store.historySize).toBe(1);
    });

    it('inserts a bend by dragging a plus handle and keeps dragging that bend', () => {
        const { session, store } = makeSession(wired('polyline'));

        session.select(['ab']);
        const plus = session.connections.handles('ab').find((h) => h.kind === 'insertion')!;

        session.beginPointer(mouse(1, plus.point.x, plus.point.y));
        session.movePointer(mouse(1, plus.point.x, plus.point.y + 80));
        session.endPointer(mouse(1, plus.point.x, plus.point.y + 80));

        const waypoints = store.getRecord('connectors', 'ab')!.waypoints;

        expect(waypoints).toHaveLength(1);
        expect(waypoints[0].y).toBeCloseTo(plus.point.y + 80, 6);
    });

    it('moves an existing bend with a drag and removes a bend through the editor', () => {
        const { session, store } = makeSession(wired('polyline', [{ x: 200, y: 100 }]));

        session.select(['ab']);
        drag(session, [200, 100], [220, 140]);
        expect(store.getRecord('connectors', 'ab')!.waypoints).toEqual([{ x: 220, y: 140 }]);

        expect(session.connections.removeHandle('ab:waypoint:0').status).toBe('committed');
        expect(store.getRecord('connectors', 'ab')!.waypoints).toEqual([]);
    });

    it('cancels a handle edit without a commit', () => {
        const { session, store } = makeSession(wired('polyline', [{ x: 200, y: 100 }]));

        session.select(['ab']);
        session.beginPointer(mouse(1, 200, 100));
        session.movePointer(mouse(1, 260, 160));
        expect(session.connections.getSnapshot().preview!.authoredWaypoints).toEqual([{ x: 260, y: 160 }]);
        session.cancelPointer(1);

        expect(store.revision).toBe(0);
        expect(session.connections.getSnapshot().status).toBe('cancelled');
    });
});

describe('keyboard graph input', () => {
    it('navigates, selects the focused item and traverses with Tab inside the graph', () => {
        const { session } = makeSession();

        expect(session.runShortcut({ key: 'Enter' })).toBe(true);
        const first = session.getSnapshot().focusedId!;

        expect(first).toBeTruthy();
        expect(session.runShortcut({ key: ' ' })).toBe(true);
        expect(session.getSnapshot().selectedIds).toEqual([first]);

        session.focus('a');
        expect(session.runShortcut({ key: 'ArrowRight' })).toBe(true);
        expect(session.runShortcut({ key: ']' })).toBe(true);

        session.focus(session.geometry.orderedIds[0]);
        expect(session.runShortcut({ key: 'Tab' })).toBe(true);
        expect(session.runShortcut({ key: 'Tab', shift: true })).toBe(true);
        expect(session.runShortcut({ key: 'Tab', shift: true })).toBe(false);
    });

    it('selects all, toggles with shift+space and activates the connect tool', () => {
        const { session } = makeSession();

        expect(session.runShortcut({ key: 'a', command: true })).toBe(true);
        expect(session.getSnapshot().selectedIds).toHaveLength(4);

        session.select([]);
        session.focus('a');
        session.runShortcut({ key: ' ', shift: true });
        session.runShortcut({ key: ' ', shift: true });
        expect(session.getSnapshot().selectedIds).toEqual([]);

        expect(session.runShortcut({ key: 'c' })).toBe(true);
        expect(session.getSnapshot().activeTool).toBe('connect');
    });

    it('zooms, fits and pans the view', () => {
        const { session } = makeSession();

        session.runShortcut({ key: '+' });
        expect(session.getSnapshot().viewport.zoom).toBeCloseTo(1.2, 9);
        session.runShortcut({ key: '-' });
        expect(session.getSnapshot().viewport.zoom).toBeCloseTo(1, 9);
        expect(session.runShortcut({ key: 'Home' })).toBe(true);
        session.select(['a']);
        expect(session.runShortcut({ key: 'End' })).toBe(true);
        const before = session.getSnapshot().viewport.y;

        session.runShortcut({ key: 'PageDown' });
        expect(session.getSnapshot().viewport.y).toBeCloseTo(before - 480, 6);
    });

    it('uses Enter on the connect tool to start and finish a connection from the focused node', () => {
        const { session, store } = makeSession();

        session.setTool('connect');
        session.focus('b');
        session.runShortcut({ key: 'Enter' });
        expect(session.connections.active).toBe(true);
        session.focus('c');
        session.runShortcut({ key: 'Enter' });

        expect(store.getSnapshot().connectors.some((c) => c.source.kind === 'node' && c.source.nodeId === 'b' && c.target.kind === 'node' && c.target.nodeId === 'c')).toBe(true);
    });

    it('escape clears focus and reports whether it did anything', () => {
        const { session } = makeSession();

        expect(session.runShortcut({ key: 'Escape' })).toBe(false);
        session.focus('a');
        expect(session.runShortcut({ key: 'Escape' })).toBe(true);
        expect(session.getSnapshot().focusedId).toBeNull();
    });

    it('ignores keys it does not own', () => {
        const { session } = makeSession();

        expect(session.runShortcut({ key: 'q' })).toBe(false);
        expect(session.runShortcut({ key: 'F5' })).toBe(false);
        expect(session.runShortcut(undefined as never)).toBe(false);
    });
});

describe('gesture ownership', () => {
    it('cancels the running gesture when the tool, aids, editing policy or navigation change', () => {
        const { session, store } = makeSession();

        const start = () => {
            session.beginPointer(mouse(1, 50, 25));
            session.movePointer(mouse(1, 150, 25));
            expect(session.getSnapshot().interacting).toBe(true);
        };

        start();
        session.setTool('pan');
        expect(session.getSnapshot().interacting).toBe(false);
        session.setTool('select');

        start();
        session.configureAids({ snap: true });
        expect(session.getSnapshot().interacting).toBe(false);

        start();
        session.configureEditing({ readOnly: false });
        expect(session.getSnapshot().interacting).toBe(false);

        start();
        session.configure({ navigationOptions: { maxZoom: 2 } });
        expect(session.getSnapshot().interacting).toBe(false);

        expect(store.revision).toBe(0);
        expect(session.geometry.nodes.get('a')!.worldBounds.x).toBe(0);
    });

    it('leaves the draw tool to the host', () => {
        const { session } = makeSession();

        session.setTool('draw');

        expect(session.beginPointer(mouse(1, 50, 25))).toBe(false);
        expect(session.editHandles).toEqual([]);
    });

    it('commits a drag as a pending proposal in a controlled store and keeps the model untouched', () => {
        const { session, store } = makeSession(sample(), {}, { mode: 'controlled' });

        drag(session, [50, 25], [150, 25]);

        expect(store.pendingProposal).toBeDefined();
        expect(nodeOf(store, 'a').bounds.x).toBe(0);
        expect(session.editor.availability({ kind: 'move', delta: { x: 1, y: 0 } }, ['b']).available).toBe(false);
        expect(session.getSnapshot().editResult?.status).toBe('pending');
    });

    it('records the result of the last edit in the snapshot and bumps its version', () => {
        const { session } = makeSession();
        const before = session.getSnapshot().editingVersion;

        drag(session, [50, 25], [150, 25]);

        expect(session.getSnapshot().editResult?.status).toBe('committed');
        expect(session.getSnapshot().editingVersion).toBeGreaterThan(before);
    });

    it('counts connection updates in the snapshot', () => {
        const { session } = makeSession(ported());
        const before = session.getSnapshot().connectionVersion;

        session.select(['a']);
        drag(session, [100, 25], [301, 26]);

        expect(session.getSnapshot().connectionVersion).toBeGreaterThan(before);
    });
});
