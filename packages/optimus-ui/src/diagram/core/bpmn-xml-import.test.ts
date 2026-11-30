import { describe, expect, it } from 'vitest';
import type { DiagramBpmnXmlImportState, DiagramConnectionRequest, DiagramDataAbortSignal } from '@openng/optimus-ui/types/diagram';
import { createDiagramBpmnModule } from './bpmn-module';
import { createFullBpmnModel } from './bpmn-xml-fixtures';
import { DiagramBpmnXmlImportController } from './bpmn-xml-import';
import { writeDiagramBpmnXml } from './bpmn-xml-write';
import { makeSession, model, node } from './session-testing';

const text = (() => {
    const w = writeDiagramBpmnXml(createFullBpmnModel());

    if (!w.ok) throw new Error('fixture failed');

    return w.xml;
})();

function fixture(sessionOptions: Parameters<typeof makeSession>[1] = {}) {
    const f = makeSession(model([node('plain')]), sessionOptions, { notationModules: [createDiagramBpmnModule()] });
    const controller = new DiagramBpmnXmlImportController(f.store, f.session);
    const states: DiagramBpmnXmlImportState['status'][] = [];

    controller.subscribe((s) => states.push(s.status));

    return { ...f, controller, states };
}

const touch = (store: ReturnType<typeof fixture>['store']) => store.transact({ id: 'touch', origin: { kind: 'api' }, commands: [{ kind: 'add', collection: 'nodes', record: node('other', 300) }] });

describe('DiagramBpmnXmlImportController', () => {
    it('previews a detached candidate without touching the store', () => {
        const { controller, store, states } = fixture();
        const before = store.revision;
        const state = controller.preview(text);

        expect(state.status).toBe('preview');
        expect(state.candidate?.model.pages.map((p) => p.id)).toEqual(['callee', 'main']);
        expect(state.revision).toBe(before);
        expect(store.revision).toBe(before);
        expect(controller.state).toBe(state);
        expect(states).toEqual(['preview']);
        expect(controller.preview('<oops').status).toBe('error');
        expect(controller.state.diagnostics.length).toBeGreaterThan(0);
        expect(controller.state.candidate).toBeUndefined();
    });

    it('accepts the candidate as one undoable replacement', () => {
        const { controller, store, session } = fixture();

        controller.preview(text);

        const done = controller.accept();

        expect(done.status).toBe('committed');
        expect(done.transaction?.status).toBe('committed');
        expect(store.getSnapshot().pages.map((p) => p.id)).toEqual(['callee', 'main']);
        expect(store.getSnapshot().nodes.some((n) => n.id === 'plain')).toBe(false);
        expect(store.canUndo).toBe(true);
        expect(session.connections.getSnapshot().status).toBe('committed');
        expect(controller.accept().status).toBe('committed');
    });

    it('does not accept in a read-only session or without a candidate', () => {
        const { controller, store, session } = fixture();
        const before = store.revision;

        expect(controller.accept().status).toBe('idle');
        controller.preview(text);
        session.configureEditing({ readOnly: true });
        expect(session.connections.availability({ kind: 'notation', moduleId: 'bpmn', commands: [] }).available).toBe(false);

        const denied = controller.accept();

        expect(denied.status).toBe('error');
        expect(denied.diagnostics.some((d) => d.severity === 'error')).toBe(true);
        expect(store.revision).toBe(before);
    });

    it('waits for host approval and settles by request ID', () => {
        const requests: DiagramConnectionRequest[] = [];
        const { controller, store } = fixture({ connectionOptions: { requireApproval: true, onApprovalRequest: (r) => requests.push(r as DiagramConnectionRequest) } });

        controller.preview(text);

        const pending = controller.accept();

        expect(pending.status).toBe('pending-approval');
        expect(pending.requestId).toBe(requests[0].id);
        expect(pending.candidate).toBeDefined();
        expect(store.getSnapshot().pages.map((p) => p.id)).toEqual(['page']);
        expect(controller.resolve('wrong', true).status).toBe('pending-approval');
        expect(controller.resolve(pending.requestId!, true).status).toBe('committed');
        expect(store.getSnapshot().pages.map((p) => p.id)).toEqual(['callee', 'main']);

        controller.preview(text);
        controller.accept();

        expect(controller.resolve(controller.state.requestId!, false).status).toBe('cancelled');
        expect(store.getSnapshot().pages.map((p) => p.id)).toEqual(['callee', 'main']);
    });

    it('goes stale when the model moves under a candidate or a pending approval', () => {
        const a = fixture();

        a.controller.preview(text);
        touch(a.store);
        expect(a.controller.state.status).toBe('stale');
        expect(a.controller.accept().status).toBe('stale');

        const b = fixture({ connectionOptions: { requireApproval: true } });

        b.controller.preview(text);
        b.controller.accept();
        expect(b.controller.state.status).toBe('pending-approval');
        touch(b.store);
        expect(b.controller.state.status).toBe('stale');
        expect(b.controller.resolve('x', true).status).toBe('stale');
    });

    it('cancels a candidate and a pending approval without committing', () => {
        const { controller, store, session } = fixture({ connectionOptions: { requireApproval: true } });

        controller.preview(text);
        controller.cancel();
        expect(controller.state.status).toBe('cancelled');
        controller.preview(text);
        controller.accept();
        controller.cancel();
        expect(controller.state.status).toBe('cancelled');
        expect(session.connections.getSnapshot().status).toBe('cancelled');
        expect(store.getSnapshot().pages.map((p) => p.id)).toEqual(['page']);
        controller.cancel();
        expect(controller.state.status).toBe('cancelled');
    });

    it('loads through a transport, latest call wins, and cancellation settles at once', async () => {
        const { controller } = fixture();
        let aborted1 = false;
        const first = controller.load(
            (signal: DiagramDataAbortSignal) =>
                new Promise<string>((_resolve, reject) => {
                    signal.addEventListener('abort', () => {
                        aborted1 = true;
                        reject(new Error('aborted'));
                    });
                })
        );

        expect(controller.state.status).toBe('loading');

        const second = controller.load(async () => text);

        expect((await first).status).toBe('cancelled');
        expect(aborted1).toBe(true);
        expect((await second).status).toBe('preview');
        expect(controller.state.candidate?.model.pages).toHaveLength(2);

        let signal: DiagramDataAbortSignal | undefined;
        const hanging = controller.load((s) => {
            signal = s;

            return new Promise<string>(() => undefined);
        });

        controller.cancel();
        expect((await hanging).status).toBe('cancelled');
        expect(signal?.aborted).toBe(true);
        expect(controller.state.status).toBe('cancelled');
    });

    it('reports a failing transport and ignores a late result of an old load', async () => {
        const { controller } = fixture();

        expect((await controller.load(() => Promise.reject(new Error('boom')))).status).toBe('error');
        expect(controller.state.diagnostics[0].code).toBe('load-failed');
        expect(controller.state.diagnostics[0].message).not.toContain('boom');

        let release!: (v: string) => void;
        const slow = controller.load(() => new Promise<string>((r) => (release = r)));
        const fast = controller.load(async () => text);

        await fast;
        release('<ignored/>');
        expect((await slow).status).toBe('cancelled');
        expect(controller.state.status).toBe('preview');
    });

    it('invalidates a load when the model changes', async () => {
        const { controller, store } = fixture();
        let release!: (v: string) => void;
        const pending = controller.load(() => new Promise<string>((r) => (release = r)));

        touch(store);
        release(text);
        expect((await pending).status).toBe('stale');
        expect(controller.state.status).toBe('stale');
    });

    it('disposes: settles loads, stops listening and ignores further calls', async () => {
        const { controller, store, states } = fixture();
        const pending = controller.load(() => new Promise<string>(() => undefined));

        controller.dispose();
        expect((await pending).status).toBe('disposed');
        expect(controller.state.status).toBe('disposed');

        const seen = states.length;

        touch(store);
        controller.preview(text);
        controller.accept();
        controller.dispose();
        expect(states.length).toBe(seen);
        expect(controller.state.status).toBe('disposed');
        expect((await controller.load(async () => text)).status).toBe('disposed');
    });

    it('unsubscribes listeners and survives a failing listener', () => {
        const { controller } = fixture();
        let calls = 0;
        const stop = controller.subscribe(() => calls++);

        controller.subscribe(() => {
            throw new Error('listener');
        });
        controller.preview(text);
        stop();
        controller.preview(text);
        expect(calls).toBe(1);
    });
});
