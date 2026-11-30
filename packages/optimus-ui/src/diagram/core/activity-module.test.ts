import { describe, expect, it } from 'vitest';
import type { DiagramActivityNode, DiagramEndpoint, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramActivitySymbols } from './activity-art';
import { DiagramActivityEditor } from './activity-editor';
import { createDiagramActivityPage } from './activity-factory';
import { createDiagramActivityModule } from './activity-module';
import { readDiagramActivity } from './activity-model';
import { diagramActivityWarnings } from './activity-validate';
import { createDiagramSession } from './session';
import { createDiagramStore } from './store';
import { validateDiagramSymbol } from './symbols';

const own = { activityId: 'p', scopeId: 'p' };
const end = (nodeId: string, portId?: string): DiagramEndpoint => ({ kind: 'node', nodeId, ...(portId ? { portId } : {}) });

function setup() {
    const initial: DiagramModel = { schemaVersion: 1, id: 'doc', pages: [createDiagramActivityPage('p', 'Activity')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const made = createDiagramStore(initial, { notationModules: [createDiagramActivityModule()] });

    if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

    const store = made.value;
    const session = createDiagramSession(store, 'p');
    const editor = new DiagramActivityEditor(store, session);
    const add = (id: string, data: DiagramActivityNode, x: number, y: number, width = 150, height = 85) => editor.create(data, { id, pageId: 'p', layerId: 'l', bounds: { x, y, width, height } });
    const ok = (r: { status: string }) => expect(r.status).toBe('committed');

    return { store, session, editor, add, ok };
}

describe('Activity symbols', () => {
    it('are valid symbol definitions', () => {
        for (const symbol of createDiagramActivitySymbols()) expect(() => validateDiagramSymbol(symbol)).not.toThrow();
    });
});

describe('Activity basics', () => {
    it('commits a small activity with control flows and no warnings', () => {
        const { store, add, editor, ok } = setup();

        ok(add('start', { ...own, kind: 'initial', name: 'Start' }, 35, 90, 40, 40));
        ok(add('review', { ...own, kind: 'action', name: 'Review order', pins: [] }, 145, 65));
        ok(add('done', { ...own, kind: 'activityFinal', name: 'Done' }, 385, 90, 40, 40));
        ok(editor.connect('begin', 'p', 'l', end('start'), end('review'), { ...own, kind: 'controlFlow' }));
        ok(editor.connect('finish', 'p', 'l', end('review'), end('done'), { ...own, kind: 'controlFlow' }));
        expect(diagramActivityWarnings(store.getSnapshot())).toEqual([]);
        expect(readDiagramActivity(store.getRecord('nodes', 'review'))).toMatchObject({ kind: 'action', name: 'Review order' });
    });

    it('orders pins, reorders anchors and rejects a connected removal', () => {
        const { store, add, editor, ok } = setup();

        ok(add('prepare', { ...own, kind: 'action', name: 'Prepare order', pins: [] }, 45, 60));
        ok(add('order', { ...own, kind: 'object', name: 'Order', datatype: 'Order', state: 'ready' }, 300, 65));
        ok(editor.addPin('prepare', 'output', 'order', 'output'));
        ok(editor.addPin('prepare', 'spare', 'receipt', 'output'));
        ok(editor.connect('prepared', 'p', 'l', end('output', 'output:port'), end('order'), { ...own, kind: 'objectFlow' }));
        expect(store.getRecord('nodes', 'output')!.attachment).toMatchObject({ side: 'right', offset: 1 / 3 });
        expect(store.getRecord('nodes', 'spare')!.attachment).toMatchObject({ offset: 2 / 3 });

        const data = JSON.parse(JSON.stringify(readDiagramActivity(store.getRecord('nodes', 'prepare'))));

        data.pins.reverse();
        ok(editor.update('prepare', data));
        expect(store.getRecord('nodes', 'spare')!.attachment!.offset).toBeCloseTo(1 / 3);
        expect(editor.removePin('output').status).toBe('rejected');
        ok(editor.removePin('spare'));
        expect(store.getRecord('nodes', 'spare')).toBeUndefined();
    });

    it('guards decisions: one supplemental input, one else', () => {
        const { add, editor, ok } = setup();

        ok(add('review', { ...own, kind: 'action', name: 'Review', pins: [] }, 35, 70));
        ok(add('decision', { ...own, kind: 'decision', name: 'Ready?' }, 250, 85, 48, 48));
        ok(add('ship', { ...own, kind: 'action', name: 'Ship', pins: [] }, 405, 25));
        ok(add('wait', { ...own, kind: 'action', name: 'Wait', pins: [] }, 405, 190));
        ok(add('stock', { ...own, kind: 'object', name: 'Stock', datatype: 'Quantity' }, 75, 275));
        ok(editor.connect('reviewed', 'p', 'l', end('review'), end('decision'), { ...own, kind: 'controlFlow' }));
        ok(editor.connect('yes', 'p', 'l', end('decision'), end('ship'), { ...own, kind: 'controlFlow', guard: 'ready' }));
        ok(editor.connect('otherwise', 'p', 'l', end('decision'), end('wait'), { ...own, kind: 'controlFlow', guard: 'else' }));
        ok(editor.connect('stock-input', 'p', 'l', end('stock'), end('decision'), { ...own, kind: 'objectFlow', decisionInput: true }));
        expect(editor.updateFlow('yes', { ...own, kind: 'controlFlow', guard: 'else' }).status).toBe('rejected');
        expect(editor.connect('again', 'p', 'l', end('stock'), end('decision'), { ...own, kind: 'objectFlow', decisionInput: true }).status).toBe('rejected');
    });
});

describe('Activity profiles', () => {
    it('owns a result pin for signal and time triggers only', () => {
        const { store, add, editor, ok } = setup();

        ok(add('send', { ...own, kind: 'sendSignal', name: 'Dispatch', pins: [], signal: 'OrderReady', target: 'Warehouse' }, 30, 50));
        ok(add('receive', { ...own, kind: 'acceptEvent', name: 'Receive order', pins: [], trigger: { kind: 'signal', signal: 'OrderReady' }, unmarshall: false }, 290, 50, 190, 85));
        ok(add('ready', { ...own, kind: 'object', name: 'Accepted order' }, 585, 50, 165, 85));
        ok(add('timer', { ...own, kind: 'acceptEvent', name: 'Wait', pins: [], trigger: { kind: 'time', expression: '5 minutes', relative: true }, unmarshall: false }, 60, 230, 70, 70));
        ok(add('change', { ...own, kind: 'acceptEvent', name: 'Stock ready', pins: [], trigger: { kind: 'change', expression: 'stock > 0' }, unmarshall: false }, 290, 225, 190, 85));
        ok(editor.addPin('send', 'argument', 'order', 'input'));
        ok(editor.connect('accepted', 'p', 'l', end('receive:result', 'receive:result:port'), end('ready'), { ...own, kind: 'objectFlow' }));
        ok(editor.updateEvent('timer', { kind: 'change', expression: 'stock > 0' }));
        expect(store.getRecord('nodes', 'timer:result')).toBeUndefined();
        expect(editor.updateEvent('receive', { kind: 'change', expression: 'stock > 0' }).status).toBe('rejected');
        expect(store.getRecord('nodes', 'receive:result')).toBeDefined();
        ok(editor.updateEvent('timer', { kind: 'time', expression: '1 hour', relative: true }));
        expect(store.getRecord('nodes', 'timer:result')).toBeDefined();
    });

    it('moves a connected pair into a structured scope and rejects half of it', () => {
        const { store, add, editor, ok } = setup();

        ok(add('scope', { ...own, kind: 'structured', name: 'Fulfill', pins: [] }, 205, 30, 480, 360));
        ok(add('input-object', { ...own, kind: 'object', name: 'Order' }, 15, 170, 140, 80));
        ok(add('work', { ...own, scopeId: 'scope', kind: 'action', name: 'Pack', pins: [] }, 130, 137.5));
        ok(editor.addPin('scope', 'boundary', 'order', 'input'));
        ok(editor.addPin('work', 'payload', 'order', 'input'));
        ok(editor.connect('outer', 'p', 'l', end('input-object'), end('boundary', 'boundary:port'), { ...own, kind: 'objectFlow' }));
        ok(editor.connect('inner', 'p', 'l', end('boundary', 'boundary:inner'), end('payload', 'payload:port'), { ...own, scopeId: 'scope', kind: 'objectFlow' }));
        ok(add('audit', { ...own, kind: 'action', name: 'Audit', pins: [] }, 255, 285));
        ok(add('record', { ...own, kind: 'action', name: 'Record', pins: [] }, 485, 285));
        ok(editor.connect('audit-record', 'p', 'l', end('audit'), end('record'), { ...own, kind: 'controlFlow' }));
        expect(editor.moveContents(['audit'], 'scope').status).toBe('rejected');
        ok(editor.moveContents(['audit', 'record'], 'scope'));
        expect(store.getRecord('nodes', 'audit')).toMatchObject({ parentId: 'scope', bounds: { x: 50, y: 255 } });
        expect(store.getRecord('connectors', 'audit-record')!.parentId).toBe('scope');
    });

    it('keeps partitions and notes separate, and describes handlers', () => {
        const { store, add, editor, ok } = setup();

        ok(add('team', { ...own, kind: 'partition', name: 'Operations', members: [], orientation: 'horizontal', isDimension: false }, 10, 15, 675, 260));
        ok(add('review', { ...own, kind: 'action', name: 'Review', pins: [] }, 120, 100));
        ok(add('ship', { ...own, kind: 'action', name: 'Ship', pins: [] }, 435, 100));
        ok(add('note', { ...own, kind: 'note', name: 'Delivery note', text: 'Check the dispatch window.' }, 300, 335, 245, 90));
        ok(editor.connect('review-ship', 'p', 'l', end('review'), end('ship'), { ...own, kind: 'controlFlow' }));
        expect(editor.annotate('note-link', 'note', 'ship', { ...own, kind: 'annotation' }).status).toBe('committed');
        ok(editor.update('team', { ...own, kind: 'partition', name: 'Operations', members: ['review', 'ship', 'review-ship'], orientation: 'horizontal', isDimension: false }));
        ok(editor.update('team', { ...own, kind: 'partition', name: 'Operations', members: ['review', 'ship', 'review-ship'], orientation: 'vertical', isDimension: false }));
        expect(editor.annotate('invalid-note', 'note', 'team', { ...own, kind: 'annotation' }).status).toBe('rejected');
        expect(store.getRecord('connectors', 'invalid-note')).toBeUndefined();

        ok(add('protected', { ...own, kind: 'action', name: 'Charge card', pins: [] }, 40, 470));
        ok(add('handler', { ...own, kind: 'action', name: 'Recover', pins: [] }, 505, 470));
        ok(editor.addPin('handler', 'exception', 'exception', 'input'));
        expect(editor.connectHandler('handler-link', { ...own, kind: 'exceptionHandler', protectedNodeId: 'protected', handlerBodyId: 'handler', exceptionInputId: 'exception', exceptionTypes: ['PaymentError'], name: 'Recovery' }).status).toBe(
            'committed'
        );
        expect(
            editor.updateHandler('handler-link', { ...own, kind: 'exceptionHandler', protectedNodeId: 'protected', handlerBodyId: 'handler', exceptionInputId: 'exception', exceptionTypes: ['PaymentError', 'Timeout'], name: 'Retry manually' }).status
        ).toBe('committed');
        expect(editor.connect('invalid-flow', 'p', 'l', end('protected'), end('handler'), { ...own, kind: 'controlFlow' }).status).toBe('rejected');
    });

    it('duplicates an action with its pins under fresh identities, and refuses a copy with a missing owner', () => {
        const { store, session, add, editor, ok } = setup();

        ok(add('prepare', { ...own, kind: 'action', name: 'Prepare order', pins: [] }, 45, 60));
        ok(editor.addPin('prepare', 'output', 'order', 'output'));

        const copied = session.clipboard.duplicate(['prepare', 'output']);

        expect(copied.status).toBe('committed');

        const actions = store.getSnapshot().nodes.filter((n) => readDiagramActivity(n)?.kind === 'action');
        const copy = actions.find((n) => n.id !== 'prepare')!;
        const data = readDiagramActivity(copy) as Extract<DiagramActivityNode, { kind: 'action' }>;

        expect(data.pins).toHaveLength(1);
        expect(data.pins[0]).not.toBe('output');
        expect(store.getRecord('nodes', data.pins[0])).toMatchObject({ parentId: copy.id });
        expect(session.clipboard.duplicate(['output']).status).not.toBe('committed');
    });
});
