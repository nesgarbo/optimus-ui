/**
 * Fixtures shared by the session-layer tests. Not part of the public surface.
 *
 * @module diagram/core/session-testing
 */
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord, DiagramSession, DiagramSessionOptions, DiagramStore, DiagramStoreOptions } from '@openng/optimus-ui/types/diagram';
import { createDiagramStore } from './store';
import { createDiagramSession } from './session';

export const node = (id: string, x = 0, y = 0, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({
    id,
    pageId: 'page',
    layerId: 'layer',
    type: 'task',
    bounds: { x, y, width: 100, height: 50 },
    rotation: 0,
    ports: [],
    labels: [],
    ...extra
});

export const edge = (id: string, source: string, target: string, extra: Partial<DiagramConnectorRecord> = {}): DiagramConnectorRecord => ({
    id,
    pageId: 'page',
    layerId: 'layer',
    type: 'straight',
    source: { kind: 'node', nodeId: source },
    target: { kind: 'node', nodeId: target },
    waypoints: [],
    labels: [],
    ...extra
});

export const model = (nodes: DiagramNodeRecord[], connectors: DiagramConnectorRecord[] = [], extra: Partial<DiagramModel> = {}): DiagramModel => ({
    schemaVersion: 1,
    id: 'doc',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes,
    connectors,
    ...extra
});

export const sample = (): DiagramModel => model([node('a', 0, 0), node('b', 200, 0), node('c', 400, 0)], [edge('ab', 'a', 'b')]);

export interface Fixture {
    store: DiagramStore;
    session: DiagramSession;
}

export function makeSession(input: DiagramModel = sample(), options: DiagramSessionOptions = {}, storeOptions?: DiagramStoreOptions): Fixture {
    const made = createDiagramStore(input, storeOptions);

    if (made.ok === false) throw new Error(JSON.stringify(made.diagnostics));

    const session = createDiagramSession(made.value, 'page', { size: { width: 800, height: 600 }, ...options });

    return { store: made.value, session };
}

export const nodeOf = (store: DiagramStore, id: string) => store.getRecord('nodes', id)!;

export const mouse = (id: number, x: number, y: number, extra: Partial<import('@openng/optimus-ui/types/diagram').DiagramPointerInput> = {}) => ({ id, type: 'mouse' as const, point: { x, y }, button: 0, ...extra });
