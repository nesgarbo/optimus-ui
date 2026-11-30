import { describe, expect, it } from 'vitest';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { queryDiagramSemanticPage } from './semantic-query';

const node = (id: string, title: string, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({
    id,
    type: 'task',
    pageId: 'page',
    layerId: 'layer',
    bounds: { x: 0, y: 0, width: 100, height: 50 },
    rotation: 0,
    ports: [],
    labels: [],
    data: { title },
    ...extra
});

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'm',
    pages: [
        { id: 'page', name: 'Requests' },
        { id: 'other', name: 'Archive' }
    ],
    layers: [
        { id: 'layer', pageId: 'page', name: 'Flow' },
        { id: 'audit', pageId: 'page', name: 'Audit', visible: false },
        { id: 'other-layer', pageId: 'other', name: 'Old' }
    ],
    nodes: [
        node('a', 'Receive request'),
        node('b', 'Review request', { ports: [{ id: 'out-port', position: { x: 1, y: 0.5 }, data: { title: 'Approval output' } }] }),
        node('box', 'Backlog', { type: 'container', container: {} }),
        node('kid', 'Queued', { parentId: 'box' }),
        node('hid', 'Audit entry', { layerId: 'audit' }),
        node('far', 'Archived', { pageId: 'other', layerId: 'other-layer' })
    ],
    connectors: [{ id: 'flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'a' }, target: { kind: 'node', nodeId: 'b' }, waypoints: [], labels: [{ id: 'l', text: 'Hand over', position: { x: 0, y: 0 } }] }]
};

describe('queryDiagramSemanticPage', () => {
    it('lists the nodes then the connectors of the page in model order', () => {
        const page = queryDiagramSemanticPage(model, 'page');

        expect(page.pageName).toBe('Requests');
        expect(page.total).toBe(6);
        expect(page.matching).toBe(6);
        expect(page.entries.map((e) => e.id)).toEqual(['a', 'b', 'box', 'kid', 'hid', 'flow']);
    });

    it('matches names, labels, ports, ids, layers, ancestors and connected text, ignoring case', () => {
        const ids = (search: string) => queryDiagramSemanticPage(model, 'page', { search }).entries.map((e) => e.id);

        expect(ids('  REVIEW ')).toEqual(['a', 'b', 'flow']);
        expect(ids('approval')).toEqual(['b']);
        expect(ids('hand over')).toEqual(['a', 'b', 'flow']);
        expect(ids('backlog')).toEqual(['box', 'kid']);
        expect(ids('audit')).toEqual(['hid']);
        expect(ids('nothing here')).toEqual([]);
    });

    it('describes context and relationships without turning connections into children', () => {
        const entries = queryDiagramSemanticPage(model, 'page').entries;

        expect(entries.find((e) => e.id === 'kid')?.context).toBe('Flow / Backlog');
        expect(entries.find((e) => e.id === 'a')?.relationship).toContain('1 outgoing connection: Review request');
        expect(entries.find((e) => e.id === 'b')?.relationship).toContain('1 incoming connection: Receive request');
        expect(entries.find((e) => e.id === 'box')?.relationship).toBe('No connections');
        expect(entries.find((e) => e.id === 'flow')).toMatchObject({ kind: 'connector', name: 'Hand over' });
    });

    it('bounds the limit and clamps the offset to the last result page', () => {
        expect(queryDiagramSemanticPage(model, 'page', { limit: 2 }).entries).toHaveLength(2);
        expect(queryDiagramSemanticPage(model, 'page', { limit: 0 }).entries).toHaveLength(6);
        expect(queryDiagramSemanticPage(model, 'page', { limit: 2, offset: 99 }).offset).toBe(4);
        expect(queryDiagramSemanticPage(model, 'page', { search: 'zzz', offset: 5 }).offset).toBe(0);
        expect(queryDiagramSemanticPage(model, 'page', { limit: 2, offset: -4 }).offset).toBe(0);
    });

    it('reports hidden layers, collapsed ancestors and the host visibility', () => {
        const collapsed: DiagramModel = { ...model, nodes: model.nodes.map((n) => (n.id === 'box' ? { ...n, container: { collapsed: true } as never } : n)) };
        const entries = queryDiagramSemanticPage(collapsed, 'page', { isVisible: (id) => id !== 'b' }).entries;

        expect(entries.find((e) => e.id === 'hid')).toMatchObject({ available: false, unavailableReason: 'Hidden by the layer Audit' });
        expect(entries.find((e) => e.id === 'kid')).toMatchObject({ available: false, unavailableReason: 'Collapsed inside Backlog' });
        expect(entries.find((e) => e.id === 'b')).toMatchObject({ available: false, unavailableReason: 'Not available in the current view' });
        expect(entries.find((e) => e.id === 'a')?.available).toBe(true);
    });

    it('stays empty for a missing page', () => {
        expect(queryDiagramSemanticPage(model, 'nope')).toEqual({ pageName: '', total: 0, matching: 0, offset: 0, entries: [] });
    });
});
