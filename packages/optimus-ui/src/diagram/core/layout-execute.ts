/**
 * Layout executors: the cooperative main-thread executor and the versioned dedicated-worker transport. Core stays free of worker and
 * browser globals; an application supplies the `Worker` through `createWorker`.
 */
import type {
    DiagramLayoutExecution,
    DiagramLayoutExecutor,
    DiagramLayoutInput,
    DiagramLayoutProgress,
    DiagramLayoutProvider,
    DiagramLayoutResult,
    DiagramLayoutWorkerOptions,
    DiagramLayoutWorkerRequest,
    DiagramLayoutWorkerResponse
} from '@openng/optimus-ui/types/diagram';
import { bracketDiagramLayout, familyDiagramLayout } from './layout-domain';
import { forceDiagramLayout } from './layout-force';
import { layeredDiagramLayout } from './layout-layered';
import { specializedDiagramLayout } from './layout-specialized';
import { structuredDiagramLayout } from './layout-structured';
import { mindMapDiagramLayout, radialDiagramLayout, treeDiagramLayout } from './layout-tree';
import { vennDiagramLayout } from './layout-venn';

const SLICE_MS = 8;
const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

class LayoutCancelled extends Error {
    constructor(message = 'Layout cancelled.') {
        super(message);
        this.name = 'AbortError';
    }
}

/** Whether an error reports a cancelled execution. */
export const isLayoutCancellation = (error: unknown): boolean => error instanceof Error && error.name === 'AbortError';

/** Cooperative main-thread execution; each provider yield is a cancellation boundary. This is not a worker. */
export const executeDiagramLayout: DiagramLayoutExecutor = (provider, input, progress) => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stop: (reason: Error) => void = () => {};
    let iterator: Generator<DiagramLayoutProgress, DiagramLayoutResult, void> | undefined;
    const result = new Promise<DiagramLayoutResult>((resolve, reject) => {
        stop = reject;

        const step = (): void => {
            if (cancelled) return;

            const started = now();

            try {
                iterator ??= provider.create(input);

                for (;;) {
                    const next = iterator.next();

                    if (next.done) {
                        resolve(next.value as DiagramLayoutResult);
                        return;
                    }

                    progress(next.value as DiagramLayoutProgress);

                    if (cancelled) return;

                    if (now() - started >= SLICE_MS) break;
                }
            } catch (error) {
                reject(error);
                return;
            }

            timer = setTimeout(step, 0);
        };

        timer = setTimeout(step, 0);
    });

    result.catch(() => undefined);

    return {
        result,
        cancel: () => {
            if (cancelled) return;

            cancelled = true;
            clearTimeout(timer);

            try {
                iterator?.return?.(undefined as never);
            } finally {
                stop(new LayoutCancelled());
            }
        }
    };
};

// ---- the worker side ------------------------------------------------------------------------------------------------------

const BUILTIN: ReadonlyMap<string, DiagramLayoutProvider> = new Map(
    [layeredDiagramLayout, treeDiagramLayout, mindMapDiagramLayout, radialDiagramLayout, forceDiagramLayout, bracketDiagramLayout, familyDiagramLayout, structuredDiagramLayout, specializedDiagramLayout, vennDiagramLayout].map((p) => [p.id, p])
);

/** The provider IDs the worker transport can run. */
export const DIAGRAM_BUILTIN_LAYOUTS: readonly DiagramLayoutProvider[] = [...BUILTIN.values()];

/** True only for the exact built-in provider instances, never for a custom object that reuses an ID. */
export const isBuiltinDiagramLayout = (provider: DiagramLayoutProvider): boolean => BUILTIN.get(provider.id) === provider;

/** Call from a consumer-owned module worker's message handler. Core remains free of worker/browser globals. */
export function runDiagramLayoutWorker(request: DiagramLayoutInput | DiagramLayoutWorkerRequest, send: (message: DiagramLayoutWorkerResponse) => void): void {
    const wrapped = (request as DiagramLayoutWorkerRequest).input ? (request as DiagramLayoutWorkerRequest) : undefined;
    const input = (wrapped ? wrapped.input : request) as DiagramLayoutInput;
    const requestId = typeof input?.requestId === 'string' ? input.requestId : '';
    const reply = (body: { kind: 'progress'; progress: DiagramLayoutProgress } | { kind: 'result'; result: DiagramLayoutResult; computeMs: number; maxStepMs: number } | { kind: 'error'; message: string }): void =>
        send({ version: 1, requestId, ...body } as DiagramLayoutWorkerResponse);

    try {
        if (!input || input.version !== 1 || (wrapped && wrapped.version !== 1)) throw new Error('Unsupported layout request version.');

        const provider = BUILTIN.get(wrapped ? wrapped.providerId : 'layered');

        if (!provider) throw new Error('Unknown layout provider.');

        const started = now();
        let last = started;
        let maxStep = 0;
        const iterator = provider.create(input);

        for (;;) {
            const next = iterator.next();
            const t = now();

            maxStep = Math.max(maxStep, t - last);
            last = t;

            if (next.done) {
                reply({ kind: 'result', result: next.value as DiagramLayoutResult, computeMs: t - started, maxStepMs: maxStep });
                return;
            }

            reply({ kind: 'progress', progress: next.value as DiagramLayoutProgress });
        }
    } catch (error) {
        reply({ kind: 'error', message: error instanceof Error ? error.message : 'The layout worker failed.' });
    }
}

// ---- the application side -------------------------------------------------------------------------------------------------

const DEFAULT_TIMEOUT = 30000;

/** Versioned dedicated-worker transport. Cancellation terminates computation and releases all listeners/timers. */
export function createDiagramLayoutWorkerExecutor(options: DiagramLayoutWorkerOptions): DiagramLayoutExecutor {
    return (provider, input, progress): DiagramLayoutExecution => {
        const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT;
        let worker: Worker | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let settled = false;
        let cancelled = false;
        let fallback: DiagramLayoutExecution | undefined;
        let finish: (result: DiagramLayoutResult) => void = () => {};
        let fail: (error: Error) => void = () => {};
        const started = now();

        const release = (): void => {
            clearTimeout(timer);

            if (worker) {
                worker.onmessage = null;
                worker.onerror = null;
                worker.onmessageerror = null;
                worker.terminate();
                worker = undefined;
            }
        };
        const runFallback = (reason: Error): void => {
            if (settled || cancelled) return;

            release();

            if (!options.fallback) {
                settled = true;
                fail(reason);
                return;
            }

            const mark = now();

            fallback = options.fallback(provider, input, progress);
            fallback.result.then(
                (value) => {
                    if (settled) return;

                    settled = true;
                    options.metrics?.({ computeMs: now() - mark, maxStepMs: 0, transportMs: mark - started, mode: 'fallback' });
                    finish(value);
                },
                (error: unknown) => {
                    if (settled) return;

                    settled = true;
                    fail(error instanceof Error ? error : new Error(String(error)));
                }
            );
        };
        const result = new Promise<DiagramLayoutResult>((resolve, reject) => {
            finish = resolve;
            fail = reject;

            if (!isBuiltinDiagramLayout(provider)) {
                runFallback(new Error('The worker transport runs only the built-in layout providers.'));
                return;
            }

            try {
                worker = options.createWorker();
            } catch (error) {
                runFallback(error instanceof Error ? error : new Error('The layout worker could not be created.'));
                return;
            }

            worker.onmessage = (event: MessageEvent<DiagramLayoutWorkerResponse>): void => {
                const message = event.data;

                if (settled || cancelled || !message || message.version !== 1 || message.requestId !== input.requestId) return;

                if (message.kind === 'progress') progress(message.progress);
                else if (message.kind === 'result') {
                    settled = true;
                    release();
                    options.metrics?.({ computeMs: message.computeMs, maxStepMs: message.maxStepMs, transportMs: Math.max(0, now() - started - message.computeMs), mode: 'worker' });
                    resolve(message.result);
                } else runFallback(new Error(message.message));
            };
            worker.onerror = (event: ErrorEvent): void => runFallback(new Error(event.message || 'The layout worker failed.'));
            worker.onmessageerror = (): void => runFallback(new Error('The layout worker message could not be read.'));
            timer = setTimeout(() => runFallback(new Error('The layout worker timed out.')), timeoutMs);

            try {
                const request: DiagramLayoutWorkerRequest = { version: 1, providerId: provider.id as DiagramLayoutWorkerRequest['providerId'], input };

                worker.postMessage(request);
            } catch (error) {
                runFallback(error instanceof Error ? error : new Error('The layout request could not be sent.'));
            }
        });

        result.catch(() => undefined);

        return {
            result,
            cancel: () => {
                if (settled || cancelled) return;

                cancelled = true;
                release();
                fallback?.cancel();
                fail(new LayoutCancelled());
            }
        };
    };
}
