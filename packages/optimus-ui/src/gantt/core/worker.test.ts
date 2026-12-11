import { describe, expect, it } from 'vitest';
import type { GanttCalculationRequest, GanttModel } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';
import { calculationContext } from './scheduler';
import { createGanttStore } from './store';
import { GANTT_WORKER_PROTOCOL, createGanttWorkerExecutor, installGanttWorkerRuntime } from './worker';

type Listener = (event: unknown) => void;

/** A fake Worker pair: the page side and the Worker scope talk through message queues, like a real structured-clone channel. */
function channel() {
    const page: Record<string, Set<Listener>> = { error: new Set(), message: new Set(), messageerror: new Set() };
    const inside = new Set<Listener>();
    const posted: unknown[] = [];
    const worker = {
        addEventListener: (type: string, listener: Listener) => page[type].add(listener),
        postMessage: (message: unknown) => {
            posted.push(message);
            queueMicrotask(() => inside.forEach((listener) => listener({ data: structuredClone(message) })));
        },
        removeEventListener: (type: string, listener: Listener) => page[type].delete(listener),
        terminated: false,
        terminate() {
            this.terminated = true;
        }
    };
    const scope = {
        addEventListener: (_type: 'message', listener: Listener) => inside.add(listener),
        postMessage: (message: unknown) => queueMicrotask(() => page['message'].forEach((listener) => listener({ data: structuredClone(message) })))
    };
    return { emit: (type: string, event: unknown) => page[type].forEach((listener) => listener(event)), listeners: page, posted, scope, worker };
}

const model = (): GanttModel => {
    const created = createGanttModel({
        id: 'plan',
        projects: [{ id: 'p', name: 'P', zone: 'UTC', anchor: '2026-11-16T09:00:00Z' }],
        tasks: [{ id: 'a', name: 'A', duration: { value: 1, unit: 'day' } }]
    } as never);
    if (!created.ok) throw new Error('model');
    return created.value;
};
const requestOf = (value: GanttModel): GanttCalculationRequest => ({
    context: calculationContext(value, { kind: 'project', projectId: 'p' }, { documentId: value.id, editRevision: 0, editVersion: 1, settingsRevision: 0 }, { epoch: 0, instanceId: 'i', requestId: 'r' }),
    model: value
});

describe('worker executor and runtime', () => {
    it('round-trips a calculation through a structured-clone channel', async () => {
        const { scope, worker } = channel();
        installGanttWorkerRuntime(scope as never);
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const result = await executor.run(requestOf(model()), new AbortController().signal);
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.value.tasks[0].finish).toBe('2026-11-16T17:00:00Z');
    });
    it('a store calculates through the executor and leaves the Worker alive on dispose', async () => {
        const { scope, worker } = channel();
        installGanttWorkerRuntime(scope as never);
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const created = createGanttStore(model(), { calculation: { kind: 'project', projectId: 'p' }, executor });
        if (!created.ok) throw new Error('store');
        expect((await created.value.calculate({})).ok).toBe(true);
        expect(created.value.getSnapshot().status).toBe('ready');
        created.value.dispose();
        executor.dispose();
        expect(worker.terminated).toBe(false);
    });
    it('cancels on abort and posts a cancel message', async () => {
        const { posted, worker } = channel();
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const controller = new AbortController();
        const pending = executor.run(requestOf(model()), controller.signal);
        controller.abort();
        const result = await pending;
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.reason).toBe('cancelled');
        expect((posted.at(-1) as { kind: string }).kind).toBe('cancel');
        expect(((await executor.run(requestOf(model()), controller.signal)) as { reason: string }).reason).toBe('cancelled');
    });
    it('turns a Worker load failure into a failed result for every pending request', async () => {
        const { emit, worker } = channel();
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const a = executor.run(requestOf(model()), new AbortController().signal);
        const b = executor.run(requestOf(model()), new AbortController().signal);
        emit('error', { message: 'Failed to load' });
        for (const outcome of await Promise.all([a, b])) {
            expect(outcome.ok).toBe(false);
            if (!outcome.ok) expect(outcome.diagnostics[0].code).toBe('worker-failed');
        }
    });
    it('dispose detaches listeners, settles pending work and refuses new work', async () => {
        const { listeners, worker } = channel();
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const pending = executor.run(requestOf(model()), new AbortController().signal);
        executor.dispose();
        executor.dispose();
        expect(((await pending) as { reason: string }).reason).toBe('disposed');
        expect(listeners['message'].size + listeners['error'].size + listeners['messageerror'].size).toBe(0);
        expect(((await executor.run(requestOf(model()), new AbortController().signal)) as { reason: string }).reason).toBe('disposed');
        expect(worker.terminated).toBe(false);
    });
    it('ignores foreign and malformed messages', async () => {
        const { emit, scope, worker } = channel();
        installGanttWorkerRuntime(scope as never);
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const pending = executor.run(requestOf(model()), new AbortController().signal);
        emit('message', { data: { protocol: 'other', id: 1 } });
        emit('message', { data: null });
        expect((await pending).ok).toBe(true);
    });
    it('reports a calculation error from the runtime as a failed result', async () => {
        const { scope, worker } = channel();
        installGanttWorkerRuntime(scope as never);
        const executor = createGanttWorkerExecutor({ worker: worker as never });
        const broken = { ...requestOf(model()), model: null } as never;
        const result = await executor.run(broken, new AbortController().signal);
        expect(result.ok).toBe(false);
        expect(GANTT_WORKER_PROTOCOL).toContain('/1');
    });
});
