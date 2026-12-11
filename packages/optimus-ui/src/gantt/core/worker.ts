/**
 * The calculation Worker protocol: an executor that adapts an application-owned Worker, and the runtime that answers it inside the Worker.
 *
 * Messages are plain structured-cloneable objects tagged with a protocol version. The executor never terminates the Worker; the runtime runs
 * each request to completion and discards the result of a request that was cancelled meanwhile.
 */
import type { GanttCalculationRequest, GanttExecutor, GanttResult, GanttSchedule } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './diagnostics';
import { calculateSchedule } from './scheduler';

export const GANTT_WORKER_PROTOCOL = 'primeui-gantt-calculation/1';

export type GanttWorkerRequestMessage = { id: number; kind: 'calculate'; protocol: typeof GANTT_WORKER_PROTOCOL; request: GanttCalculationRequest } | { id: number; kind: 'cancel'; protocol: typeof GANTT_WORKER_PROTOCOL };
export type GanttWorkerResponseMessage = { id: number; kind: 'result'; protocol: typeof GANTT_WORKER_PROTOCOL; result: GanttResult<GanttSchedule> };

const isResponse = (value: unknown): value is GanttWorkerResponseMessage => {
    const item = value as Partial<GanttWorkerResponseMessage> | null;
    return typeof item === 'object' && item !== null && item.protocol === GANTT_WORKER_PROTOCOL && item.kind === 'result' && typeof item.id === 'number' && typeof item.result === 'object' && item.result !== null;
};

const cancelled = (): GanttResult<GanttSchedule> => fail('cancelled', [diagnostic('calculation-cancelled', 'The calculation was cancelled.', { category: 'conflict', severity: 'info' })]);
const disposed = (): GanttResult<GanttSchedule> => fail('disposed', [diagnostic('executor-disposed', 'The calculation executor is disposed.', { category: 'capability', severity: 'info' })]);
const workerFailure = (message: string): GanttResult<GanttSchedule> =>
    fail('failed', [diagnostic('worker-failed', message, { category: 'capability', recoveries: [{ action: 'retry', id: 'retry-in-process', label: 'Calculate in process instead.' }] })]);

/** Adapts an application-owned Worker to the versioned calculation protocol. Disposing detaches listeners and never terminates the Worker. */
export function createGanttWorkerExecutor(options: { worker: Worker }): GanttExecutor {
    const { worker } = options;
    const pending = new Map<number, (result: GanttResult<GanttSchedule>) => void>();
    let next = 0;
    let closed = false;
    const settleAll = (result: () => GanttResult<GanttSchedule>): void => {
        for (const [id, settle] of [...pending]) {
            pending.delete(id);
            settle(result());
        }
    };
    const onMessage = (event: MessageEvent): void => {
        if (!isResponse(event.data)) return;
        const settle = pending.get(event.data.id);
        if (!settle) return;
        pending.delete(event.data.id);
        settle(event.data.result);
    };
    const onError = (event: Event): void => {
        const message = (event as ErrorEvent).message;
        settleAll(() => workerFailure(message ? `The calculation Worker failed: ${message}` : 'The calculation Worker failed to load or crashed.'));
    };
    const onMessageError = (): void => settleAll(() => workerFailure('The calculation Worker sent a message that could not be read.'));
    worker.addEventListener('message', onMessage as EventListener);
    worker.addEventListener('error', onError);
    worker.addEventListener('messageerror', onMessageError);
    return {
        dispose: () => {
            if (closed) return;
            closed = true;
            worker.removeEventListener('message', onMessage as EventListener);
            worker.removeEventListener('error', onError);
            worker.removeEventListener('messageerror', onMessageError);
            settleAll(disposed);
        },
        run: (request, signal) => {
            if (closed) return Promise.resolve(disposed());
            if (signal.aborted) return Promise.resolve(cancelled());
            const id = ++next;
            return new Promise<GanttResult<GanttSchedule>>((resolve) => {
                const onAbort = (): void => {
                    if (!pending.delete(id)) return;
                    try {
                        worker.postMessage({ id, kind: 'cancel', protocol: GANTT_WORKER_PROTOCOL } satisfies GanttWorkerRequestMessage);
                    } catch {
                        // The Worker is gone; the request is already settled.
                    }
                    resolve(cancelled());
                };
                pending.set(id, (result) => {
                    signal.removeEventListener('abort', onAbort);
                    resolve(result);
                });
                signal.addEventListener('abort', onAbort, { once: true });
                try {
                    worker.postMessage({ id, kind: 'calculate', protocol: GANTT_WORKER_PROTOCOL, request } satisfies GanttWorkerRequestMessage);
                } catch (error) {
                    pending.delete(id);
                    signal.removeEventListener('abort', onAbort);
                    resolve(workerFailure(error instanceof Error ? `The request could not be sent to the Worker: ${error.message}` : 'The request could not be sent to the Worker.'));
                }
            });
        }
    };
}

interface RuntimeScope {
    addEventListener: (type: 'message', listener: (event: MessageEvent) => void) => void;
    postMessage: (message: unknown) => void;
}

/** Registers the calculation runtime in a module Worker. Call once during Worker startup. */
export function installGanttWorkerRuntime(scope: RuntimeScope = globalThis as unknown as RuntimeScope): void {
    const cancelledIds = new Set<number>();
    scope.addEventListener('message', (event) => {
        const message = event.data as GanttWorkerRequestMessage | null;
        if (typeof message !== 'object' || message === null || message.protocol !== GANTT_WORKER_PROTOCOL || typeof message.id !== 'number') return;
        if (message.kind === 'cancel') {
            cancelledIds.add(message.id);
            return;
        }
        if (message.kind !== 'calculate') return;
        const { id, request } = message;
        let result: GanttResult<GanttSchedule>;
        try {
            result = cancelledIds.has(id) ? cancelled() : ok(calculateSchedule(request.model, request.context));
        } catch (error) {
            result = fail('failed', [diagnostic('calculation-failed', error instanceof Error ? error.message : 'The calculation failed.', { category: 'schedule' })]);
        }
        cancelledIds.delete(id);
        scope.postMessage({ id, kind: 'result', protocol: GANTT_WORKER_PROTOCOL, result } satisfies GanttWorkerResponseMessage);
    });
}
