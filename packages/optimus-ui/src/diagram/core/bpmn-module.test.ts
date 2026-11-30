import { describe, expect, it } from 'vitest';
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramBpmnFlow, createDiagramBpmnLibrary, createDiagramBpmnNode, createDiagramBpmnPalette, bpmnSymbolId } from './bpmn-factory';
import { createDiagramBpmnModule } from './bpmn-module';
import { bpmnEnvelope, readDiagramBpmn } from './bpmn-model';
import { inspectDiagramBpmn } from './bpmn-validate';
import { createDiagramStore } from './store';
import { createDiagramSymbolRegistry } from './symbols';
import { validateDiagramPalette } from './palette';

const scope = { processId: 'process', scopeId: 'process' };

function build(
    fill: (add: (id: string, name: string, data: DiagramBpmnNode, x?: number, y?: number, w?: number, h?: number, parentId?: string) => void, flow: (id: string, s: string, t: string, data?: DiagramBpmnFlow) => void, doc: DiagramModel) => void
): DiagramModel {
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'doc',
        pages: [{ id: 'process', name: 'P', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'L' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x = 0, y = 0, w = 140, h = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width: w, height: h }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, s: string, t: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, s, t, data));

    fill(add, flow, doc);

    return doc;
}

const create = (model: DiagramModel) => createDiagramStore(model, { notationModules: [createDiagramBpmnModule()] });

describe('BPMN module', () => {
    it('accepts a small process and reads its profiles', () => {
        const model = build((add, flow) => {
            add('start', 'Received', { ...scope, kind: 'event', position: 'start', trigger: 'message' }, 35, 90, 40, 40);
            add('review', 'Review order', { ...scope, kind: 'task', task: 'user' }, 140, 70);
            add('end', 'Complete', { ...scope, kind: 'event', position: 'end', trigger: 'none' }, 355, 90, 40, 40);
            flow('a', 'start', 'review');
            flow('b', 'review', 'end');
        });
        const store = create(model);

        expect(store.ok).toBe(true);
        expect(inspectDiagramBpmn(model).warnings).toHaveLength(0);
        expect(readDiagramBpmn(model.nodes[1])).toMatchObject({ kind: 'task', task: 'user' });
    });

    it('rejects an end event that starts a sequence flow and warns about disconnected tasks', () => {
        const model = build((add, flow) => {
            add('end', 'Done', { ...scope, kind: 'event', position: 'end', trigger: 'none' }, 0, 0, 40, 40);
            add('t', 'Task', { ...scope, kind: 'task', task: 'none' });
            flow('x', 'end', 't');
        });

        expect(create(model).ok).toBe(false);
        expect(inspectDiagramBpmn(build((add) => add('t', 'Task', { ...scope, kind: 'task', task: 'none' }))).warnings.map((w) => w.code)).toEqual(['missing-incoming', 'missing-outgoing']);
    });

    it('keeps a boundary event attached and validates its relationships', () => {
        const model = build((add, flow) => {
            add('work', 'Work', { ...scope, kind: 'task', task: 'service' }, 55, 50, 200, 110);
            add('deadline', 'Deadline', { ...scope, kind: 'boundary', trigger: 'timer', attachedToId: 'work', interrupting: false }, 0, 0, 36, 36);
            add('handler', 'Handle', { ...scope, kind: 'task', task: 'user' }, 360, 220);
            flow('timeout', 'deadline', 'handler');
        });
        const result = create(model);

        expect(result.ok).toBe(true);
        expect(model.nodes[1].parentId).toBe('work');
        expect(model.nodes[1].attachment).toMatchObject({ nodeId: 'work', side: 'bottom' });
    });

    it('requires an event subprocess to own at most one Start and no sequence flow', () => {
        const model = build((add) => {
            add('sub', 'Alert', { ...scope, kind: 'subprocess', subprocess: 'event', collapsed: false }, 0, 0, 400, 200);
            const inner = { ...scope, scopeId: 'sub' };

            add('s1', 'A', { ...inner, kind: 'event', position: 'start', trigger: 'signal', interrupting: false }, 20, 40, 40, 40, 'sub');
            add('s2', 'B', { ...inner, kind: 'event', position: 'start', trigger: 'message', interrupting: true }, 20, 100, 40, 40, 'sub');
        });

        expect(create(model).ok).toBe(false);
    });

    it('registers every standard symbol and builds a palette that validates', () => {
        const registry = createDiagramSymbolRegistry();

        for (const symbol of createDiagramBpmnLibrary().symbols) registry.register(symbol);

        expect(registry.list().length).toBeGreaterThan(150);
        expect(bpmnSymbolId({ ...scope, kind: 'gateway', gateway: 'exclusive' })).toBe('bpmn.gateway.exclusive');
        expect(validateDiagramPalette(createDiagramBpmnPalette('process')).items.length).toBeGreaterThan(30);
    });

    it('validates data bindings against the page catalog', () => {
        const base = build((add) => add('d', 'Orders', { ...scope, kind: 'dataReference', dataKind: 'store', definitionId: 'orders' }, 0, 0, 50, 50));
        const withCatalog = { ...base, pages: [{ ...base.pages[0], extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process', dataCatalog: { version: 1, items: [], definitions: [{ id: 'orders', kind: 'store', name: 'Orders' }] } }) } }] };

        expect(create(base).ok).toBe(false);
        expect(create(withCatalog).ok).toBe(true);
    });
});
