import { describe, expect, it } from 'vitest';
import type { DiagramModel, DiagramNodeRecord, DiagramPool } from '@openng/optimus-ui/types/diagram';
import { edge, makeSession, model, node, nodeOf } from './session-testing';
import { hitDiagramPool, layoutDiagramPool } from './swimlane-layout';

const pool = (phases = false): DiagramPool => ({
    orientation: 'horizontal',
    length: 360,
    lanes: [
        { id: 'intake', name: 'Intake', size: 160, minSize: 120 },
        { id: 'fulfillment', name: 'Fulfillment', size: 160, minSize: 120 }
    ],
    phases: phases
        ? [
              { id: 'planning', name: 'Plan', size: 200, minSize: 120 },
              { id: 'delivery', name: 'Deliver', size: 200, minSize: 120 }
          ]
        : []
});

function fixture(phases = false) {
    const p = pool(phases);
    const layout = layoutDiagramPool(p);
    const nodes: DiagramNodeRecord[] = [
        node('pool', 40, 40, { type: 'pool', pool: p, bounds: { x: 40, y: 40, width: layout.bounds.width, height: layout.bounds.height }, container: { sizing: 'fixed', clip: true } }),
        ...layout.lanes.map((lane, i) => node(lane.id, lane.bounds.x, lane.bounds.y, { type: 'lane', parentId: 'pool', laneOf: 'pool', bounds: lane.bounds, container: { sizing: 'fixed', clip: true }, data: { title: p.lanes[i].name } })),
        node('request', 120, 40, { parentId: 'intake', bounds: { x: 120, y: 40, width: 96, height: 48 }, ...(phases ? { phaseId: 'planning' } : {}) }),
        node('shipped', phases ? 320 : 280, 40, { parentId: 'fulfillment', bounds: { x: phases ? 320 : 280, y: 40, width: 96, height: 48 }, ...(phases ? { phaseId: 'delivery' } : {}) })
    ];

    return makeSession(model(nodes, [edge('handoff', 'request', 'shipped')]) as DiagramModel);
}

describe('layoutDiagramPool', () => {
    it('stacks lanes under a top header and a lane header strip', () => {
        const layout = layoutDiagramPool(pool());

        expect(layout.bounds).toEqual({ x: 0, y: 0, width: 440, height: 352 });
        expect(layout.header).toEqual({ x: 0, y: 0, width: 440, height: 32 });
        expect(layout.lanes[0].bounds).toEqual({ x: 0, y: 32, width: 440, height: 160 });
        expect(layout.lanes[0].header).toEqual({ x: 0, y: 32, width: 80, height: 160 });
        expect(layout.lanes[1].content).toEqual({ x: 80, y: 192, width: 360, height: 160 });
        expect(layout.lanes[0].divider).toEqual([
            { x: 0, y: 192 },
            { x: 440, y: 192 }
        ]);
    });

    it('lets phases decide the content extent and adds a phase strip', () => {
        const layout = layoutDiagramPool(pool(true));

        expect(layout.bounds).toEqual({ x: 0, y: 0, width: 480, height: 380 });
        expect(layout.phases[1].bounds).toEqual({ x: 280, y: 32, width: 200, height: 348 });
        expect(layout.lanes[0].bounds.y).toBe(60);
    });

    it('transposes for a vertical pool and moves the participant header to the left', () => {
        const layout = layoutDiagramPool({ ...pool(), orientation: 'vertical', headerPosition: 'left' });

        expect(layout.header).toEqual({ x: 0, y: 0, width: 32, height: 440 });
        expect(layout.lanes[0].bounds).toEqual({ x: 32, y: 0, width: 160, height: 440 });
        expect(layout.lanes[0].header).toEqual({ x: 32, y: 0, width: 160, height: 80 });
        expect(layout.bounds).toEqual({ x: 0, y: 0, width: 352, height: 440 });
    });

    it('hides a strip with size zero and keeps a collapsed lane as a compact strip', () => {
        const layout = layoutDiagramPool({
            ...pool(),
            headerSize: 0,
            laneHeaderSize: 0,
            lanes: [
                { id: 'a', name: 'A', size: 100, collapsed: true },
                { id: 'b', name: 'B', size: 100 }
            ]
        });

        expect(layout.header.height).toBe(0);
        expect(layout.lanes[0].bounds.height).toBe(32);
        expect(layout.lanes[1].bounds.y).toBe(32);
        expect(layout.bounds.width).toBe(360);
    });

    it('finds the pool part under a point', () => {
        const p = pool(true);

        expect(hitDiagramPool(p, 'pool', { x: 10, y: 10 })).toMatchObject({ kind: 'pool-header' });
        expect(hitDiagramPool(p, 'pool', { x: 10, y: 100 })).toMatchObject({ kind: 'lane-header', id: 'intake' });
        expect(hitDiagramPool(p, 'pool', { x: 300, y: 100 })).toMatchObject({ kind: 'lane-content', id: 'intake', phaseId: 'delivery' });
        expect(hitDiagramPool(p, 'pool', { x: 300, y: 45 })).toMatchObject({ kind: 'phase-header', id: 'delivery' });
        expect(hitDiagramPool(p, 'pool', { x: 200, y: 220 })).toMatchObject({ kind: 'lane-divider', id: 'intake' });
        expect(hitDiagramPool(p, 'pool', { x: 900, y: 900 })).toBeNull();
    });
});

describe('pool model rules', () => {
    it('rejects a pool whose size or lane records disagree with the layout', () => {
        const f = fixture();

        expect(f.session.store.validateCommands([{ kind: 'update', collection: 'nodes', id: 'pool', changes: { bounds: { x: 40, y: 40, width: 300, height: 300 } } }])).not.toHaveLength(0);
        expect(f.session.store.validateCommands([{ kind: 'update', collection: 'nodes', id: 'intake', changes: { bounds: { x: 0, y: 40, width: 440, height: 160 } } }])).not.toHaveLength(0);
    });

    it('clips lane content to the area beside the lane header', () => {
        const f = fixture();
        const request = f.session.geometry.nodes.get('request')!;

        expect(request.clip).toBeDefined();
        expect(f.session.geometry.nodes.get('intake')!.laneContent).toEqual({ x: 80, y: 0, width: 360, height: 160 });
    });
});

describe('swimlane commands', () => {
    it('changes orientation and header position, transposing content', () => {
        const f = fixture();
        const result = f.session.swimlanes.execute({ kind: 'update', poolId: 'pool', changes: { orientation: 'vertical', headerPosition: 'left' } });

        expect(result.status).toBe('committed');
        expect(nodeOf(f.store, 'pool').pool?.orientation).toBe('vertical');
        expect(nodeOf(f.store, 'pool').bounds).toMatchObject({ width: 352, height: 440 });
        expect(nodeOf(f.store, 'request').bounds).toMatchObject({ x: 16, y: 144 });
        expect(f.store.historySize).toBe(1);
    });

    it('resizes, reorders and collapses lanes, and Undo restores the layout', () => {
        const f = fixture();

        expect(f.session.swimlanes.execute({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 200 } }).status).toBe('committed');
        expect(nodeOf(f.store, 'fulfillment').bounds.y).toBe(232);
        expect(f.session.swimlanes.execute({ kind: 'lane-order', poolId: 'pool', ids: ['fulfillment', 'intake'] }).status).toBe('committed');
        expect(nodeOf(f.store, 'fulfillment').bounds.y).toBe(32);
        expect(f.session.swimlanes.execute({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { collapsed: true } }).status).toBe('committed');
        expect(nodeOf(f.store, 'intake').container?.collapsed).toBe(true);
        expect(f.session.geometry.nodes.get('request')!.hidden).toBe(true);

        f.session.undo();
        f.session.undo();
        f.session.undo();
        expect(nodeOf(f.store, 'intake').bounds.height).toBe(160);
        expect(nodeOf(f.store, 'pool').pool?.lanes.map((l) => l.id)).toEqual(['intake', 'fulfillment']);
    });

    it('rejects a size below the minimum and a lane that cannot hold its content', () => {
        const f = fixture();

        expect(f.session.swimlanes.execute({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 100 } }).status).toBe('rejected');
        f.session.swimlanes.execute({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { minSize: 32 } });
        expect(f.session.swimlanes.execute({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 60 } }).diagnostics[0].message).toContain('no longer fits');
    });

    it('inserts a lane and a phase, then removes them', () => {
        const f = fixture();

        expect(f.session.swimlanes.execute({ kind: 'lane-insert', poolId: 'pool', lane: { id: 'extra', name: 'Extra', size: 120, minSize: 80 } }).status).toBe('committed');
        expect(nodeOf(f.store, 'extra')).toMatchObject({ laneOf: 'pool', parentId: 'pool', bounds: { y: 352, height: 120 } });
        expect(f.session.swimlanes.execute({ kind: 'phase-insert', poolId: 'pool', phase: { id: 'ph', name: 'Phase', size: 400 } }).status).toBe('committed');
        expect(f.session.swimlanes.execute({ kind: 'lane-remove', poolId: 'pool', id: 'extra' }).status).toBe('committed');
        expect(f.store.getRecord('nodes', 'extra')).toBeUndefined();
        expect(f.session.swimlanes.execute({ kind: 'lane-insert', poolId: 'pool', lane: { id: 'request', name: 'Dup', size: 120 } }).status).toBe('rejected');
    });

    it('keeps phase members at their offset when phases change', () => {
        const f = fixture(true);

        f.session.swimlanes.execute({ kind: 'phase-order', poolId: 'pool', ids: ['delivery', 'planning'] });
        expect(nodeOf(f.store, 'request').bounds.x).toBe(320);
        expect(nodeOf(f.store, 'shipped').bounds.x).toBe(120);
        f.session.swimlanes.execute({ kind: 'phase-update', poolId: 'pool', id: 'delivery', changes: { size: 220 } });
        expect(nodeOf(f.store, 'request').bounds.x).toBe(340);
        expect(f.session.swimlanes.execute({ kind: 'phase-insert', poolId: 'pool', phase: { id: 'handoff-phase', name: 'Handoff', size: 120, minSize: 64 } }).status).toBe('committed');
    });

    it('rejects removing an occupied phase unless membership is cleared and the rest fits', () => {
        const f = fixture(true);

        expect(f.session.swimlanes.execute({ kind: 'phase-remove', poolId: 'pool', id: 'planning' }).status).toBe('rejected');
        expect(f.session.swimlanes.execute({ kind: 'phase-remove', poolId: 'pool', id: 'delivery', clearMembership: true }).status).toBe('rejected');
        expect(f.session.swimlanes.execute({ kind: 'phase-remove', poolId: 'pool', id: 'planning', clearMembership: true }).status).toBe('committed');
        expect(nodeOf(f.store, 'request').phaseId).toBeUndefined();
        expect(nodeOf(f.store, 'shipped')).toMatchObject({ phaseId: 'delivery', bounds: { x: 120 } });
    });

    it('keeps the extent as the pool length when the last phase goes', () => {
        const f = fixture(true);

        f.session.swimlanes.execute({ kind: 'phase-remove', poolId: 'pool', id: 'delivery', relocateTo: 'planning' });
        f.session.swimlanes.execute({ kind: 'phase-remove', poolId: 'pool', id: 'planning', clearMembership: true });
        expect(nodeOf(f.store, 'pool').pool?.phases).toEqual([]);
    });

    it('rejects removing an occupied lane unless relocated or cascaded, and the last lane always', () => {
        const f = fixture();

        expect(f.session.swimlanes.execute({ kind: 'lane-remove', poolId: 'pool', id: 'intake' }).status).toBe('rejected');
        expect(f.session.swimlanes.execute({ kind: 'lane-remove', poolId: 'pool', id: 'intake', relocateTo: 'fulfillment' }).status).toBe('committed');
        expect(nodeOf(f.store, 'request').parentId).toBe('fulfillment');
        expect(f.session.swimlanes.execute({ kind: 'lane-remove', poolId: 'pool', id: 'fulfillment', cascade: true }).diagnostics[0].message).toContain('last lane');
    });

    it('cascades a lane removal to its content and the edges touching it', () => {
        const f = fixture();

        expect(f.session.swimlanes.execute({ kind: 'lane-remove', poolId: 'pool', id: 'intake', cascade: true }).status).toBe('committed');
        expect(f.store.getRecord('nodes', 'request')).toBeUndefined();
        expect(f.store.getRecord('connectors', 'handoff')).toBeUndefined();
        expect(f.session.swimlanes.execute({ kind: 'remove', poolId: 'pool', cascade: true }).status).toBe('committed');
        expect(f.store.getSnapshot().nodes).toHaveLength(0);
    });

    it('transfers content between lanes and out to page space', () => {
        const f = fixture();

        const r1 = f.session.swimlanes.execute({ kind: 'transfer', ids: ['request'], laneId: 'fulfillment', position: { x: 120, y: 40 } });
        expect(r1.diagnostics).toEqual([]);
        expect(nodeOf(f.store, 'request')).toMatchObject({ parentId: 'fulfillment', bounds: { x: 120, y: 40 } });
        expect(f.session.swimlanes.execute({ kind: 'transfer', ids: ['request'], parentId: null, position: { x: 550, y: 100 } }).status).toBe('committed');
        expect(nodeOf(f.store, 'request').parentId).toBeUndefined();
        expect(nodeOf(f.store, 'request').bounds).toMatchObject({ x: 550, y: 100 });
        expect(f.session.swimlanes.execute({ kind: 'transfer', ids: ['intake'], laneId: 'fulfillment' }).status).toBe('rejected');
        expect(f.session.swimlanes.execute({ kind: 'transfer', ids: ['request'], laneId: 'fulfillment', position: { x: 10, y: 40 } }).status).toBe('rejected');
    });

    it('does not let a lane be moved, reparented or deleted on its own', () => {
        const f = fixture();

        expect(f.session.availability({ kind: 'move', delta: { x: 5, y: 0 } }, ['intake']).available).toBe(false);
        expect(f.session.structure.execute({ kind: 'reparent', ids: ['intake'], parentId: null }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'reparent', ids: ['request'], parentId: 'fulfillment' }).status).toBe('rejected');
    });

    it('creates a complete pool atomically', () => {
        const f = makeSession(model([]));
        const p = pool(true);
        const result = f.session.swimlanes.execute({ kind: 'create', node: node('new-pool', 10, 10, { type: 'pool', pool: p, bounds: { x: 10, y: 10, width: 1, height: 1 } }) as DiagramNodeRecord & { pool: DiagramPool } });

        expect(result.status).toBe('committed');
        expect(nodeOf(f.store, 'new-pool').bounds).toMatchObject({ width: 480, height: 380 });
        expect(nodeOf(f.store, 'intake')).toMatchObject({ laneOf: 'new-pool', type: 'lane' });
        expect(f.store.historySize).toBe(1);
    });

    it('answers availability and finds the transfer for a drop point', () => {
        const f = fixture();

        expect(f.session.swimlanes.availability({ kind: 'lane-remove', poolId: 'pool', id: 'intake' }).available).toBe(false);
        expect(f.session.swimlanes.hit({ x: 300, y: 130 })).toMatchObject({ poolId: 'pool', kind: 'lane-content', id: 'intake' });
        expect(f.session.swimlanes.transferAt(['request'], { x: 300, y: 300 })).toMatchObject({ kind: 'transfer', laneId: 'fulfillment' });
        expect(f.session.swimlanes.transferAt(['request'], { x: 900, y: 900 })).toEqual({ kind: 'transfer', ids: ['request'], parentId: null });
    });
});

describe('swimlane gestures', () => {
    it('previews a lane resize without touching the store, then commits one transaction', () => {
        const f = fixture();
        const begin = f.session.swimlanes.begin({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 180 } });

        expect(begin.status).toBe('pending');
        expect(f.session.swimlanes.getSnapshot().status).toBe('preview');
        f.session.swimlanes.update({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 200 } }, begin.transactionId);
        expect(f.session.swimlanes.getSnapshot().scene?.nodes.find((n) => n.id === 'intake')?.worldBounds.height).toBe(200);
        expect(nodeOf(f.store, 'intake').bounds.height).toBe(160);
        expect(f.session.swimlanes.finish(begin.transactionId).status).toBe('committed');
        expect(nodeOf(f.store, 'intake').bounds.height).toBe(200);
        expect(f.store.historySize).toBe(1);
    });

    it('loses the preview at an invalid target, recovers at a valid one and cancels on an invalid release', () => {
        const f = fixture();
        const begin = f.session.swimlanes.begin({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 180 } });

        expect(f.session.swimlanes.update({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 10 } }).status).toBe('rejected');
        expect(f.session.swimlanes.getSnapshot().scene).toBeNull();
        expect(f.session.swimlanes.update({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 190 } }).status).toBe('pending');
        expect(f.session.swimlanes.update({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 10 } }).status).toBe('rejected');
        expect(f.session.swimlanes.finish(begin.transactionId).status).toBe('cancelled');
        expect(nodeOf(f.store, 'intake').bounds.height).toBe(160);
    });

    it('pins the kind and the target of a gesture and honors cancel with the owner token', () => {
        const f = fixture();
        const begin = f.session.swimlanes.begin({ kind: 'lane-order', poolId: 'pool', ids: ['fulfillment', 'intake'] });

        expect(f.session.swimlanes.update({ kind: 'lane-update', poolId: 'pool', id: 'intake', changes: { size: 190 } }).status).toBe('rejected');
        f.session.swimlanes.cancel('someone-else');
        expect(f.session.swimlanes.getSnapshot().status).toBe('preview');
        f.session.swimlanes.cancel(begin.transactionId);
        expect(f.session.swimlanes.getSnapshot().status).toBe('cancelled');
        expect(f.session.swimlanes.begin({ kind: 'lane-remove', poolId: 'pool', id: 'intake', cascade: true }).status).toBe('rejected');
    });
});

describe('geometry index', () => {
    it('reports what an update touched and whether the paint order moved', async () => {
        const { createDiagramGeometryIndex } = await import('./geometry-index');
        const f = fixture();
        const index = createDiagramGeometryIndex(f.session.geometry);
        const result = index.invalidate(['request']);

        expect(result.nodeIds).toContain('request');
        expect(result.orderChanged).toBe(false);
        expect(index.update([]).nodeIds).toEqual([]);
    });
});
