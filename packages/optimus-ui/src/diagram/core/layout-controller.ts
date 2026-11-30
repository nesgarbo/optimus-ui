/**
 * The layout controller: owns one job at a time (input capture, execution, stale-result rejection, result validation and the single
 * transaction that applies the positions). Job ownership is independent from host-owned proposals: cancelling never cancels a proposal.
 */
import type {
    DiagramBounds,
    DiagramCommand,
    DiagramLayoutDiagnostic,
    DiagramLayoutExecutor,
    DiagramLayoutInput,
    DiagramLayoutOptions,
    DiagramLayoutProgress,
    DiagramLayoutProvider,
    DiagramLayoutResult,
    DiagramLayoutState,
    DiagramSession,
    DiagramStore
} from '@openng/optimus-ui/types/diagram';
import { findOverlap, LAYOUT_LIMITS, LayoutFailure } from './layout-common';
import { isLayoutCancellation } from './layout-execute';
import { layeredDiagramLayout } from './layout-layered';
import { prepareDiagramLayout } from './layout-prepare';
import { vennDiagramLayout, vennViolation } from './layout-venn';

const POSITION_TOLERANCE = 0.01;

interface Job {
    requestId: string;
    active: boolean;
    cancel: () => void;
    settle: (state: DiagramLayoutState) => void;
    release: () => void;
}

const failed = (diagnostics: readonly DiagramLayoutDiagnostic[], requestId?: string): DiagramLayoutState => ({ status: 'failed', ...(requestId ? { requestId } : {}), diagnostics });

/** The diagnostics that make a result unacceptable, or `undefined` when it can be applied. */
function validateResult(input: DiagramLayoutInput, result: DiagramLayoutResult, provider: DiagramLayoutProvider): DiagramLayoutDiagnostic[] | undefined {
    if (!result || typeof result !== 'object' || result.version !== 1 || result.requestId !== input.requestId || !Array.isArray(result.positions) || !Array.isArray(result.diagnostics) || !Array.isArray(result.reversedEdges))
        return [{ code: 'execution', message: 'The layout provider returned a malformed result.' }];

    if (result.diagnostics.length) return result.diagnostics.map((d) => ({ ...d }));

    const units = new Map(input.nodes.map((n) => [n.id, n]));
    const seen = new Map<string, { x: number; y: number }>();

    for (const p of result.positions) {
        if (!p || typeof p.id !== 'string' || !units.has(p.id)) return [{ code: 'invalid-input', message: 'The result positions a unit that is not part of the layout scope.', ids: [String(p?.id)] }];

        if (seen.has(p.id)) return [{ code: 'invalid-input', message: 'The result positions a unit twice.', ids: [p.id] }];

        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > LAYOUT_LIMITS.coordinate || Math.abs(p.y) > LAYOUT_LIMITS.coordinate)
            return [{ code: 'invalid-input', message: 'A result position is not finite or exceeds the coordinate bound.', ids: [p.id] }];

        seen.set(p.id, { x: p.x, y: p.y });
    }

    if (seen.size !== units.size) return [{ code: 'invalid-input', message: 'The result does not position every unit of the layout scope.' }];

    const edges = new Set(input.edges.map((e) => e.id));
    const reversed = new Set<string>();

    for (const id of result.reversedEdges) {
        if (!edges.has(id) || reversed.has(id)) return [{ code: 'invalid-input', message: 'reversedEdges lists an unknown or repeated edge.', ids: [String(id)] }];

        reversed.add(id);
    }

    const moved = input.nodes.filter((n) => n.fixed && (Math.abs(seen.get(n.id)!.x - n.position.x) > POSITION_TOLERANCE || Math.abs(seen.get(n.id)!.y - n.position.y) > POSITION_TOLERANCE));

    if (moved.length) return [{ code: 'constraint', message: 'The result moves a fixed unit.', ids: moved.map((n) => n.id) }];

    const rects = input.nodes.map((n) => {
        const p = seen.get(n.id)!;

        return { id: n.id, rect: { x: n.footprint.x + p.x - n.position.x, y: n.footprint.y + p.y - n.position.y, width: n.footprint.width, height: n.footprint.height } as DiagramBounds };
    });

    if (provider === vennDiagramLayout) {
        const reason = vennViolation(input, seen);

        if (reason) return [{ code: 'constraint', message: reason }];
    } else {
        const clash = findOverlap(rects);

        if (clash) return [{ code: 'constraint', message: 'The result leaves two unit footprints overlapping.', ids: clash }];
    }

    const box = input.containment;

    if (box) {
        const out = rects.filter(
            ({ rect }) => rect.x < box.x - POSITION_TOLERANCE || rect.y < box.y - POSITION_TOLERANCE || rect.x + rect.width > box.x + box.width + POSITION_TOLERANCE || rect.y + rect.height > box.y + box.height + POSITION_TOLERANCE
        );

        if (out.length) return [{ code: 'constraint', message: 'The result places a unit outside the container.', ids: out.map((r) => r.id) }];
    }

    return undefined;
}

export class DiagramLayoutController {
    private state: DiagramLayoutState = { status: 'idle', diagnostics: [] };
    private readonly listeners = new Set<() => void>();
    private job: Job | undefined;
    private counter = 0;
    private disposed = false;

    constructor(
        private readonly store: DiagramStore,
        private readonly session: DiagramSession,
        private readonly executor: DiagramLayoutExecutor
    ) {}

    getSnapshot(): DiagramLayoutState {
        return this.state;
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    cancel(message = 'Layout cancelled.', code: 'cancelled' | 'stale' = 'cancelled'): void {
        const job = this.job;

        if (!job?.active) return;

        job.active = false;
        job.cancel();
        job.release();
        this.job = undefined;

        const next: DiagramLayoutState = { status: 'cancelled', requestId: job.requestId, diagnostics: [{ code, message }] };

        this.set(next);
        job.settle(next);
    }

    dispose(): void {
        if (this.disposed) return;

        const job = this.job;

        this.disposed = true;

        if (job?.active) {
            job.active = false;
            job.cancel();
            job.release();
            job.settle({ status: 'cancelled', requestId: job.requestId, diagnostics: [{ code: 'cancelled', message: 'The layout controller was disposed.' }] });
        }

        this.job = undefined;
        this.listeners.clear();
    }

    start(options: DiagramLayoutOptions = {}, provider: DiagramLayoutProvider = layeredDiagramLayout): Promise<DiagramLayoutState> {
        if (this.disposed) return Promise.resolve(failed([{ code: 'execution', message: 'The layout controller was disposed.' }]));

        this.cancel('A newer layout job replaced this one.', 'stale');

        const requestId = `layout-${++this.counter}`;

        this.set({ status: 'running', requestId, diagnostics: [] });

        let input: DiagramLayoutInput;

        try {
            input = prepareDiagramLayout(this.store, this.session, options, requestId);
        } catch (error) {
            return Promise.resolve(this.fail(error, requestId));
        }

        return new Promise<DiagramLayoutState>((resolve) => {
            const unsubscribers: (() => void)[] = [];
            const job: Job = {
                requestId,
                active: true,
                cancel: () => execution.cancel(),
                settle: resolve,
                release: () => {
                    for (const off of unsubscribers.splice(0)) off();
                }
            };

            this.job = job;

            const invalidate = (): void => this.cancel('The model, geometry or edit policy changed while the layout was running; the obsolete result was discarded.', 'stale');

            unsubscribers.push(this.store.subscribeCommits(invalidate), this.store.subscribePreviews(invalidate), this.session.geometry.subscribe(invalidate), this.session.editor.subscribePolicyChanges(invalidate));

            let execution: ReturnType<DiagramLayoutExecutor>;

            try {
                execution = this.executor(provider, input, (progress: DiagramLayoutProgress) => {
                    if (job.active) this.set({ status: 'running', requestId, progress, diagnostics: [] });
                });
            } catch (error) {
                job.active = false;
                job.release();
                this.job = undefined;

                const next = this.fail(error, requestId);

                resolve(next);

                return;
            }

            execution.result.then(
                (result) => {
                    if (!job.active) return;

                    job.active = false;
                    job.release();
                    this.job = undefined;

                    const next = this.apply(input, result, provider);

                    this.set(next);
                    resolve(next);
                },
                (error: unknown) => {
                    if (!job.active) return;

                    job.active = false;
                    job.release();
                    this.job = undefined;

                    const next = isLayoutCancellation(error) ? ({ status: 'cancelled', requestId, diagnostics: [{ code: 'cancelled', message: 'Layout cancelled.' }] } as DiagramLayoutState) : this.fail(error, requestId);

                    this.set(next);
                    resolve(next);
                }
            );
        });
    }

    private fail(error: unknown, requestId: string): DiagramLayoutState {
        const next = error instanceof LayoutFailure ? failed([error.diagnostic], requestId) : failed([{ code: 'execution', message: error instanceof Error ? error.message : 'The layout failed.' }], requestId);

        this.set(next);

        return next;
    }

    private apply(input: DiagramLayoutInput, result: DiagramLayoutResult, provider: DiagramLayoutProvider): DiagramLayoutState {
        const requestId = input.requestId;

        if (this.store.revision !== input.modelRevision || this.session.geometry.revision !== input.geometryRevision || this.store.activePreviewId !== undefined)
            return { status: 'cancelled', requestId, diagnostics: [{ code: 'stale', message: 'The model or geometry changed while the layout was running; the obsolete result was discarded.' }] };

        const problems = validateResult(input, result, provider);

        if (problems) return failed(problems, requestId);

        const units = new Map(input.nodes.map((n) => [n.id, n]));
        const changed = result.positions.filter((p) => Math.abs(p.x - units.get(p.id)!.position.x) > 1e-6 || Math.abs(p.y - units.get(p.id)!.position.y) > 1e-6);

        if (!changed.length) return { status: 'noop', requestId, diagnostics: [] };

        if (this.session.editor.readOnly) return failed([{ code: 'constraint', message: 'The editor is read-only, so the layout cannot move units.' }], requestId);

        const denied = changed.filter((p) => !this.session.editor.permission([p.id], 'move').available);

        if (denied.length) return failed([{ code: 'constraint', message: 'The edit policy does not allow moving some units.', ids: denied.map((p) => p.id) }], requestId);

        const commands: DiagramCommand[] = changed.map((p) => {
            const record = this.store.getRecord('nodes', p.id)!;

            return { kind: 'update', collection: 'nodes', id: p.id, changes: { bounds: { ...record.bounds, x: p.x, y: p.y } } };
        });
        const rejected = this.store.validateCommands(commands);

        if (rejected.length)
            return failed(
                rejected.slice(0, 3).map((d) => ({ code: 'constraint' as const, message: d.message })),
                requestId
            );

        const transaction = this.store.transact({ id: `${requestId}-${this.store.revision}`, origin: { kind: 'api' }, baseRevision: input.modelRevision, commands });

        if (transaction.status === 'committed') return { status: 'committed', requestId, diagnostics: [], transaction };

        if (transaction.status === 'pending') return { status: 'pending', requestId, diagnostics: [], transaction };

        if (transaction.status === 'noop') return { status: 'noop', requestId, diagnostics: [], transaction };

        if (transaction.status === 'stale') return { status: 'cancelled', requestId, diagnostics: [{ code: 'stale', message: 'The model changed before the layout could be committed.' }], transaction };

        return {
            status: 'failed',
            requestId,
            diagnostics: transaction.diagnostics.length
                ? transaction.diagnostics.slice(0, 3).map((d) => ({ code: 'constraint' as const, message: d.message }))
                : [{ code: 'constraint', message: `The store ${transaction.status} the layout transaction.` }],
            transaction
        };
    }

    private set(next: DiagramLayoutState): void {
        this.state = next;

        for (const listener of [...this.listeners]) listener();
    }
}
