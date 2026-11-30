import type { DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { BATCHES, PRODUCTS, OPERATORS, PORTS, type Order, type Product, type PipelineRow, type OperatorId } from '@/doc/diagram/data-pipeline-lab/fixture';

export interface PipelineDiagnostic {
    nodeId: string;
    code: 'missing-input' | 'incompatible' | 'cycle' | 'invalid-input' | 'unsupported' | 'capacity';
    message: string;
}
export interface PipelineStage {
    nodeId: string;
    rows: PipelineRow[];
    outputs: Record<string, PipelineRow[]>;
    inputCount: number;
    note: string;
}
export interface PipelinePlan {
    stages: PipelineStage[];
    diagnostics: PipelineDiagnostic[];
}
const row = (id: string): PipelineRow => ({ id, label: id, sku: '', quantity: 0, paid: true, category: '', unitCents: 0, totalCents: 0, available: true, reason: '', members: [id] });

export function evaluatePipeline(model: DiagramReadonly<DiagramModel>, batches: Readonly<Record<string, readonly Order[]>> = BATCHES, products: readonly Product[] = PRODUCTS): PipelinePlan {
    const diagnostics: PipelineDiagnostic[] = [],
        stages: PipelineStage[] = [];
    const issue = (nodeId: string, code: PipelineDiagnostic['code'], message: string) => diagnostics.push({ nodeId, code, message });
    const nodes = new Map(model.nodes.map((n) => [n.id, n])),
        incoming = new Map<string, (typeof model.connectors)[number][]>(),
        outgoing = new Map<string, string[]>();

    if (!nodes.size || nodes.size > 10 || model.connectors.length > 24) issue('orders', 'unsupported', 'Use at most ten known operators and twenty-four connections.');

    for (const n of nodes.values()) {
        const op = OPERATORS.find((o) => o.id === n.id);

        if (!op || n.data?.['kind'] !== op.kind) {
            issue(n.id, 'unsupported', 'Unknown operator. Restore the authored graph.');
            continue;
        }

        const ports = PORTS[op.id];

        if (n.ports.length !== ports.length || ports.some((p) => !n.ports.some((q) => q.id === p.id && q.direction === p.direction && q.connectionType === p.type && q.capacity === (p.direction === 'input' ? 1 : 4))))
            issue(n.id, 'incompatible', 'Port contract changed. Restore the authored typed ports.');

        incoming.set(n.id, []);
        outgoing.set(n.id, []);
    }

    for (const e of model.connectors) {
        if (e.source.kind !== 'node' || e.target.kind !== 'node') {
            issue(e.target.kind === 'node' ? e.target.nodeId : 'orders', 'incompatible', 'Use named output and input ports.');
            continue;
        }

        const sourceEndpoint = e.source,
            targetEndpoint = e.target;
        const source = nodes.get(sourceEndpoint.nodeId)?.ports.find((p) => p.id === sourceEndpoint.portId),
            target = nodes.get(targetEndpoint.nodeId)?.ports.find((p) => p.id === targetEndpoint.portId);

        if (!source || !target || source.direction !== 'output' || target.direction !== 'input' || source.connectionType !== target.connectionType) {
            issue(e.target.nodeId, 'incompatible', 'Connect matching row types from an output to an input.');
            continue;
        }

        incoming.get(e.target.nodeId)?.push(e);
        outgoing.get(e.source.nodeId)?.push(e.target.nodeId);
    }

    for (const n of nodes.values())
        for (const p of n.ports) {
            const count = model.connectors.filter((e) =>
                p.direction === 'input' ? e.target.kind === 'node' && e.target.nodeId === n.id && e.target.portId === p.id : e.source.kind === 'node' && e.source.nodeId === n.id && e.source.portId === p.id
            ).length;

            if (p.direction === 'input' && count === 0) issue(n.id, 'missing-input', 'Missing ' + (PORTS[n.id as OperatorId]?.find((q) => q.id === p.id)?.label ?? 'input') + '. Reconnect this input.');

            if (count > (p.direction === 'input' ? 1 : 4)) issue(n.id, 'capacity', 'Port capacity exceeded. Reconnect the existing link.');
        }

    const degree = new Map([...nodes.keys()].map((id) => [id, incoming.get(id)?.length ?? 0])),
        queue = [...nodes.keys()].filter((id) => degree.get(id) === 0),
        ordered: string[] = [];

    while (queue.length) {
        const id = queue.shift()!;

        ordered.push(id);

        for (const next of outgoing.get(id) ?? []) {
            degree.set(next, degree.get(next)! - 1);
            if (degree.get(next) === 0) queue.push(next);
        }
    }

    if (ordered.length !== nodes.size) issue([...nodes.keys()].find((id) => !ordered.includes(id)) ?? 'join', 'cycle', 'Cycle detected. Connect an earlier stage or restore the pipeline.');

    if (diagnostics.length) return { stages: [], diagnostics };

    const result = new Map<string, Record<string, PipelineRow[]>>();

    for (const id of ordered) {
        const n = nodes.get(id)!,
            data = n.data ?? {};

        const input = (port: string) => {
            const e = incoming.get(id)?.find((e) => e.target.kind === 'node' && e.target.portId === port);

            return e?.source.kind === 'node' ? (result.get(e.source.nodeId)?.[e.source.portId ?? ''] ?? []).map((r) => ({ ...r, members: [...r.members] })) : [];
        };

        let rows: PipelineRow[] = [],
            outputs: Record<string, PipelineRow[]> = {},
            count = 0,
            note = '';
        const invalid = (message: string) => issue(id, 'invalid-input', message);

        switch (id as OperatorId) {
            case 'orders': {
                const source = typeof data['preset'] === 'string' ? batches[data['preset']] : undefined;

                if (
                    !source ||
                    source.length > 36 ||
                    source.length < 1 ||
                    new Set(source.map((r) => r.id)).size !== source.length ||
                    source.some(
                        (r) =>
                            typeof r.id !== 'string' ||
                            !r.id ||
                            r.id.length > 40 ||
                            typeof r.sku !== 'string' ||
                            r.sku.length > 40 ||
                            !Number.isSafeInteger(r.quantity) ||
                            Math.abs(r.quantity) > 100 ||
                            typeof r.paid !== 'boolean' ||
                            typeof r.channel !== 'string'
                    )
                ) {
                    invalid('Batch requires 1–36 unique orders with bounded integer quantities.');
                    break;
                }

                rows = source.map((r) => ({ ...row(r.id), sku: r.sku, quantity: r.quantity, paid: r.paid }));
                note = rows.length + ' source orders';
                break;
            }

            case 'catalog': {
                if (
                    !products.length ||
                    products.length > 12 ||
                    new Set(products.map((p) => p.id)).size !== products.length ||
                    products.some(
                        (p) =>
                            typeof p.id !== 'string' ||
                            !p.id ||
                            typeof p.name !== 'string' ||
                            !p.name ||
                            typeof p.category !== 'string' ||
                            !p.category ||
                            !Number.isSafeInteger(p.unitCents) ||
                            p.unitCents < 0 ||
                            p.unitCents > 100000000 ||
                            typeof p.available !== 'boolean'
                    )
                ) {
                    invalid('Catalog requires up to twelve unique SKUs with integer prices in cents.');
                    break;
                }

                rows = products.map((p) => ({ ...row(p.id), sku: p.id, label: p.name, category: p.category, unitCents: p.unitCents, available: p.available }));
                note = rows.length + ' price records';
                break;
            }

            case 'normalize':
                rows = input('normalize-in');
                count = rows.length;

                if (typeof data['normalize'] !== 'boolean') {
                    invalid('Choose whether to normalize SKUs.');
                    break;
                }

                rows = rows.map((r) => ({ ...r, sku: data['normalize'] ? r.sku.trim().toUpperCase() : r.sku }));
                note = data['normalize'] ? 'Trim + uppercase SKU' : 'Original SKU preserved';
                break;

            case 'join': {
                rows = input('join-orders');
                const catalog = input('join-catalog');

                count = rows.length + catalog.length;
                const lookup = new Map(catalog.map((p) => [p.sku, p]));

                rows = rows.map((r) => {
                    const p = lookup.get(r.sku);

                    return p
                        ? { ...r, label: p.label, category: p.category, unitCents: p.unitCents, totalCents: r.quantity * p.unitCents, available: p.available, reason: p.available ? '' : 'Product unavailable' }
                        : { ...r, available: false, reason: 'Unknown SKU' };
                });

                if (rows.some((r) => !Number.isSafeInteger(r.totalCents))) {
                    invalid('Line total exceeds exact integer arithmetic.');
                    break;
                }

                note = rows.filter((r) => r.reason === 'Unknown SKU').length + ' unmatched · left join';
                break;
            }

            case 'filter':
                rows = input('filter-in');
                count = rows.length;

                if (typeof data['paidOnly'] !== 'boolean') {
                    invalid('Choose the payment filter.');
                    break;
                }

                rows = rows.filter((r) => !data['paidOnly'] || r.paid);
                note = count - rows.length + ' unpaid orders excluded';
                break;

            case 'validate': {
                const source = input('validate-in');

                count = source.length;

                if (!Number.isSafeInteger(data['maxQuantity']) || Number(data['maxQuantity']) < 1 || Number(data['maxQuantity']) > 20) {
                    invalid('Quantity limit must be an integer from 1 to 20.');
                    break;
                }

                const classified = source.map((r) => ({ ...r, reason: r.quantity <= 0 ? 'Invalid quantity' : r.reason || (r.quantity > Number(data['maxQuantity']) ? 'Quantity above limit' : '') }));

                rows = classified.filter((r) => !r.reason);
                const issues = classified.filter((r) => !!r.reason);

                outputs = { 'validate-accepted': rows, 'validate-issues': issues };
                note = rows.length + ' accepted / ' + issues.length + ' issues';
                break;
            }

            case 'summary': {
                const source = input('summary-in');

                count = source.length;
                const groups = new Map<string, PipelineRow>();

                for (const r of source) {
                    const group = groups.get(r.category) ?? { ...row(r.category), label: r.category, category: r.category, members: [], quantity: 0 };

                    group.totalCents += r.totalCents;
                    group.quantity += r.quantity;
                    group.members.push(...r.members);
                    groups.set(r.category, group);
                }

                rows = [...groups.values()].sort((a, b) => a.id.localeCompare(b.id));

                if (rows.some((r) => !Number.isSafeInteger(r.totalCents) || !Number.isSafeInteger(r.quantity))) {
                    invalid('Grouped total exceeds exact integer arithmetic.');
                    break;
                }

                note = rows.length + ' category groups · exact cents';
                break;
            }

            case 'accepted':
                rows = input('accepted-in');
                count = rows.length;
                note = 'Ready for fulfillment';
                break;

            case 'review': {
                const source = input('review-in');

                count = source.length;
                const rejected = source.filter((r) => r.reason === 'Unknown SKU' || r.reason === 'Invalid quantity');

                rows = source.filter((r) => !rejected.includes(r));
                outputs = { 'review-reject': rejected };
                note = rows.length + ' held / ' + rejected.length + ' rejected';
                break;
            }

            case 'reject':
                rows = input('reject-in');
                count = rows.length;
                note = 'Correct source orders before retry';
                break;
        }

        if (diagnostics.length) return { stages: [], diagnostics };

        for (const port of n.ports.filter((p) => p.direction === 'output')) if (!outputs[port.id]) outputs[port.id] = rows;
        result.set(id, outputs);
        stages.push({ nodeId: id, rows, outputs, inputCount: count, note });
    }

    return { stages, diagnostics };
}
