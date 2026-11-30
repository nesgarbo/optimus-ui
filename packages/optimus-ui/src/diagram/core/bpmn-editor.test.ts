import { describe, expect, it } from 'vitest';
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramBpmnEditor } from './bpmn-editor';
import { createDiagramBpmnFlow, createDiagramBpmnNode } from './bpmn-factory';
import { createDiagramBpmnModule } from './bpmn-module';
import { bpmnEnvelope, readDiagramBpmn } from './bpmn-model';
import { createDiagramSession } from './session';
import { createDiagramStore } from './store';

const scope = { processId: 'process', scopeId: 'process' };

function setup(extra: (doc: DiagramModel, add: (id: string, name: string, data: DiagramBpmnNode, x?: number, y?: number, w?: number, h?: number, parentId?: string) => void) => void = () => undefined, kind: 'process' | 'collaboration' = 'process') {
    const doc: DiagramModel = { schemaVersion: 1, id: 'doc', pages: [{ id: 'process', name: 'P', extensions: { primeuiNotation: bpmnEnvelope({ kind }) } }], layers: [{ id: 'main', pageId: 'process', name: 'L' }], nodes: [], connectors: [] };
    const add = (id: string, name: string, data: DiagramBpmnNode, x = 0, y = 0, w = 140, h = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width: w, height: h }, ...(parentId ? { parentId } : {}) }, name, doc));

    extra(doc, add);

    const created = createDiagramStore(doc, { notationModules: [createDiagramBpmnModule()] });

    if (created.ok === false) throw new Error(JSON.stringify(created.diagnostics));

    const session = createDiagramSession(created.value, 'process');

    return { store: created.value, session, editor: new DiagramBpmnEditor(created.value, session) };
}

const ok = (r: { status: string; diagnostics: readonly { message: string }[] }) => expect(r.diagnostics.map((d) => d.message).join(' ') || r.status).toBe('committed');

describe('DiagramBpmnEditor', () => {
    it('updates a task profile and undoes it as one step', () => {
        const { store, editor } = setup((_d, add) => add('work', 'Review', { ...scope, kind: 'task', task: 'user' }));
        const result = editor.updateNode('work', { ...scope, kind: 'task', task: 'script', script: 'log()' });

        expect(result.status).toBe('committed');
        expect(readDiagramBpmn(store.getRecord('nodes', 'work')!)).toMatchObject({ task: 'script' });
        expect(store.getRecord('nodes', 'work')!.extensions!['primeuiSymbol']).toMatchObject({ id: 'bpmn.task.script' });
        expect(store.historySize).toBe(1);
    });

    it('rejects an invalid profile and leaves the graph unchanged', () => {
        const { store, editor } = setup((_d, add) => add('g', 'Gate', { ...scope, kind: 'gateway', gateway: 'exclusive' }, 0, 0, 50, 50));
        const revision = store.revision;
        const result = editor.updateNode('g', { ...scope, kind: 'gateway', gateway: 'exclusive', defaultFlowId: 'nope' });

        expect(result.status).toBe('rejected');
        expect(store.revision).toBe(revision);
    });

    it('collapses and expands a subprocess with its children kept', () => {
        const { store, editor } = setup((_d, add) => {
            add('sub', 'Check', { ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: false }, 0, 0, 400, 200);
            add('s', 'Start', { ...scope, scopeId: 'sub', kind: 'event', position: 'start', trigger: 'none' }, 20, 40, 40, 40, 'sub');
        });

        expect(editor.updateNode('sub', { ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: true }).status).toBe('committed');
        expect(store.getRecord('nodes', 'sub')!.container?.collapsed).toBe(true);
        expect(store.getRecord('nodes', 'sub')!.bounds.width).toBe(140);
        expect(editor.updateNode('sub', { ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: false }).status).toBe('committed');
        expect(store.getRecord('nodes', 'sub')!.bounds.width).toBe(400);
        expect(store.getRecord('nodes', 's')).toBeDefined();
    });

    it('attaches a boundary event and places it', () => {
        const { store, editor } = setup((_d, add) => add('work', 'Work', { ...scope, kind: 'task', task: 'service' }, 0, 0, 200, 100));

        expect(editor.attach('b', 'work', 'timer', false).status).toBe('committed');
        expect(store.getRecord('nodes', 'b')!.attachment).toMatchObject({ nodeId: 'work', side: 'bottom', offset: 0.75 });
        expect(editor.placeAttachment('b', 'top', 0.25).status).toBe('committed');
        expect(store.getRecord('nodes', 'b')!.attachment).toMatchObject({ side: 'top', offset: 0.25 });
    });

    it('connects, rejects an illegal flow and keeps the default flow slash in sync', () => {
        const { store, editor } = setup((_d, add) => {
            add('g', 'Gate', { ...scope, kind: 'gateway', gateway: 'exclusive' }, 0, 0, 50, 50);
            add('a', 'A', { ...scope, kind: 'task', task: 'none' }, 200, 0);
            add('e', 'E', { ...scope, kind: 'event', position: 'end', trigger: 'none' }, 400, 0, 40, 40);
        });
        const seq: DiagramBpmnFlow = { ...scope, kind: 'sequence' };

        expect((editor.connect('f1', 'g', 'a', seq) as { result: { status: string } }).result.status).toBe('committed');
        expect((editor.connect('bad', 'e', 'a', seq) as { result: { status: string } | null }).result?.status).not.toBe('committed');
        expect(editor.updateNode('g', { ...scope, kind: 'gateway', gateway: 'exclusive', defaultFlowId: 'f1' }).status).toBe('committed');
        expect(store.getRecord('connectors', 'f1')!.sourceDecorator).toMatchObject({ kind: 'slash' });
    });

    it('categorizes enclosed members and cleans up on delete', () => {
        const { store, editor } = setup((doc, add) => {
            doc.pages[0].extensions = { primeuiNotation: bpmnEnvelope({ kind: 'process', categoryCatalog: { version: 1, categories: [{ id: 'review', name: 'Review', values: [{ id: 'priority', value: 'Priority', memberIds: [] }] }] } }) };
            add('a', 'A', { ...scope, kind: 'task', task: 'none' }, 20, 20);
            add('frame', 'ignored', { ...scope, kind: 'group', categoryValueId: 'priority' }, 0, 0, 300, 200);
        });

        expect(editor.categorizeEnclosed('frame').status).toBe('committed');
        expect(editor.groupMemberIds('frame')).toEqual(['a']);
        expect(store.getRecord('nodes', 'frame')!.labels[0].text).toBe('Review: Priority');
        expect(editor.deleteCategorized(['a']).status).toBe('committed');
        expect(editor.groupMemberIds('frame')).toEqual([]);
    });

    it('renames local IO together with its associations', () => {
        const { store, editor } = setup((doc, add) => {
            doc.pages[0].extensions = { primeuiNotation: bpmnEnvelope({ kind: 'process', dataCatalog: { version: 1, items: [], definitions: [{ id: 'order', kind: 'object', processId: 'process', scopeId: 'process', name: 'Order' }] } }) };
            add('work', 'Work', { ...scope, kind: 'task', task: 'none', io: { inputs: [{ id: 'request' }], outputs: [] } });
            add('d', '', { ...scope, kind: 'dataReference', dataKind: 'object', definitionId: 'order' }, 0, 200, 36, 50);
            doc.connectors.push(createDiagramBpmnFlow(doc, 'in', 'd', 'work', { ...scope, kind: 'dataAssociation', direction: 'input', ioId: 'request' }));
        });

        expect(editor.renameIO('work', 'request', 'req').status).toBe('committed');
        expect(readDiagramBpmn(store.getRecord('connectors', 'in')!)).toMatchObject({ ioId: 'req' });
        expect(editor.setIO('work').status).toBe('rejected');
    });

    it('creates participants and a message flow on a collaboration page', () => {
        const { store, editor } = setup(undefined, 'collaboration');

        ok(editor.createParticipant('sender', 'process', 'main', 20, 20));
        ok(editor.createParticipant('receiver', 'process', 'main', 20, 320));
        ok(editor.create({ processId: 'sender', scopeId: 'sender', kind: 'task', task: 'send' }, { id: 'st', pageId: 'process', layerId: 'main', parentId: 'sender:lane', bounds: { x: 150, y: 45, width: 140, height: 80 } }, 'Send'));
        ok(editor.create({ processId: 'receiver', scopeId: 'receiver', kind: 'task', task: 'receive' }, { id: 'rt', pageId: 'process', layerId: 'main', parentId: 'receiver:lane', bounds: { x: 150, y: 45, width: 140, height: 80 } }, 'Receive'));
        expect((editor.connect('m', 'st', 'rt', { kind: 'message', processId: 'process', scopeId: 'process', messageVisibleKind: 'initiating' }) as { result: { status: string } }).result.status).toBe('committed');
        expect((editor.connect('x', 'st', 'rt', { kind: 'sequence', processId: 'sender', scopeId: 'sender' }) as { result: { status: string } | null }).result?.status).not.toBe('committed');
        expect(store.getRecord('connectors', 'm')!.midpointAdornment).toBeDefined();
    });
});
