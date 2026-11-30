import { describe, expect, it } from 'vitest';
import { edge, makeSession, model, node, nodeOf } from './session-testing';

const team = (container: object) => [
    node('team', 50, 65, { container, bounds: { x: 50, y: 65, width: 260, height: 200 } }),
    node('request', 190, 85, { parentId: 'team', bounds: { x: 190, y: 85, width: 140, height: 64 } }),
    node('archive', 460, 150)
];

describe('container policies in the scene', () => {
    it('sizes a container to its children with the default padding and the minimum rectangle', () => {
        const f = makeSession(model(team({ sizing: 'children' })));
        const body = f.session.geometry.nodes.get('team')!.localBounds;

        expect(body).toMatchObject({ width: 342, height: 85 + 64 + 12 });

        f.session.structure.execute({ kind: 'container', id: 'team', value: { sizing: 'children', padding: 12, minWidth: 400, minHeight: 300 } });
        expect(f.session.geometry.nodes.get('team')!.localBounds).toMatchObject({ width: 400, height: 300 });
        expect(nodeOf(f.store, 'team').bounds).toMatchObject({ width: 260, height: 200 });
    });

    it('clips only when asked, or while keeping children inside', () => {
        const free = makeSession(model(team({})));
        const clipped = makeSession(model(team({ clip: true })));

        expect(free.session.geometry.nodes.get('request')!.clip).toBeUndefined();
        expect(clipped.session.geometry.nodes.get('request')!.clip).toHaveLength(4);
    });

    it('rejects inside containment while a child body lies outside, and accepts it once moved', () => {
        const f = makeSession(model(team({})));
        const refused = f.session.structure.execute({ kind: 'container', id: 'team', value: { containment: 'inside', padding: 12 } });

        expect(refused.status).toBe('rejected');
        f.session.edit({ kind: 'move', delta: { x: -100, y: 0 } }, ['request']);
        expect(f.session.structure.execute({ kind: 'container', id: 'team', value: { containment: 'inside', padding: 12 } }).status).toBe('committed');
        expect(f.session.edit({ kind: 'move', delta: { x: 500, y: 0 } }, ['request']).status).toBe('rejected');
    });

    it('rejects a minimum below 0.01', () => {
        const f = makeSession(model(team({})));

        expect(f.session.structure.execute({ kind: 'container', id: 'team', value: { sizing: 'children', minWidth: 0 } }).status).toBe('rejected');
    });
});

describe('collapse proxies', () => {
    it('docks a boundary edge to the collapsed container and hides the internal ones', () => {
        const nodes = [...team({}), node('inner', 20, 120, { parentId: 'team' })];
        const f = makeSession(model(nodes, [edge('out', 'request', 'archive'), edge('inside', 'request', 'inner')]));
        const before = f.session.geometry.connectors.get('out')!.source;

        f.session.structure.execute({ kind: 'container', id: 'team', value: { collapsed: true } });

        const out = f.session.geometry.connectors.get('out')!;

        expect(out.hidden).toBeUndefined();
        expect(out.sourceNodeId).toBe('team');
        expect(out.source).not.toEqual(before);
        expect(f.session.geometry.connectors.get('inside')!.hidden).toBe(true);
        expect(nodeOf(f.store, 'request').parentId).toBe('team');

        f.session.structure.execute({ kind: 'container', id: 'team', value: {} });
        expect(f.session.geometry.connectors.get('out')!.sourceNodeId).toBe('request');
        expect(f.session.geometry.connectors.get('inside')!.hidden).toBeUndefined();
    });
});
