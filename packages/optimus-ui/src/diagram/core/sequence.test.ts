import { describe, expect, it } from 'vitest';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { createDiagramSession } from './session';
import { createDiagramStore } from './store';
import { DiagramSequenceEditor } from './sequence-editor';
import { captureDiagramSequenceFragment, createDiagramSequenceModule } from './sequence-module';
import { createDiagramSequencePage, readDiagramSequence, sequenceMessageText } from './sequence-model';
import { createDiagramSequenceSymbols } from './sequence-symbols';
import { sequenceScopeAncestors } from './sequence-structure';
import { diagramSequenceWarnings, validateDiagramSequence } from './sequence-validate';

const own = { interactionId: 'interaction', scopeId: 'interaction' };
const end = (lifelineId: string, position: number) => ({ lifelineId, position });

function setup(height = 650) {
    const initial: DiagramModel = { schemaVersion: 1, id: 'doc', pages: [createDiagramSequencePage('p', 'Page')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const made = createDiagramStore(initial, { notationModules: [createDiagramSequenceModule()] });

    if (!made.ok) throw Error(JSON.stringify(made.diagnostics));

    const store = made.value;
    const session = createDiagramSession(store, 'p');
    const editor = new DiagramSequenceEditor(store, session);
    const ok = (r: { status: string; diagnostics: readonly unknown[] }) => {
        if (r.status !== 'committed') throw Error(JSON.stringify(r));
    };

    ok(editor.createInteraction('interaction', 'Test', { pageId: 'p', layerId: 'l', bounds: { x: 20, y: 20, width: 720, height } }));
    ok(editor.createParticipant('customer', 'interaction', 'Customer', 'User', 'actor', 95));
    ok(editor.createParticipant('orders', 'interaction', 'Orders', 'Service', 'object', 435));

    return { store, session, editor, ok };
}

describe('sequence profile', () => {
    it('builds a call with its reply and an activation, with no errors or warnings', () => {
        const { store, editor, ok } = setup();

        ok(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: 'order' }, end('customer:lifeline', 155), end('orders:lifeline', 165)));
        ok(editor.createMessage('reply', { ...own, sort: 'reply', name: 'accepted', arguments: 'receipt', replyTo: 'call' }, end('orders:lifeline', 275), end('customer:lifeline', 285)));
        ok(editor.createExecution('activation', 'orders:lifeline', 'call:receive', 'reply:send', 'Process', 0));

        const doc = store.getSnapshot();

        expect(validateDiagramSequence(doc)).toEqual([]);
        expect(diagramSequenceWarnings(doc)).toEqual([]);
        expect(sequenceMessageText(readDiagramSequence(store.getRecord('connectors', 'call')) as never)).toBe('submit(order)');
        expect(store.getRecord('nodes', 'customer:lifeline')).toBeDefined();
        expect(readDiagramSequence(store.getRecord('nodes', 'orders:lifeline'))).toMatchObject({ kind: 'lifeline', occurrences: ['call:receive', 'reply:send'] });
        expect(createDiagramSequenceSymbols()).toHaveLength(10);
    });

    it('rejects a reply that comes before its call and an ordinary rotation, and keeps the model', () => {
        const { store, editor, ok } = setup();

        ok(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: '' }, end('customer:lifeline', 155), end('orders:lifeline', 165)));

        const revision = store.revision;
        const early = editor.createMessage('early', { ...own, sort: 'reply', name: 'x', arguments: '', replyTo: 'call' }, end('orders:lifeline', 145), end('customer:lifeline', 150));

        expect(early.status).toBe('rejected');
        expect(early.diagnostics.length).toBeGreaterThan(0);
        expect(store.revision).toBe(revision);

        const rotated = store.transact({ id: 'rot', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'orders', changes: { rotation: 15 } }] });

        expect(rotated.status).toBe('rejected');
    });

    it('creates and destroys a lifeline and rejects a message after the destruction', () => {
        const { store, editor, ok } = setup();

        ok(editor.createMessage('create', { ...own, sort: 'create', name: 'open', arguments: '' }, end('customer:lifeline', 150), end('orders:lifeline', 180)));
        ok(editor.createMessage('work', { ...own, sort: 'asynchCall', name: 'process', arguments: '' }, end('customer:lifeline', 275), end('orders:lifeline', 285)));
        ok(editor.createMessage('delete', { ...own, sort: 'delete', name: 'close', arguments: '' }, end('customer:lifeline', 410), end('orders:lifeline', 420)));
        ok(editor.updateMessage('work', { sort: 'asynchCall', name: 'process', arguments: 'order' }, { send: end('customer:lifeline', 315), receive: end('orders:lifeline', 325) }));

        expect(readDiagramSequence(store.getRecord('nodes', 'work:send'))).toMatchObject({ position: 315 });
        expect(editor.createMessage('late', { ...own, sort: 'asynchSignal', name: 'late', arguments: '' }, end('customer:lifeline', 450), end('orders:lifeline', 460)).status).toBe('rejected');
        expect(validateDiagramSequence(store.getSnapshot())).toEqual([]);
    });

    it('edits operands: reverse, add, and reject a second else', () => {
        const { store, editor, ok } = setup(780);

        ok(
            editor.createFragment(
                'choice',
                'interaction',
                'alt',
                ['customer:lifeline', 'orders:lifeline'],
                160,
                [
                    { id: 'accepted', guard: 'approved', height: 180 },
                    { id: 'declined', guard: 'else', height: 180 }
                ],
                'Outcome'
            )
        );
        ok(editor.createMessage('success', { ...own, scopeId: 'accepted', sort: 'asynchSignal', name: 'accepted', arguments: '' }, end('orders:lifeline', 265), end('customer:lifeline', 275)));
        ok(editor.createMessage('failure', { ...own, scopeId: 'declined', sort: 'asynchSignal', name: 'declined', arguments: '' }, end('orders:lifeline', 445), end('customer:lifeline', 455)));
        ok(editor.reorderOperands('choice', ['declined', 'accepted']));

        expect(readDiagramSequence(store.getRecord('nodes', 'failure:send'))).toMatchObject({ position: 265 });
        expect(readDiagramSequence(store.getRecord('nodes', 'success:send'))).toMatchObject({ position: 445 });

        expect(editor.updateOperand('accepted', 'else').status).toBe('rejected');
        ok(editor.addOperand('choice', 'review', 'manual review', 120));
        expect(diagramSequenceWarnings(store.getSnapshot()).map((w) => w.id)).toEqual(['review']);
        expect(sequenceScopeAncestors(store.getSnapshot(), 'accepted')).toEqual(['accepted', 'interaction']);
    });

    it('applies loop operators and rejects invalid bounds', () => {
        const { store, editor, ok } = setup();
        const values = { operator: 'loop' as const, name: 'Retry', covered: ['customer:lifeline', 'orders:lifeline'], position: 160, loop: { min: 0, max: 3 } };

        ok(editor.createFragment('retry', 'interaction', 'loop', values.covered, 160, [{ id: 'body', guard: 'retry requested', height: 230 }], 'Retry', { min: 0, max: 3 }));
        ok(editor.createMessage('probe', { ...own, scopeId: 'body', sort: 'asynchCall', name: 'check', arguments: '' }, end('customer:lifeline', 270), end('orders:lifeline', 280)));

        expect(editor.updateFragment('retry', values).status).toBe('noop');
        expect(editor.updateFragment('retry', { ...values, loop: { min: 3, max: 1 } }).status).toBe('rejected');
        ok(editor.updateFragment('retry', { ...values, operator: 'opt' }));
        expect(readDiagramSequence(store.getRecord('nodes', 'retry'))).not.toHaveProperty('loop');
    });

    it('transfers a complete message into an operand and rejects visual-only membership', () => {
        const { store, editor, ok } = setup(980);

        ok(
            editor.createFragment(
                'choice',
                'interaction',
                'alt',
                ['customer:lifeline', 'orders:lifeline'],
                160,
                [
                    { id: 'accepted', guard: 'approved', height: 390 },
                    { id: 'declined', guard: 'else', height: 170 }
                ],
                'Outcome'
            )
        );
        ok(editor.createMessage('later', { ...own, sort: 'asynchSignal', name: 'audit', arguments: '' }, end('customer:lifeline', 835), end('orders:lifeline', 845)));

        expect(editor.updateOccurrence('later:send', 335).status).toBe('rejected');
        ok(editor.transfer(['later'], 'accepted', -315));
        expect(readDiagramSequence(store.getRecord('nodes', 'later:send'))).toMatchObject({ position: 520, scopeId: 'accepted' });
        expect(readDiagramSequence(store.getRecord('connectors', 'later'))).toMatchObject({ scopeId: 'accepted' });
        expect(store.canUndo).toBe(true);
    });

    it('captures a self-contained fragment, pastes it with fresh identities, and refuses a dependent one', () => {
        const { store, session, editor, ok } = setup(850);

        ok(editor.createMessage('call', { ...own, sort: 'synchCall', name: 'submit', arguments: '' }, end('customer:lifeline', 140), end('orders:lifeline', 150)));
        ok(editor.createFragment('retry', 'interaction', 'loop', ['customer:lifeline', 'orders:lifeline'], 190, [{ id: 'body', guard: 'retry', height: 190 }], 'Retry', { min: 0, max: 3 }));
        ok(editor.createMessage('probe', { ...own, scopeId: 'body', sort: 'asynchCall', name: 'check', arguments: '' }, end('customer:lifeline', 290), end('orders:lifeline', 300)));
        ok(editor.createFragment('outcome', 'interaction', 'opt', ['customer:lifeline', 'orders:lifeline'], 495, [{ id: 'outcome-body', guard: 'approved', height: 180 }], 'Outcome'));
        ok(editor.createMessage('dependent-reply', { ...own, scopeId: 'outcome-body', sort: 'reply', name: 'accepted', arguments: '', replyTo: 'call' }, end('orders:lifeline', 610), end('customer:lifeline', 620)));

        expect(() => captureDiagramSequenceFragment(store.getSnapshot(), 'outcome')).toThrow(/outside/);

        const fragment = captureDiagramSequenceFragment(store.getSnapshot(), 'retry');
        const before = store.getSnapshot().nodes.length;
        const result = session.clipboard.pasteText(JSON.stringify(fragment), { pageId: 'p', layerId: 'l' });

        expect(result.status).toBe('committed');
        expect(store.getSnapshot().nodes.length).toBeGreaterThan(before);
        expect(validateDiagramSequence(store.getSnapshot())).toEqual([]);
        expect(session.undo().status).toBe('committed');
        expect(store.getSnapshot().nodes.length).toBe(before);
    });
});
