import type { DiagramCommand, DiagramConnectionOptions, DiagramEditConstraints, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

export const OPERATORS = [
    { id: 'orders', name: 'Order batch', kind: 'orders', icon: 'database', summary: 'Thirty fictional order lines', x: 0, y: 0, height: 166 },
    { id: 'catalog', name: 'Product catalog', kind: 'catalog', icon: 'table', summary: 'SKU, category and price in cents', x: 0, y: 230, height: 166 },
    { id: 'normalize', name: 'Normalize SKU', kind: 'normalize', icon: 'sync', summary: 'Trim SKU whitespace and uppercase', x: 212, y: 0, height: 166 },
    { id: 'join', name: 'Join catalog', kind: 'join', icon: 'database', summary: 'Left join orders to catalog by SKU', x: 212, y: 230, height: 196 },
    { id: 'filter', name: 'Payment filter', kind: 'filter', icon: 'filter', summary: 'Keep paid orders, or compare all', x: 424, y: 0, height: 166 },
    { id: 'validate', name: 'Validate orders', kind: 'validate', icon: 'check-circle', summary: 'Split accepted orders from issues', x: 424, y: 230, height: 196 },
    { id: 'summary', name: 'Revenue by category', kind: 'summary', icon: 'table', summary: 'Group accepted revenue in exact cents', x: 636, y: 0, height: 180 },
    { id: 'accepted', name: 'Accepted orders', kind: 'accepted', icon: 'check-circle', summary: 'Orders ready for fulfillment', x: 636, y: 230, height: 166 },
    { id: 'review', name: 'Review triage', kind: 'review', icon: 'exclamation-triangle', summary: 'Hold unavailable or large orders', x: 424, y: 480, height: 180 },
    { id: 'reject', name: 'Rejected orders', kind: 'reject', icon: 'times', summary: 'Unknown SKUs and invalid quantities', x: 636, y: 480, height: 180 }
] as const;
export type OperatorId = (typeof OPERATORS)[number]['id'];
export const PRESETS = [
    { label: 'Studio restock · 30 orders', value: 'studio' },
    { label: 'Launch day · 32 orders', value: 'launch' }
];
export interface Order {
    id: string;
    sku: string;
    quantity: number;
    paid: boolean;
    channel: string;
}
export interface Product {
    id: string;
    name: string;
    category: string;
    unitCents: number;
    available: boolean;
}
export interface PipelineRow {
    id: string;
    label: string;
    sku: string;
    quantity: number;
    paid: boolean;
    category: string;
    unitCents: number;
    totalCents: number;
    available: boolean;
    reason: string;
    members: string[];
}
export const PRODUCTS: readonly Product[] = [
    { id: 'REC', name: 'Field recorder', category: 'gear', unitCents: 12995, available: true },
    { id: 'LAMP', name: 'Studio light', category: 'lighting', unitCents: 4995, available: true },
    { id: 'PRINT', name: 'Harbor print', category: 'prints', unitCents: 1875, available: true },
    { id: 'CABLE', name: 'Cable pouch', category: 'gear', unitCents: 895, available: true },
    { id: 'FRAME', name: 'Frame kit', category: 'prints', unitCents: 3250, available: true },
    { id: 'MIC', name: 'Test microphone', category: 'gear', unitCents: 7999, available: false }
];
export const BATCHES: Readonly<Record<string, readonly Order[]>> = Object.fromEntries(
    ['studio', 'launch'].map((preset) => [
        preset,
        Array.from({ length: preset === 'studio' ? 30 : 32 }, (_, i): Order => {
            const sku = PRODUCTS[(i + (preset === 'launch' ? 2 : 0)) % PRODUCTS.length].id;

            return {
                id: (preset === 'studio' ? 'S' : 'L') + String(i + 1).padStart(2, '0'),
                sku: i === 7 || i === 19 ? 'MYSTERY' : i % 4 === 0 ? ' ' + sku.toLowerCase() + ' ' : sku,
                quantity: i === 11 ? -1 : i === 23 || (preset === 'launch' && i % 9 === 0) ? 9 : (i % 3) + 1,
                paid: i % 9 !== 4,
                channel: i % 2 ? 'retail' : 'web'
            };
        })
    ])
);
export const PORTS: Readonly<Record<OperatorId, readonly { id: string; direction: 'input' | 'output'; type: string; label: string }[]>> = {
    orders: [{ id: 'orders-out', direction: 'output', type: 'orders', label: 'Raw orders' }],
    catalog: [{ id: 'catalog-out', direction: 'output', type: 'products', label: 'Products' }],
    normalize: [
        { id: 'normalize-in', direction: 'input', type: 'orders', label: 'Orders' },
        { id: 'normalize-out', direction: 'output', type: 'orders', label: 'Normalized orders' }
    ],
    join: [
        { id: 'join-orders', direction: 'input', type: 'orders', label: 'Orders' },
        { id: 'join-catalog', direction: 'input', type: 'products', label: 'Catalog' },
        { id: 'join-out', direction: 'output', type: 'enriched', label: 'Enriched orders' }
    ],
    filter: [
        { id: 'filter-in', direction: 'input', type: 'enriched', label: 'Enriched orders' },
        { id: 'filter-out', direction: 'output', type: 'enriched', label: 'Selected orders' }
    ],
    validate: [
        { id: 'validate-in', direction: 'input', type: 'enriched', label: 'Selected orders' },
        { id: 'validate-accepted', direction: 'output', type: 'enriched', label: 'Accepted' },
        { id: 'validate-issues', direction: 'output', type: 'issues', label: 'Issues' }
    ],
    summary: [{ id: 'summary-in', direction: 'input', type: 'enriched', label: 'Accepted orders' }],
    accepted: [{ id: 'accepted-in', direction: 'input', type: 'enriched', label: 'Accepted orders' }],
    review: [
        { id: 'review-in', direction: 'input', type: 'issues', label: 'Issues' },
        { id: 'review-reject', direction: 'output', type: 'issues', label: 'Hard rejects' }
    ],
    reject: [{ id: 'reject-in', direction: 'input', type: 'issues', label: 'Rejected orders' }]
};
const LINKS = [
    ['orders', 'orders-out', 'normalize', 'normalize-in'],
    ['normalize', 'normalize-out', 'join', 'join-orders'],
    ['catalog', 'catalog-out', 'join', 'join-catalog'],
    ['join', 'join-out', 'filter', 'filter-in'],
    ['filter', 'filter-out', 'validate', 'validate-in'],
    ['validate', 'validate-accepted', 'summary', 'summary-in'],
    ['validate', 'validate-accepted', 'accepted', 'accepted-in'],
    ['validate', 'validate-issues', 'review', 'review-in'],
    ['review', 'review-reject', 'reject', 'reject-in']
];

const CORRIDORS: Readonly<Record<string, readonly { x: number; y: number }[]>> = {
    'join-orders': [
        { x: 406, y: 83 },
        { x: 406, y: 210 },
        { x: 194, y: 210 },
        { x: 194, y: 230 + 196 / 3 }
    ],
    'join-catalog': [
        { x: 194, y: 313 },
        { x: 194, y: 230 + (196 * 2) / 3 }
    ],
    'filter-in': [
        { x: 412, y: 328 },
        { x: 412, y: 83 }
    ],
    'validate-in': [
        { x: 620, y: 83 },
        { x: 620, y: 200 },
        { x: 406, y: 200 },
        { x: 406, y: 328 }
    ],
    'summary-in': [
        { x: 614, y: 230 + 196 / 3 },
        { x: 614, y: 90 }
    ],
    'accepted-in': [
        { x: 620, y: 230 + 196 / 3 },
        { x: 620, y: 313 }
    ],
    'review-in': [
        { x: 620, y: 230 + (196 * 2) / 3 },
        { x: 620, y: 455 },
        { x: 406, y: 455 },
        { x: 406, y: 570 }
    ]
};

export function pipelineDocument(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'order-workbench',
        pages: [{ id: 'pipeline', name: 'Order workbench' }],
        layers: [{ id: 'operators', pageId: 'pipeline', name: 'Operators' }],
        nodes: OPERATORS.map((op) => {
            const inputs = PORTS[op.id].filter((p) => p.direction === 'input'),
                outputs = PORTS[op.id].filter((p) => p.direction === 'output');

            return {
                id: op.id,
                type: 'pipeline-operator',
                pageId: 'pipeline',
                layerId: 'operators',
                bounds: { x: op.x, y: op.y, width: 176, height: op.height },
                rotation: 0,
                labels: [],
                ports: PORTS[op.id].map((p) => {
                    const list = p.direction === 'input' ? inputs : outputs;

                    return {
                        id: p.id,
                        mode: 'dynamic' as const,
                        position: { x: p.direction === 'input' ? 0 : 1, y: (list.indexOf(p) + 1) / (list.length + 1) },
                        direction: p.direction,
                        connectionType: p.type,
                        capacity: p.direction === 'input' ? 1 : 4,
                        data: { title: p.label + ' · ' + p.type }
                    };
                }),
                data: { kind: op.kind, preset: 'studio', normalize: true, paidOnly: true, maxQuantity: 5 }
            };
        }),
        connectors: LINKS.map(([source, sourcePort, target, targetPort]) => ({
            id: 'link-' + targetPort,
            type: 'orthogonal',
            pageId: 'pipeline',
            layerId: 'operators',
            source: { kind: 'node', nodeId: source, portId: sourcePort },
            target: { kind: 'node', nodeId: target, portId: targetPort },
            waypoints: [...(CORRIDORS[targetPort] ?? [])],
            labels: [],
            targetDecorator: { kind: 'arrow', size: 8 }
        }))
    };
}

export const pipelineConnections: DiagramConnectionOptions = { allowCycles: false, allowSelfLoops: false, allowDangling: false };
export const pipelinePolicy: ReadonlyMap<string, DiagramEditConstraints> = new Map(
    OPERATORS.map((op) => [op.id, { resize: false, rotate: false, delete: false, duplicate: false, labels: false, ports: false, content: true, move: true, connect: true, reconnect: true }])
);
export const money = (cents: number): string => '$' + (cents / 100).toFixed(2);

export function pipelineResetCommands(current: DiagramReadonly<DiagramModel>): DiagramCommand[] {
    const fixture = pipelineDocument();

    return [
        ...current.connectors.filter((e) => !fixture.connectors.some((c) => c.id === e.id)).map((e): DiagramCommand => ({ kind: 'remove', collection: 'connectors', id: e.id })),
        ...fixture.nodes.map((n): DiagramCommand => ({ kind: 'update', collection: 'nodes', id: n.id, changes: { bounds: n.bounds, data: n.data } })),
        ...fixture.connectors.map((e, index): DiagramCommand =>
            current.connectors.some((c) => c.id === e.id)
                ? { kind: 'update', collection: 'connectors', id: e.id, changes: { source: e.source, target: e.target, waypoints: e.waypoints, labels: e.labels, targetDecorator: e.targetDecorator, type: e.type } }
                : { kind: 'add', collection: 'connectors', record: e, index }
        )
    ];
}
