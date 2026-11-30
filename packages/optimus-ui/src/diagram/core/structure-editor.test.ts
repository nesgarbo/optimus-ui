import { describe, expect, it } from 'vitest';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { applyMatrix } from './geometry';
import { edge, makeSession, model, node, nodeOf } from './session-testing';

type Fixture = ReturnType<typeof makeSession>;

const corner = (f: Fixture, id: string, x = 0, y = 0) => applyMatrix(f.session.geometry.nodes.get(id)!.transform, { x, y });
const close = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    expect(a.x).toBeCloseTo(b.x, 6);
    expect(a.y).toBeCloseTo(b.y, 6);
};
const group = (id = 'g', extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => node(id, 0, 0, { type: 'group', container: {}, bounds: { x: 0, y: 0, width: 0, height: 0 }, ...extra });

describe('group', () => {
    it('wraps nodes in a new container framed around them, keeping their world placement', () => {
        const f = makeSession(model([node('a', 20, 30), node('b', 220, 80)]));
        const before = [corner(f, 'a'), corner(f, 'b')];

        const result = f.session.structure.execute({ kind: 'group', ids: ['a', 'b'], group: group() });

        expect(result.status).toBe('committed');
        expect(result.createdIds).toEqual(['g']);
        expect(nodeOf(f.store, 'g').bounds).toEqual({ x: 20, y: 30, width: 300, height: 100 });
        expect(nodeOf(f.store, 'a')).toMatchObject({ parentId: 'g', bounds: { x: 0, y: 0 } });
        expect(nodeOf(f.store, 'b')).toMatchObject({ parentId: 'g', bounds: { x: 200, y: 50 } });
        close(corner(f, 'a'), before[0]);
        close(corner(f, 'b'), before[1]);
        expect(f.store.historySize).toBe(1);

        f.session.undo();
        expect(f.store.getRecord('nodes', 'g')).toBeUndefined();
        expect(nodeOf(f.store, 'a').parentId).toBeUndefined();
    });

    it('uses authored group bounds when given', () => {
        const f = makeSession(model([node('a', 20, 30)]));

        f.session.structure.execute({ kind: 'group', ids: ['a'], group: group('g', { bounds: { x: 0, y: 0, width: 500, height: 500 } }) });

        expect(nodeOf(f.store, 'g').bounds).toEqual({ x: 0, y: 0, width: 500, height: 500 });
        expect(nodeOf(f.store, 'a').bounds).toMatchObject({ x: 20, y: 30 });
    });

    it('absorbs a selected descendant into its selected ancestor', () => {
        const f = makeSession(model([node('p', 0, 0, { container: {} }), node('k', 5, 5, { parentId: 'p' })]));

        f.session.structure.execute({ kind: 'group', ids: ['p', 'k'], group: group() });

        expect(nodeOf(f.store, 'p').parentId).toBe('g');
        expect(nodeOf(f.store, 'k').parentId).toBe('p');
    });

    it('rejects an incomplete group, a duplicate ID, a missing container and mixed owners', () => {
        const input = model([node('a'), node('b', 200, 0, { layerId: 'other' })], [], {
            layers: [
                { id: 'layer', pageId: 'page', name: 'A' },
                { id: 'other', pageId: 'page', name: 'B' }
            ]
        });
        const f = makeSession(input);
        const s = f.session.structure;

        expect(s.execute({ kind: 'group', ids: ['a'], group: undefined as never }).status).toBe('rejected');
        expect(s.execute({ kind: 'group', ids: ['a'], group: group('a') }).status).toBe('rejected');
        expect(s.execute({ kind: 'group', ids: ['a'], group: { ...group(), container: undefined } }).status).toBe('rejected');
        expect(s.execute({ kind: 'group', ids: ['a', 'b'], group: group() }).status).toBe('rejected');
        expect(s.execute({ kind: 'group', ids: ['ghost'], group: group() }).status).toBe('rejected');
        expect(f.store.revision).toBe(0);
    });
});

describe('ungroup', () => {
    it('releases the children into the group’s owner without moving them in world space', () => {
        const f = makeSession(model([node('g', 100, 100, { container: {}, rotation: 30, bounds: { x: 100, y: 100, width: 400, height: 300 } }), node('a', 10, 20, { parentId: 'g' }), node('b', 150, 60, { parentId: 'g', rotation: 15 })]));
        const before = [corner(f, 'a', 5, 5), corner(f, 'b', 10, 20)];

        expect(f.session.structure.execute({ kind: 'ungroup', id: 'g' }).status).toBe('committed');

        expect(f.store.getRecord('nodes', 'g')).toBeUndefined();
        expect(nodeOf(f.store, 'a').parentId).toBeUndefined();
        close(corner(f, 'a', 5, 5), before[0]);
        close(corner(f, 'b', 10, 20), before[1]);
        expect(nodeOf(f.store, 'b').rotation).toBeCloseTo(45, 6);
        expect(f.store.historySize).toBe(1);
    });

    it('moves children one level up when the group itself has a parent', () => {
        const f = makeSession(
            model([
                node('outer', 0, 0, { container: {}, bounds: { x: 0, y: 0, width: 600, height: 400 } }),
                node('g', 50, 50, { container: {}, parentId: 'outer', bounds: { x: 50, y: 50, width: 300, height: 200 } }),
                node('a', 10, 10, { parentId: 'g' })
            ])
        );

        f.session.structure.execute({ kind: 'ungroup', id: 'g' });

        expect(nodeOf(f.store, 'a')).toMatchObject({ parentId: 'outer', bounds: { x: 60, y: 60 } });
    });

    it('rejects a container that is a connector endpoint, a link target or not a container', () => {
        const ended = makeSession(model([node('g', 0, 0, { container: {} }), node('o', 300, 0)], [edge('e', 'o', 'g')]));

        expect(ended.session.structure.execute({ kind: 'ungroup', id: 'g' }).status).toBe('rejected');

        const linked = makeSession(model([node('g', 0, 0, { container: {} }), node('l', 300, 0, { link: { pageId: 'page', nodeId: 'g' } })]));

        expect(linked.session.structure.execute({ kind: 'ungroup', id: 'g' }).status).toBe('rejected');
        expect(linked.session.structure.execute({ kind: 'ungroup', id: 'l' }).status).toBe('rejected');
        expect(linked.session.structure.execute({ kind: 'ungroup', id: 'ghost' }).status).toBe('rejected');
    });

    it('rebases connectors the group owned', () => {
        const f = makeSession(
            model(
                [node('g', 100, 100, { container: {}, bounds: { x: 100, y: 100, width: 400, height: 300 } }), node('a', 0, 0, { parentId: 'g' })],
                [edge('e', 'a', 'a', { parentId: 'g', type: 'polyline', waypoints: [{ x: 50, y: 80 }], source: { kind: 'point', point: { x: 5, y: 5 } } })]
            ),
            { connectionOptions: { allowDangling: true } }
        );

        f.session.structure.execute({ kind: 'ungroup', id: 'g' });

        const c = f.store.getRecord('connectors', 'e')!;

        expect(c.parentId).toBeUndefined();
        expect(c.waypoints).toEqual([{ x: 150, y: 180 }]);
        expect(c.source).toEqual({ kind: 'point', point: { x: 105, y: 105 } });
    });
});

describe('reparent', () => {
    const scene = () =>
        model([node('team', 100, 100, { container: {}, rotation: 90, bounds: { x: 100, y: 100, width: 300, height: 200 } }), node('plain', 600, 0), node('request', 450, 400, { rotation: 10 }), node('inner', 10, 10, { parentId: 'team' })], []);

    it('moves a node into a container preserving its world frame and rotation through a rotated parent', () => {
        const f = makeSession(scene());
        const before = [corner(f, 'request'), corner(f, 'request', 100, 50)];

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['request'], parentId: 'team' }).status).toBe('committed');

        expect(nodeOf(f.store, 'request').parentId).toBe('team');
        expect(nodeOf(f.store, 'request').rotation).toBeCloseTo(-80, 6);
        close(corner(f, 'request'), before[0]);
        close(corner(f, 'request', 100, 50), before[1]);
        expect(f.store.historySize).toBe(1);
    });

    it('returns a node to page space with a null parent', () => {
        const f = makeSession(scene());
        const before = corner(f, 'inner');

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['inner'], parentId: null }).status).toBe('committed');

        expect(nodeOf(f.store, 'inner').parentId).toBeUndefined();
        close(corner(f, 'inner'), before);
        expect(nodeOf(f.store, 'inner').rotation).toBeCloseTo(90, 6);
    });

    it('does not move a node when it already sits in the destination', () => {
        const f = makeSession(scene());

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['inner'], parentId: 'team' }).status).toBe('noop');
        expect(f.store.revision).toBe(0);
    });

    it('rejects cycles, non-containers, frames, missing records and locked layers', () => {
        const f = makeSession(
            model([node('a', 0, 0, { container: {} }), node('b', 0, 0, { container: {}, parentId: 'a' }), node('plain', 400, 0), node('fr', 600, 0, { frame: true }), node('x', 800, 0, { layerId: 'locked' })], [], {
                layers: [
                    { id: 'layer', pageId: 'page', name: 'A' },
                    { id: 'locked', pageId: 'page', name: 'B', locked: true }
                ]
            })
        );
        const s = f.session.structure;

        expect(s.execute({ kind: 'reparent', ids: ['a'], parentId: 'b' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['a'], parentId: 'a' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['b'], parentId: 'plain' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['b'], parentId: 'fr' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['b'], parentId: 'ghost' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['ghost'], parentId: 'a' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['plain'], parentId: 'a', layerId: 'locked' }).status).toBe('rejected');
        expect(s.execute({ kind: 'reparent', ids: ['plain'], parentId: 'a', layerId: 'nowhere' }).status).toBe('rejected');
        expect(f.store.revision).toBe(0);
    });

    it('changes the layer when asked and keeps IDs and endpoint identity', () => {
        const f = makeSession(
            model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b')], {
                layers: [
                    { id: 'layer', pageId: 'page', name: 'A' },
                    { id: 'upper', pageId: 'page', name: 'B' }
                ]
            })
        );

        f.session.structure.execute({ kind: 'reparent', ids: ['a', 'b'], parentId: null, layerId: 'upper' });

        expect(nodeOf(f.store, 'a').layerId).toBe('upper');
        expect(f.store.getRecord('connectors', 'e')!.source).toEqual({ kind: 'node', nodeId: 'a' });
    });

    it('rebases a connector that changes owner', () => {
        const f = makeSession(
            model(
                [node('team', 100, 100, { container: {}, bounds: { x: 100, y: 100, width: 400, height: 300 } }), node('a', 600, 0)],
                [edge('e', 'a', 'a', { type: 'polyline', waypoints: [{ x: 700, y: 50 }], source: { kind: 'point', point: { x: 620, y: 20 } } })]
            ),
            {
                connectionOptions: { allowDangling: true }
            }
        );

        f.session.structure.execute({ kind: 'reparent', ids: ['e'], parentId: 'team' });

        expect(f.store.getRecord('connectors', 'e')).toMatchObject({ parentId: 'team', waypoints: [{ x: 600, y: -50 }], source: { kind: 'point', point: { x: 520, y: -80 } } });
    });

    it('moves a whole subgraph to another page and keeps links to it valid', () => {
        const input = model([node('a', 0, 0), node('b', 300, 0), node('keep', 0, 200), node('go', 0, 400, { link: { pageId: 'page', nodeId: 'a' } })], [edge('e', 'a', 'b')], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });
        const f = makeSession(input);

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['a', 'b'], parentId: null, pageId: 'second' }).status).toBe('committed');

        expect(nodeOf(f.store, 'a')).toMatchObject({ pageId: 'second', layerId: 'layer2' });
        expect(f.store.getRecord('connectors', 'e')).toMatchObject({ pageId: 'second', layerId: 'layer2' });
        expect(nodeOf(f.store, 'go').link).toEqual({ pageId: 'second', nodeId: 'a' });
        expect(f.store.historySize).toBe(1);
    });

    it('rejects the whole relocation when a connector would be left across pages', () => {
        const input = model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b')], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });
        const f = makeSession(input);

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['a'], parentId: null, pageId: 'second' }).status).toBe('rejected');
        expect(f.store.revision).toBe(0);
    });

    it('moves descendants along with their root to another page', () => {
        const input = model([node('p', 0, 0, { container: {}, bounds: { x: 0, y: 0, width: 300, height: 300 } }), node('k', 10, 10, { parentId: 'p' })], [], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });
        const f = makeSession(input);

        expect(f.session.structure.execute({ kind: 'reparent', ids: ['p'], parentId: null, pageId: 'second' }).status).toBe('committed');
        expect(nodeOf(f.store, 'k')).toMatchObject({ pageId: 'second', parentId: 'p', bounds: { x: 10, y: 10 } });
    });
});

describe('container settings', () => {
    it('updates the container and validates its numbers', () => {
        const f = makeSession(model([node('p', 0, 0, { container: {} })]));

        expect(f.session.structure.execute({ kind: 'container', id: 'p', value: { sizing: 'children', padding: 8, layout: 'row', gap: 4 } }).status).toBe('committed');
        expect(nodeOf(f.store, 'p').container).toEqual({ sizing: 'children', padding: 8, layout: 'row', gap: 4 });
        expect(f.session.structure.execute({ kind: 'container', id: 'p', value: { padding: -1 } }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'container', id: 'p', value: { gap: NaN } }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'container', id: 'ghost', value: {} }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'container', id: 'p', value: null as never }).status).toBe('rejected');
    });

    it('does not let a frame become a container', () => {
        const f = makeSession(model([node('fr', 0, 0, { frame: true })]));

        expect(f.session.structure.execute({ kind: 'container', id: 'fr', value: {} }).status).toBe('rejected');
    });
});

describe('pages', () => {
    const twoPages = (): DiagramModel =>
        model([node('a'), node('o', 0, 0, { pageId: 'second', layerId: 'layer2' })], [], {
            pages: [
                { id: 'page', name: 'One' },
                { id: 'second', name: 'Two' }
            ],
            layers: [
                { id: 'layer', pageId: 'page', name: 'L1' },
                { id: 'layer2', pageId: 'second', name: 'L2' }
            ]
        });

    it('adds a page together with its first layer in one step', () => {
        const f = makeSession();

        const result = f.session.structure.execute({ kind: 'page-add', page: { id: 'p2', name: 'Two' }, layer: { id: 'l2', pageId: 'p2', name: 'Layer' } });

        expect(result.status).toBe('committed');
        expect(result.createdIds).toEqual(['p2', 'l2']);
        expect(f.store.getSnapshot().pages.map((p) => p.id)).toEqual(['page', 'p2']);
        expect(f.store.historySize).toBe(1);
        expect(f.session.structure.execute({ kind: 'page-add', page: { id: 'p3', name: 'X' }, layer: { id: 'l3', pageId: 'p2', name: 'Layer' } }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'page-add', page: { id: 'p4', name: 'X' } } as never).status).toBe('rejected');
    });

    it('renames a page', () => {
        const f = makeSession();

        expect(f.session.structure.execute({ kind: 'page-update', id: 'page', name: 'Renamed' }).status).toBe('committed');
        expect(f.store.getRecord('pages', 'page')!.name).toBe('Renamed');
        expect(f.session.structure.execute({ kind: 'page-update', id: 'page', name: 5 as never }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'page-update', id: 'ghost', name: 'x' }).status).toBe('rejected');
    });

    it('needs cascade to remove a page with content and removes everything it owns', () => {
        const f = makeSession(twoPages());

        expect(f.session.structure.execute({ kind: 'page-remove', id: 'second' }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'page-remove', id: 'second', cascade: true }).status).toBe('committed');
        expect(f.store.getSnapshot().pages.map((p) => p.id)).toEqual(['page']);
        expect(f.store.getRecord('nodes', 'o')).toBeUndefined();
        expect(f.store.getRecord('layers', 'layer2')).toBeUndefined();
        expect(f.store.historySize).toBe(1);
        f.session.undo();
        expect(f.store.getRecord('nodes', 'o')).toBeDefined();
    });

    it('rejects removing a page another page links to', () => {
        const input = twoPages();

        input.nodes[0] = node('a', 0, 0, { link: { pageId: 'second' } });

        const f = makeSession(input);

        expect(f.session.structure.execute({ kind: 'page-remove', id: 'second', cascade: true }).status).toBe('rejected');
    });
});

describe('layers', () => {
    const layers = (): DiagramModel =>
        model([node('a'), node('b', 200, 0, { layerId: 'upper' })], [], {
            layers: [
                { id: 'layer', pageId: 'page', name: 'Base' },
                { id: 'upper', pageId: 'page', name: 'Upper' },
                { id: 'empty', pageId: 'page', name: 'Empty' }
            ]
        });

    it('adds a layer and updates only name, visible and locked', () => {
        const f = makeSession(layers());

        expect(f.session.structure.execute({ kind: 'layer-add', layer: { id: 'l9', pageId: 'page', name: 'New' } }).status).toBe('committed');
        expect(f.session.structure.execute({ kind: 'layer-update', id: 'l9', changes: { name: 'Renamed', visible: false, locked: true, pageId: 'x' } as never }).status).toBe('committed');
        expect(f.store.getRecord('layers', 'l9')).toMatchObject({ name: 'Renamed', visible: false, locked: true, pageId: 'page' });
        expect(f.session.structure.execute({ kind: 'layer-add', layer: { id: 'bad', pageId: 'ghost', name: 'X' } }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-update', id: 'ghost', changes: { name: 'x' } }).status).toBe('rejected');
    });

    it('allows unlocking a locked layer but not in a read-only diagram', () => {
        const f = makeSession(layers());

        f.session.structure.execute({ kind: 'layer-update', id: 'upper', changes: { locked: true } });
        expect(f.session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['b']).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-update', id: 'upper', changes: { locked: false } }).status).toBe('committed');
        expect(f.session.edit({ kind: 'move', delta: { x: 1, y: 0 } }, ['b']).status).toBe('committed');

        f.session.configureEditing({ readOnly: true });
        expect(f.session.structure.execute({ kind: 'layer-update', id: 'upper', changes: { locked: true } }).status).toBe('rejected');
    });

    it('reorders a page’s layers by listing each exactly once', () => {
        const f = makeSession(layers());

        expect(f.session.structure.execute({ kind: 'layer-order', pageId: 'page', ids: ['empty', 'layer', 'upper'] }).status).toBe('committed');
        expect(f.store.getOrder('layers')).toEqual(['empty', 'layer', 'upper']);
        expect(f.session.structure.execute({ kind: 'layer-order', pageId: 'page', ids: ['empty', 'layer', 'upper'] }).status).toBe('noop');
        expect(f.session.structure.execute({ kind: 'layer-order', pageId: 'page', ids: ['empty', 'layer'] }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-order', pageId: 'page', ids: ['empty', 'empty', 'layer'] }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-order', pageId: 'ghost', ids: [] }).status).toBe('rejected');
    });

    it('removes an empty layer, and needs a same-page destination for a populated one', () => {
        const f = makeSession(layers());

        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'empty' }).status).toBe('committed');
        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'upper' }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'upper', relocateTo: 'upper' }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'upper', relocateTo: 'ghost' }).status).toBe('rejected');
        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'upper', relocateTo: 'layer' }).status).toBe('committed');
        expect(nodeOf(f.store, 'b').layerId).toBe('layer');
        expect(nodeOf(f.store, 'b').bounds.x).toBe(200);
        expect(f.store.getRecord('layers', 'upper')).toBeUndefined();
    });

    it('does not relocate into a locked layer', () => {
        const input = layers();

        input.layers[0] = { id: 'layer', pageId: 'page', name: 'Base', locked: true };

        const f = makeSession(input);

        expect(f.session.structure.execute({ kind: 'layer-remove', id: 'upper', relocateTo: 'layer' }).status).toBe('rejected');
    });
});

describe('policy and availability', () => {
    it('honors read-only, per-record structure flags and locked ancestors', () => {
        const readOnly = makeSession(model([node('a'), node('c', 300, 0, { container: {} })]), { editingOptions: { readOnly: true } });

        expect(readOnly.session.structure.availability({ kind: 'reparent', ids: ['a'], parentId: 'c' }).available).toBe(false);

        const flagged = makeSession(model([node('a'), node('c', 300, 0, { container: {} })]), { editingOptions: { constraints: new Map([['a', { structure: false }]]) } });

        expect(flagged.session.structure.availability({ kind: 'reparent', ids: ['a'], parentId: 'c' }).available).toBe(false);
        expect(flagged.session.structure.execute({ kind: 'reparent', ids: ['a'], parentId: 'c' }).status).toBe('rejected');

        const locked = makeSession(model([node('a'), node('c', 300, 0, { container: {} })]), { editingOptions: { constraints: new Map([['c', { locked: true }]]) } });

        expect(locked.session.structure.availability({ kind: 'reparent', ids: ['a'], parentId: 'c' }).available).toBe(false);
        expect(locked.session.structure.availability({ kind: 'ungroup', id: 'c' }).available).toBe(false);
    });

    it('answers with the store’s own dry run, with no effect', () => {
        const f = makeSession(model([node('a')]));

        expect(f.session.structure.availability({ kind: 'page-add', page: { id: 'page', name: 'Dup' }, layer: { id: 'lx', pageId: 'page', name: 'x' } }).available).toBe(false);
        expect(f.session.structure.commandAvailability({ kind: 'page-update', id: 'page', name: 'ok' }).available).toBe(true);
        expect(f.store.revision).toBe(0);
    });

    it('runs the additional check of the host and cannot widen the policy', () => {
        const f = makeSession(model([node('a')]));

        f.session.structure.additionalCheck = () => ({ available: false, diagnostics: [{ code: 'invalid-command', path: '', message: 'Host says no.' }] });

        expect(f.session.structure.execute({ kind: 'page-update', id: 'page', name: 'x' }).status).toBe('rejected');

        f.session.structure.additionalCheck = () => ({ available: true, diagnostics: [] });
        f.session.configureEditing({ readOnly: true });
        // An always-available host check cannot override the read-only gate.
        expect(f.session.structure.availability({ kind: 'page-update', id: 'page', name: 'x' }).available).toBe(false);
        expect(f.session.structure.availability({ kind: 'reparent', ids: ['a'], parentId: null }).available).toBe(false);
    });

    it('rejects unknown commands and reports history availability', () => {
        const f = makeSession(model([node('a')]));

        expect(f.session.structure.execute({ kind: 'bogus' } as never).status).toBe('rejected');
        expect(f.session.structure.execute(undefined as never).status).toBe('rejected');

        f.session.structure.execute({ kind: 'page-update', id: 'page', name: 'x' });
        expect(f.session.structure.historyAvailability('undo').available).toBe(true);
        f.session.configureEditing({ readOnly: true });
        expect(f.session.structure.historyAvailability('undo').available).toBe(false);
        expect(() => f.session.structure.cancel()).not.toThrow();
    });

    it('is busy in a controlled store while a proposal is pending', () => {
        const f = makeSession(model([node('a')]), {}, { mode: 'controlled' });

        expect(f.session.structure.execute({ kind: 'page-update', id: 'page', name: 'x' }).status).toBe('pending');
        expect(f.session.structure.execute({ kind: 'page-update', id: 'page', name: 'y' }).status).toBe('rejected');
    });
});
