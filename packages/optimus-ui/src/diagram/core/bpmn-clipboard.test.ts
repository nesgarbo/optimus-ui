import { describe, expect, it } from 'vitest';
import type { DiagramBpmnNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { captureDiagramClipboard, planDiagramPaste } from './clipboard';
import { createDiagramBpmnFlow, createDiagramBpmnNode } from './bpmn-factory';
import { createDiagramBpmnModule } from './bpmn-module';
import { bpmnEnvelope, diagramBpmnCategoryCatalog, diagramBpmnDataCatalog, readDiagramBpmn } from './bpmn-model';
import { createDiagramStore } from './store';

const scope = { processId: 'process', scopeId: 'process' };
const modules = [createDiagramBpmnModule()];

function model(): DiagramModel {
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'doc',
        pages: [
            {
                id: 'process',
                name: 'P',
                extensions: {
                    primeuiNotation: bpmnEnvelope({
                        kind: 'process',
                        dataCatalog: {
                            version: 1,
                            items: [{ id: 'item', name: 'Order', isCollection: true }],
                            definitions: [
                                { id: 'order', kind: 'object', processId: 'process', scopeId: 'process', itemDefinitionId: 'item' },
                                { id: 'unused', kind: 'store' }
                            ]
                        },
                        categoryCatalog: { version: 1, categories: [{ id: 'cat', name: 'Cat', values: [{ id: 'val', value: 'Val', memberIds: ['a', 'other'] }] }] }
                    })
                }
            }
        ],
        layers: [{ id: 'main', pageId: 'process', name: 'L' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y = 0, w = 140, h = 80) => doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width: w, height: h } }, name, doc));

    add('a', 'A', { ...scope, kind: 'task', task: 'none' }, 0);
    add('other', 'Other', { ...scope, kind: 'task', task: 'none' }, 200);
    add('d', '', { ...scope, kind: 'dataReference', dataKind: 'object', definitionId: 'order' }, 0, 200, 36, 50);
    add('frame', '', { ...scope, kind: 'group', categoryValueId: 'val' }, 0, 300, 200, 120);
    add('c1', 'Catch', { ...scope, kind: 'event', position: 'intermediateCatch', trigger: 'link', link: { name: 'hop' } }, 400, 0, 40, 40);
    add('t1', 'Throw', { ...scope, kind: 'event', position: 'intermediateThrow', trigger: 'link', link: { name: 'hop', targetId: 'c1' } }, 500, 0, 40, 40);
    doc.connectors.push(createDiagramBpmnFlow(doc, 'f', 'a', 'other', { ...scope, kind: 'sequence' }));

    return doc;
}

const paste = (m: DiagramModel, ids: string[]) => {
    const captured = captureDiagramClipboard(m, ids, { notationModules: modules });

    if (captured.ok === false) throw new Error('capture');

    return planDiagramPaste(m, captured.fragment, { pageId: 'process', layerId: 'main', offset: { x: 30, y: 30 } }, { notationModules: modules });
};

describe('BPMN clipboard', () => {
    it('copies a graph with only the dependencies it needs, remapped and valid', () => {
        const created = createDiagramStore(model(), { notationModules: modules });

        if (created.ok === false) throw new Error(JSON.stringify(created.diagnostics));

        const plan = paste(model(), ['a', 'other', 'f', 'd', 'frame', 'c1', 't1']);

        expect(plan.ok).toBe(true);

        if (plan.ok === false) return;

        const result = created.value.transact({ id: 'paste', origin: { kind: 'user' }, commands: plan.commands });

        expect(result.diagnostics.map((d) => d.message).join(' ') || result.status).toBe('committed');

        const snapshot = created.value.getSnapshot();
        const data = diagramBpmnDataCatalog(snapshot, 'process')!;

        expect(data.definitions.filter((d) => d.id !== 'unused' && d.id !== 'order')).toHaveLength(1);
        expect(data.items).toHaveLength(2);
        expect(diagramBpmnCategoryCatalog(snapshot, 'process')!.categories).toHaveLength(2);

        const throws = snapshot.nodes.filter((n) => (readDiagramBpmn(n) as { link?: { name: string } })?.link && (readDiagramBpmn(n) as { position?: string }).position === 'intermediateThrow');

        expect(throws).toHaveLength(2);
        expect(new Set(throws.map((n) => (readDiagramBpmn(n) as { link: { name: string } }).link.name)).size).toBe(2);
    });

    it('rejects a Link throw copied without its catch and a connector without its endpoints', () => {
        expect(paste(model(), ['t1']).ok).toBe(false);
        expect(paste(model(), ['f']).ok).toBe(false);
    });
});
