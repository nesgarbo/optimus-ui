import { createDiagramScene } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramModel, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import { BAYS, type SorterState, type Parcel, type RouteId, type Place } from '@/doc/diagram/parcel-sorter/state';

export const FIXED: DiagramEditConstraints = { move: false, resize: false, rotate: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false, structure: false };
export const POINTS: Record<Place, DiagramPoint> = { intake: { x: 260, y: 240 }, first: { x: 400, y: 240 }, second: { x: 650, y: 240 }, A: { x: 400, y: 70 }, B: { x: 650, y: 70 }, C: { x: 650, y: 425 }, reject: { x: 880, y: 240 } };
const ROUTES: [RouteId, Place, Place][] = [
    ['intake-first', 'intake', 'first'],
    ['first-A', 'first', 'A'],
    ['first-second', 'first', 'second'],
    ['second-B', 'second', 'B'],
    ['second-C', 'second', 'C'],
    ['second-reject', 'second', 'reject']
];
const BASE = { pageId: 'sorter', layerId: 'equipment', rotation: 0, ports: [], labels: [] };

export const FIXTURE: DiagramModel = {
    schemaVersion: 1,
    id: 'parcel-sorter',
    pages: [{ id: 'sorter', name: 'Sample fulfillment line' }],
    layers: [
        { id: 'equipment', pageId: 'sorter', name: 'Equipment and tracks', locked: true },
        { id: 'controls', pageId: 'sorter', name: 'Diverter controls' },
        { id: 'parcels', pageId: 'sorter', name: 'Sample parcels' }
    ],
    nodes: [
        { ...BASE, id: 'framing', type: 'sorter-frame', frame: true, bounds: { x: 25, y: 10, width: 930, height: 490 } },
        { ...BASE, id: 'intake', type: 'sorter-intake', bounds: { x: 45, y: 125, width: 180, height: 260 } },
        ...(['first', 'second'] as const).map((gate) => ({ ...BASE, layerId: 'controls', id: 'diverter-' + gate, type: 'sorter-diverter', bounds: { x: POINTS[gate].x - 70, y: 198, width: 140, height: 148 }, data: { gate } })),
        ...BAYS.map((bay) => ({ ...BASE, id: 'bay-' + bay, type: 'sorter-bay', bounds: { x: POINTS[bay].x - 72, y: POINTS[bay].y - 48, width: 144, height: 96 }, data: { bay } })),
        { ...BASE, id: 'reject', type: 'sorter-reject', bounds: { x: 810, y: 192, width: 140, height: 158 } }
    ],
    connectors: ROUTES.map(([id, from, to]) => ({ id, type: 'straight', pageId: 'sorter', layerId: 'equipment', source: { kind: 'point', point: POINTS[from] }, target: { kind: 'point', point: POINTS[to] }, waypoints: [], labels: [] }))
};
const made = createDiagramScene(FIXTURE, 'sorter');

if (made.ok === false) throw Error('Invalid conveyor fixture: ' + JSON.stringify(made.diagnostics));

export const TRACKS = made.value.connectors.map((c) => ({ id: c.id as RouteId, start: c.path.segments[0].start, end: c.path.segments[c.path.segments.length - 1].end }));

export function routePoint(id: RouteId, progress: number): DiagramPoint {
    const route = TRACKS.find((r) => r.id === id);

    if (!route) throw Error('Unknown parcel route ' + id);

    return { x: route.start.x + (route.end.x - route.start.x) * progress, y: route.start.y + (route.end.y - route.start.y) * progress };
}

export function parcelPoint(s: SorterState, p: Parcel): DiagramPoint {
    const index = s.parcels.indexOf(p);

    if (p.cleared) {
        const rank = s.parcels.filter((old) => old.cleared).indexOf(p);

        return { x: 815 + (rank % 3) * 42, y: 397 + Math.floor(rank / 3) * 38 };
    }

    if (p.route) return routePoint(p.route, p.progress);

    if (p.place === 'intake') return { x: 93 + (index % 2) * 66, y: 174 + Math.floor(index / 2) * 55 };

    if (p.status === 'delivered' || p.status === 'rejected') {
        const rank = s.parcels.filter((old) => !old.cleared && old.place === p.place && ['delivered', 'rejected'].includes(old.status)).indexOf(p);

        return { x: POINTS[p.place].x - 44 + (rank % 3) * 42, y: POINTS[p.place].y + 10 + Math.floor(rank / 3) * 36 };
    }

    return POINTS[p.place];
}

export function sorterDocument(s: SorterState): DiagramModel {
    return {
        ...FIXTURE,
        nodes: [
            ...FIXTURE.nodes,
            ...s.parcels.map((p) => {
                const point = parcelPoint(s, p);

                return { ...BASE, layerId: 'parcels', id: p.id, type: 'sorter-parcel', bounds: { x: point.x - 18, y: point.y - 18, width: 36, height: 36 }, data: { mark: p.mark, number: p.id.split('-')[1], status: p.status } };
            })
        ]
    };
}
