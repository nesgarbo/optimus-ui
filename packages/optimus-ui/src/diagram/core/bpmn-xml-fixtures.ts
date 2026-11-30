/**
 * Test fixtures of the BPMN XML interchange: a model with every supported family. Not part of the public surface.
 *
 * @module diagram/core/bpmn-xml-fixtures
 */
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramBpmnPage, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramBpmnFlow, createDiagramBpmnNode } from './bpmn-factory';
import { bpmnEnvelope } from './bpmn-model';

type Add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, w?: number, h?: number, parentId?: string) => void;

const scope = (processId: string, scopeId = processId) => ({ processId, scopeId });

/** One page builder. */
function page(doc: DiagramModel, id: string, name: string, profile: DiagramBpmnPage) {
    doc.pages.push({ id, name, extensions: { primeuiNotation: bpmnEnvelope(profile) } });
    doc.layers.push({ id: `${id}-layer`, pageId: id, name: 'Layer' });

    const add: Add = (nodeId, label, data, x, y, w = 140, h = 80, parentId) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id: nodeId, pageId: id, layerId: `${id}-layer`, bounds: { x, y, width: w, height: h }, ...(parentId ? { parentId } : {}) }, label, doc));
    const flow = (flowId: string, s: string, t: string, data: DiagramBpmnFlow = { ...scope(id), kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, flowId, s, t, data));

    return { add, flow };
}

/** A model with a callee process and a main process that uses every supported family except participants. */
export function createFullBpmnModel(): DiagramModel {
    const doc: DiagramModel = { schemaVersion: 1, id: 'doc', pages: [], layers: [], nodes: [], connectors: [] };
    const callee = page(doc, 'callee', 'Callee', { kind: 'process' });
    const s = scope('callee');

    callee.add('c-start', 'Go', { ...s, kind: 'event', position: 'start', trigger: 'none' }, 20, 40, 40, 40);
    callee.add('c-task', 'Work', { ...s, kind: 'task', task: 'none' }, 100, 20);
    callee.add('c-end', 'Stop', { ...s, kind: 'event', position: 'end', trigger: 'none' }, 300, 40, 40, 40);
    callee.flow('c-a', 'c-start', 'c-task');
    callee.flow('c-b', 'c-task', 'c-end');

    const main = page(doc, 'main', 'Main process', {
        kind: 'process',
        dataCatalog: {
            version: 1,
            items: [{ id: 'order', name: 'Order', structure: 'xsd:string' }],
            definitions: [
                { id: 'orderObject', kind: 'object', name: 'Order object', itemDefinitionId: 'order', processId: 'main', scopeId: 'main' },
                { id: 'orders', kind: 'store', name: 'Orders', capacity: 10 }
            ]
        },
        categoryCatalog: { version: 1, categories: [{ id: 'cat', name: 'Phase', values: [{ id: 'catIntake', value: 'Intake', memberIds: ['review', 'a'] }] }] }
    });
    const m = scope('main');

    main.add('start', 'Received', { ...m, kind: 'event', position: 'start', trigger: 'message' }, 20, 150, 40, 40);
    main.add(
        'review',
        'Review the incoming order carefully',
        { ...m, kind: 'task', task: 'user', loop: { kind: 'multiInstance', sequential: true, cardinality: 'items.length', completionCondition: 'done' }, io: { inputs: [{ id: 'in1', name: 'Order', itemDefinitionId: 'order' }], outputs: [] } },
        120,
        130
    );
    main.add('gw', 'Valid?', { ...m, kind: 'gateway', gateway: 'exclusive', defaultFlowId: 'dflt' }, 320, 145, 50, 50);
    main.add('svc', 'Process', { ...m, kind: 'task', task: 'service' }, 440, 40);
    main.add('script', 'Calc', { ...m, kind: 'task', task: 'script', script: 'total = 1 < 2 && "x"', scriptFormat: 'js' }, 440, 140);
    main.add('rule', 'Rule', { ...m, kind: 'task', task: 'businessRule', implementation: 'urn:rules:x' }, 440, 240);
    main.add('call', 'Callee', { ...m, kind: 'call', calledElement: { documentId: 'doc', processId: 'callee' } }, 640, 40);
    main.add('deadline', 'Late', { ...m, kind: 'boundary', trigger: 'timer', attachedToId: 'svc', interrupting: false }, 0, 0, 36, 36);
    main.add('handler', 'Escalate', { ...m, kind: 'task', task: 'manual' }, 640, 140);
    main.add(
        'multi',
        'Wait',
        {
            ...m,
            kind: 'event',
            position: 'intermediateCatch',
            trigger: 'multiple',
            definitions: [
                { id: 'd1', kind: 'message', reference: 'Order #1' },
                { id: 'd2', kind: 'timer', expression: 'PT5M' }
            ]
        },
        820,
        140,
        40,
        40
    );
    main.add('lthrow', 'To', { ...m, kind: 'event', position: 'intermediateThrow', trigger: 'link', link: { name: 'jump', targetId: 'lcatch' } }, 900, 40, 40, 40);
    main.add('lcatch', 'From', { ...m, kind: 'event', position: 'intermediateCatch', trigger: 'link', link: { name: 'jump' } }, 900, 340, 40, 40);
    main.add('end', 'Done', { ...m, kind: 'event', position: 'end', trigger: 'terminate' }, 1000, 340, 40, 40);
    main.add('comp', 'Undo', { ...m, kind: 'event', position: 'end', trigger: 'compensation', compensation: { activityId: 'svc', waitForCompletion: true } }, 1000, 40, 40, 40);

    main.add('sub', 'Embedded', { ...m, kind: 'subprocess', subprocess: 'ordinary', collapsed: false }, 20, 420, 360, 200);
    const inner = scope('main', 'sub');

    main.add('s1', 'In', { ...inner, kind: 'event', position: 'start', trigger: 'none' }, 20, 60, 40, 40, 'sub');
    main.add('s2', 'Inner', { ...inner, kind: 'task', task: 'send' }, 120, 40, 140, 80, 'sub');
    main.add('s3', 'Out', { ...inner, kind: 'event', position: 'end', trigger: 'none' }, 300, 60, 40, 40, 'sub');
    main.flow('i1', 's1', 's2', { ...inner, kind: 'sequence' });
    main.flow('i2', 's2', 's3', { ...inner, kind: 'sequence' });

    main.add('csub', 'Collapsed', { ...m, kind: 'subprocess', subprocess: 'transaction', collapsed: true }, 460, 440, 140, 80);
    const cinner = scope('main', 'csub');

    main.add('k1', 'Hidden', { ...cinner, kind: 'task', task: 'receive' }, 30, 60, 140, 80, 'csub');

    main.add('esub', 'Alerts', { ...m, kind: 'subprocess', subprocess: 'event', collapsed: false }, 660, 420, 360, 160);
    const ev = scope('main', 'esub');

    main.add('e1', 'Alarm', { ...ev, kind: 'event', position: 'start', trigger: 'signal', interrupting: false }, 20, 60, 40, 40, 'esub');
    main.add('e2', 'Log', { ...ev, kind: 'task', task: 'none' }, 120, 40, 140, 80, 'esub');
    main.flow('e-a', 'e1', 'e2', { ...ev, kind: 'sequence' });

    main.add('adhoc', 'Free', { ...m, kind: 'subprocess', subprocess: 'adHoc', collapsed: false, adHoc: { ordering: 'parallel', completionCondition: 'all', cancelRemainingInstances: true } }, 1080, 420, 300, 160);
    main.add('ah1', 'Any', { ...scope('main', 'adhoc'), kind: 'task', task: 'none' }, 20, 40, 140, 80, 'adhoc');

    main.add('cx', 'Complex', { ...m, kind: 'gateway', gateway: 'complex', activationCondition: 'n >= 2' }, 120, 340, 50, 50);
    main.add('eb', 'Race', { ...m, kind: 'gateway', gateway: 'eventBased' }, 220, 340, 50, 50);
    main.add('ec1', 'Msg', { ...m, kind: 'event', position: 'intermediateCatch', trigger: 'message' }, 320, 330, 40, 40);
    main.add('ec2', 'Time', { ...m, kind: 'event', position: 'intermediateCatch', trigger: 'timer' }, 320, 400, 40, 40);

    main.add('obj', '', { ...m, kind: 'dataReference', dataKind: 'object', definitionId: 'orderObject', state: 'new' }, 140, 260, 36, 50);
    main.add('store', '', { ...m, kind: 'dataReference', dataKind: 'store', definitionId: 'orders' }, 240, 260, 50, 50);
    main.add('note', 'Check twice', { ...m, kind: 'annotation' }, 120, 30, 140, 60);
    main.add('group', '', { ...m, kind: 'group', categoryValueId: 'catIntake' }, 0, 100, 300, 160);

    main.flow('a', 'start', 'review');
    main.flow('b', 'review', 'gw');
    main.flow('c', 'gw', 'svc', { ...m, kind: 'sequence', condition: 'amount > 10' });
    main.flow('dflt', 'gw', 'script');
    main.flow('d', 'svc', 'call');
    main.flow('timeout', 'deadline', 'handler');
    main.flow('f', 'script', 'rule');
    main.flow('g', 'handler', 'multi');
    main.flow('h', 'multi', 'lthrow');
    main.flow('i', 'lcatch', 'end');
    main.flow('j', 'cx', 'eb');
    main.flow('k', 'eb', 'ec1');
    main.flow('l', 'eb', 'ec2');
    main.flow('assoc', 'note', 'review', { ...m, kind: 'association', direction: 'one' });
    main.flow('din', 'obj', 'review', { ...m, kind: 'dataAssociation', direction: 'input', ioId: 'in1' });

    return doc;
}
