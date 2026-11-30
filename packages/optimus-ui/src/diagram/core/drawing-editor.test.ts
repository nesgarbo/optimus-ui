import { describe, expect, it } from 'vitest';
import type { DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { applyMatrix } from './geometry';
import { createDiagramStore } from './store';
import { makeSession, model, mouse, node, nodeOf } from './session-testing';

/** Whether the model accepts a node field yet: the container policies and the pool fields are modeled by the organization work. */
const accepts = (extra: Record<string, unknown>) => createDiagramStore(model([node('probe', 0, 0, extra as Partial<DiagramNodeRecord>)])).ok;
const CONTAINMENT = accepts({ container: { containment: 'inside', collapsed: true } });
const POOLS = accepts({ container: {}, pool: { orientation: 'horizontal', lanes: [{ id: 'l', name: 'L', size: 100 }], phases: [] } });

const spec = { type: 'ellipse', layerId: 'layer', data: { title: 'Drawn' } };
const tray = (extra: Partial<Parameters<typeof node>[3]> = {}) => node('tray', 100, 50, { type: 'group', container: { sizing: 'fixed' }, bounds: { x: 100, y: 50, width: 400, height: 300 }, ...extra });

describe('drawing editor: explicit creation', () => {
    it('creates one node with local bounds as one history step, then undoes it', () => {
        const f = makeSession(model([]));
        const result = f.session.drawing.execute(spec, { x: 10, y: 20, width: 120, height: 80 });

        expect(result.status).toBe('committed');
        expect(result.createdIds).toHaveLength(1);

        const created = nodeOf(f.store, result.createdIds![0]);

        expect(created).toMatchObject({ type: 'ellipse', layerId: 'layer', pageId: 'page', bounds: { x: 10, y: 20, width: 120, height: 80 }, rotation: 0, data: { title: 'Drawn' } });
        expect(f.store.historySize).toBe(1);
        expect(f.session.getSnapshot().selectedIds).toEqual(result.createdIds);
        expect(f.session.drawing.getSnapshot().status).toBe('committed');

        f.session.undo();
        expect(f.store.getRecord('nodes', created.id)).toBeUndefined();
    });

    it('honors an explicit identity and rejects a used or invalid one', () => {
        const f = makeSession(model([node('a')]));

        expect(f.session.drawing.execute({ ...spec, id: 'mine' }, { x: 0, y: 0, width: 10, height: 10 }).createdIds).toEqual(['mine']);
        expect(f.session.drawing.execute({ ...spec, id: 'a' }, { x: 0, y: 0, width: 10, height: 10 }).status).toBe('rejected');
        expect(f.session.drawing.execute({ ...spec, id: 'bad id' }, { x: 0, y: 0, width: 10, height: 10 }).status).toBe('rejected');
    });

    it('rejects a missing type, an unknown or foreign layer, and an empty size', () => {
        const f = makeSession(
            model([], [], {
                pages: [
                    { id: 'page', name: 'P' },
                    { id: 'other', name: 'O' }
                ],
                layers: [
                    { id: 'layer', pageId: 'page', name: 'L' },
                    { id: 'far', pageId: 'other', name: 'F' }
                ]
            })
        );
        const bounds = { x: 0, y: 0, width: 10, height: 10 };

        expect(f.session.drawing.execute({ ...spec, type: '' }, bounds).status).toBe('rejected');
        expect(f.session.drawing.execute({ ...spec, layerId: 'missing' }, bounds).status).toBe('rejected');
        expect(f.session.drawing.execute({ ...spec, layerId: 'far' }, bounds).status).toBe('rejected');
        expect(f.session.drawing.execute(spec, { x: 0, y: 0, width: 0, height: 10 }).status).toBe('rejected');
        expect(f.session.drawing.execute(spec, { x: 0, y: 0, width: Number.NaN, height: 10 }).status).toBe('rejected');
        expect(f.store.historySize).toBe(0);
        expect(f.session.drawing.getSnapshot().status).toBe('rejected');
    });

    it('is blocked by read-only, a locked or hidden layer, and a pending preview', () => {
        const ro = makeSession(model([]), { editingOptions: { readOnly: true } });

        expect(ro.session.drawing.availability(spec).available).toBe(false);
        expect(ro.session.drawing.execute(spec, { x: 0, y: 0, width: 10, height: 10 }).diagnostics[0].message).toMatch(/read-only/);

        const locked = makeSession(model([], [], { layers: [{ id: 'layer', pageId: 'page', name: 'L', locked: true }] }));

        expect(locked.session.drawing.availability(spec).diagnostics[0].message).toMatch(/locked/);

        const hidden = makeSession(model([], [], { layers: [{ id: 'layer', pageId: 'page', name: 'L', visible: false }] }));

        expect(hidden.session.drawing.availability(spec).available).toBe(false);
    });
});

describe('drawing editor: owners', () => {
    it('keeps ownership of an accepted child and writes it in the owner space', () => {
        const f = makeSession(model([tray()]));
        const result = f.session.drawing.execute({ ...spec, parentId: 'tray' }, { x: 50, y: 40, width: 120, height: 80 });

        expect(result.status).toBe('committed');
        expect(nodeOf(f.store, result.createdIds![0])).toMatchObject({ parentId: 'tray', bounds: { x: 50, y: 40 } });
    });

    it('rejects a locked owner, a locked ancestor and an owner that denies structure', () => {
        const bounds = { x: 50, y: 40, width: 120, height: 80 };
        const f = makeSession(model([tray()]), { editingOptions: { constraints: new Map([['tray', { locked: true }]]) } });

        expect(f.session.drawing.execute({ ...spec, parentId: 'tray' }, bounds).status).toBe('rejected');
        expect(f.session.drawing.availability({ ...spec, parentId: 'tray' }, bounds).diagnostics[0].message).toMatch(/locked/);
        expect(f.store.getSnapshot().nodes).toHaveLength(1);

        const g = makeSession(model([tray(), node('inner', 10, 10, { parentId: 'tray', container: {} })]), { editingOptions: { constraints: new Map([['tray', { locked: true }]]) } });

        expect(g.session.drawing.execute({ ...spec, parentId: 'inner' }, bounds).status).toBe('rejected');

        const h = makeSession(model([tray()]), { editingOptions: { constraints: new Map([['tray', { structure: false }]]) } });

        expect(h.session.drawing.execute({ ...spec, parentId: 'tray' }, bounds).status).toBe('rejected');

        h.session.configureEditing({ constraints: new Map() });
        expect(h.session.drawing.execute({ ...spec, parentId: 'tray' }, bounds).status).toBe('committed');
    });

    it.skipIf(!CONTAINMENT)('rejects an owner that is missing, not a container, a frame, collapsed or on another layer', () => {
        const bounds = { x: 0, y: 0, width: 10, height: 10 };
        const f = makeSession(
            model([tray({ id: 'collapsed', container: { collapsed: true } } as never), node('plain', 0, 0), node('frame', 0, 0, { frame: true, container: {} }), node('elsewhere', 0, 0, { layerId: 'second', container: {} })], [], {
                layers: [
                    { id: 'layer', pageId: 'page', name: 'L' },
                    { id: 'second', pageId: 'page', name: 'S' }
                ]
            })
        );

        for (const parentId of ['nothing', 'collapsed', 'plain', 'frame', 'elsewhere']) expect(f.session.drawing.availability({ ...spec, parentId }, bounds).available, parentId).toBe(false);
    });

    it('converts a world drag into the bounds of a rotated owner', () => {
        const f = makeSession(model([tray({ rotation: 90 })]));
        const space = f.session.geometry.nodes.get('tray')!.transform;
        const a = applyMatrix(space, { x: 20, y: 30 });
        const b = applyMatrix(space, { x: 120, y: 90 });

        expect(f.session.drawing.begin({ ...spec, parentId: 'tray' }, a).status).toBe('pending');
        f.session.drawing.update(b);

        const result = f.session.drawing.finish(b);

        expect(result.status).toBe('committed');

        const bounds = nodeOf(f.store, result.createdIds![0]).bounds;

        expect(bounds.x).toBeCloseTo(20, 4);
        expect(bounds.y).toBeCloseTo(30, 4);
        expect(bounds.width).toBeCloseTo(100, 4);
        expect(bounds.height).toBeCloseTo(60, 4);
    });

    it('rejects a phase when the owner supports none', () => {
        const f = makeSession(model([tray()]));

        expect(f.session.drawing.availability({ ...spec, parentId: 'tray', phaseId: 'plan' }).available).toBe(false);
        expect(f.session.drawing.availability({ ...spec, phaseId: 'plan' }).available).toBe(false);
    });

    it.skipIf(!POOLS)('accepts a valid phase of a pool owner and records it', () => {
        const pool = { orientation: 'horizontal', lanes: [{ id: 'lane', name: 'L', size: 100 }], phases: [{ id: 'plan', name: 'Plan', size: 100 }] };
        const f = makeSession(model([node('pool', 0, 0, { container: {}, pool, bounds: { x: 0, y: 0, width: 400, height: 300 } } as never), node('lane', 0, 0, { parentId: 'pool', container: {}, laneOf: 'pool' } as never)]));
        const result = f.session.drawing.execute({ ...spec, parentId: 'lane', phaseId: 'plan' }, { x: 10, y: 10, width: 50, height: 30 });

        expect(result.status).toBe('committed');
        expect(nodeOf(f.store, result.createdIds![0])).toMatchObject({ parentId: 'lane', phaseId: 'plan' });
        expect(f.session.drawing.availability({ ...spec, parentId: 'lane', phaseId: 'nope' }).available).toBe(false);
    });

    it.skipIf(!CONTAINMENT)('rejects shapes outside an inside-containment owner', () => {
        const f = makeSession(model([tray({ container: { sizing: 'fixed', containment: 'inside' } } as never)]));

        expect(f.session.drawing.execute({ ...spec, parentId: 'tray' }, { x: 380, y: 10, width: 60, height: 40 }).status).toBe('rejected');
        expect(f.session.drawing.execute({ ...spec, parentId: 'tray' }, { x: 300, y: 10, width: 60, height: 40 }).status).toBe('committed');
    });
});

describe('drawing editor: pointer gesture', () => {
    it('previews without touching the store and commits one history step', () => {
        const f = makeSession(model([]));

        f.session.setDrawingTool({ type: 'diamond', layerId: 'layer' });
        expect(f.session.getSnapshot().activeTool).toBe('draw');
        expect(f.session.beginPointer(mouse(1, 100, 100))).toBe(true);
        f.session.movePointer(mouse(1, 220, 180));

        const snap = f.session.drawing.getSnapshot();

        expect(snap.status).toBe('preview');
        expect(snap.node?.bounds).toEqual({ x: 100, y: 100, width: 120, height: 80 });
        expect(f.store.getSnapshot().nodes).toHaveLength(0);
        expect(f.session.drawing.active).toBe(true);

        f.session.endPointer(mouse(1, 220, 180));

        expect(f.store.getSnapshot().nodes).toHaveLength(1);
        expect(f.store.historySize).toBe(1);
        expect(f.session.getSnapshot().activeTool).toBe('draw');
        expect(f.session.drawing.active).toBe(false);
    });

    it('normalizes a drag toward the top left', () => {
        const f = makeSession(model([]));

        f.session.setDrawingTool({ type: 'rectangle', layerId: 'layer' });
        f.session.beginPointer(mouse(1, 300, 300));
        f.session.movePointer(mouse(1, 200, 250));
        f.session.endPointer(mouse(1, 200, 250));

        expect(f.store.getSnapshot().nodes[0].bounds).toEqual({ x: 200, y: 250, width: 100, height: 50 });
    });

    it('creates nothing for a press without a drag and discards the preview on cancel', () => {
        const f = makeSession(model([]));

        f.session.setDrawingTool({ type: 'rectangle', layerId: 'layer' });
        f.session.beginPointer(mouse(1, 10, 10));
        f.session.endPointer(mouse(1, 10, 10));
        expect(f.store.getSnapshot().nodes).toHaveLength(0);
        expect(f.session.drawing.getSnapshot().status).toBe('cancelled');

        f.session.beginPointer(mouse(2, 10, 10));
        f.session.movePointer(mouse(2, 90, 90));
        expect(f.session.drawing.active).toBe(true);
        expect(f.session.runShortcut({ key: 'Escape' })).toBe(true);
        expect(f.session.drawing.active).toBe(false);
        expect(f.session.drawing.getSnapshot()).toMatchObject({ status: 'cancelled', node: null });
        f.session.endPointer(mouse(2, 90, 90));
        expect(f.store.getSnapshot().nodes).toHaveLength(0);
        expect(f.store.historySize).toBe(0);
    });

    it('refuses to start inside a locked owner and keeps the reason', () => {
        const f = makeSession(model([tray()]), { editingOptions: { constraints: new Map([['tray', { locked: true }]]) } });

        f.session.setDrawingTool({ type: 'ellipse', layerId: 'layer', parentId: 'tray' });
        expect(f.session.beginPointer(mouse(1, 150, 100))).toBe(false);

        const snap = f.session.drawing.getSnapshot();

        expect(snap.status).toBe('rejected');
        expect(snap.reason).toMatch(/locked/);
    });

    it('leaves the tool with null, with Select or with Pan, and selecting a tool never draws', () => {
        const f = makeSession(model([]));

        f.session.setDrawingTool({ type: 'ellipse', layerId: 'layer' });
        f.session.setDrawingTool(null);
        expect(f.session.getSnapshot().activeTool).toBe('select');
        expect(f.session.drawingSpec).toBeNull();

        f.session.setDrawingTool({ type: 'ellipse', layerId: 'layer' });
        f.session.setTool('pan');
        expect(f.session.getSnapshot().activeTool).toBe('pan');
        f.session.beginPointer(mouse(1, 0, 0));
        f.session.movePointer(mouse(1, 60, 60));
        f.session.endPointer(mouse(1, 60, 60));
        expect(f.store.getSnapshot().nodes).toHaveLength(0);
    });

    it('notifies subscribers of every state change and stops after dispose', () => {
        const f = makeSession(model([]));
        let calls = 0;
        const off = f.session.drawing.subscribe(() => calls++);

        f.session.drawing.begin(spec, { x: 0, y: 0 });
        f.session.drawing.update({ x: 50, y: 50 });
        f.session.drawing.cancel();
        expect(calls).toBe(3);
        expect(off()).toBe(true);
        f.session.drawing.begin(spec, { x: 0, y: 0 });
        expect(calls).toBe(3);
        f.session.drawing.cancel();
    });

    it('keeps the last valid frame when a later frame is rejected', () => {
        const f = makeSession(model([tray()]));
        const space = f.session.geometry.nodes.get('tray')!.transform;
        const at = (x: number, y: number) => applyMatrix(space, { x, y });

        f.session.drawing.begin({ ...spec, parentId: 'tray' }, at(10, 10));
        f.session.drawing.update(at(110, 90));

        const valid = f.session.drawing.getSnapshot().node;

        expect(valid).not.toBeNull();

        f.session.configureEditing({ readOnly: true });
        expect(f.session.drawing.update(at(200, 120)).status).toBe('rejected');
        expect(f.session.drawing.getSnapshot()).toMatchObject({ status: 'rejected', node: valid });
        expect(f.session.drawing.finish(at(200, 120)).status).toBe('rejected');
        expect(f.store.getSnapshot().nodes).toHaveLength(1);
    });
});

describe('drawing editor: controlled store', () => {
    it('reports pending until the host settles, then committed', () => {
        const f = makeSession(model([]), {}, { mode: 'controlled' });
        const result = f.session.drawing.execute(spec, { x: 0, y: 0, width: 40, height: 40 });

        expect(result.status).toBe('pending');
        expect(f.session.drawing.getSnapshot().status).toBe('pending');
        expect(f.session.drawing.availability(spec).available).toBe(false);

        f.store.acknowledge({ transactionId: result.transactionId, status: 'accepted', baseRevision: f.store.revision, revision: f.store.revision + 1 });
        expect(f.session.drawing.getSnapshot().status).toBe('committed');
    });
});
