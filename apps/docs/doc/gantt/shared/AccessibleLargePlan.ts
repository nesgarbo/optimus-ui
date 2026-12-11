import { DestroyRef, Directive, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import {
    GanttRoot,
    createGanttStore,
    createGanttWorkerExecutor,
    type GanttCommit,
    type GanttExecutor,
    type GanttModel,
    type GanttProjection,
    type GanttPublication,
    type GanttReadonly,
    type GanttStore,
    type GanttTaskRef
} from '@openng/optimus-ui/gantt';
import { buildLargePlan, largePlanProfiles } from '@/doc/gantt/shared/large-plan-model';

export type LargePlanCalculation = 'worker' | 'in-process' | 'supplied';
export type LargePlanSource = { kind: 'managed'; model: GanttReadonly<GanttModel>; useWorker: boolean } | { kind: 'supplied'; store: GanttStore };

/** The large delivery plan behind the performance and accessibility demos: a plan of up to tens of thousands of tasks opened by the root or through an application-owned Store with its own Worker. */
@Directive()
export class AccessibleLargePlan {
    readonly calculationModes: { value: LargePlanCalculation; label: string }[] = [
        { value: 'worker', label: 'Managed (default)' },
        { value: 'in-process', label: 'Managed (in-process)' },
        { value: 'supplied', label: 'Supplied Store' }
    ];
    readonly calculationMode = signal<LargePlanCalculation>('worker');
    readonly source = signal<LargePlanSource | null>(null);
    readonly profiles = [...largePlanProfiles];
    readonly size = signal(1000);
    readonly store = signal<GanttStore | null>(null);
    readonly root = viewChild('planRoot', { read: GanttRoot });
    readonly direction = signal<'ltr' | 'rtl'>('ltr');
    readonly reverse = signal(false);
    readonly workView = signal(false);
    readonly selection = signal<readonly GanttTaskRef[]>([{ projectId: 'delivery', taskId: 'task-0' }]);
    readonly search = signal('Delivery 00850');
    readonly expanded = signal<readonly GanttTaskRef[]>([]);
    readonly projection = signal<GanttProjection>({ sort: [], groupBy: [], columns: [], search: '' });
    readonly overscan = signal<{ columns?: number; rows?: number; timeCells?: number }>({});
    readonly baselines = ['approved', 'forecast', 'review'];
    readonly overscanOptions = [
        { label: 'Default', value: 'default' },
        { label: 'Zero', value: 'zero' }
    ];
    readonly showBaselines = signal(false);
    readonly calculationPending = signal(true);
    readonly calculationStatus = signal('Loading the complete 1,000-task plan.');
    readonly message = signal('');
    readonly columns = Array.from({ length: 60 }, (_, index) => ({
        id: index === 0 ? 'name' : index === 1 ? 'team' : `column-${index}`,
        header: index === 0 ? 'Task' : index === 1 ? 'Team' : `Field ${index + 1}`,
        width: index === 0 ? 320 : 108,
        locked: index === 0,
        value: index === 1 ? { kind: 'custom' as const, fieldId: 'team' } : { kind: 'builtin' as const, field: index === 0 ? ('name' as const) : (['duration', 'work', 'physicalCompletion', 'start', 'finish'] as const)[index % 5] }
    }));
    private executor: GanttExecutor | null = null;
    private worker: Worker | null = null;
    private unsubscribe: (() => void) | null = null;
    private counts = { tasks: 0, dependencies: 0, assignments: 0 };
    private failedCalculation: { publication: GanttReadonly<GanttPublication>; cancelled: boolean } | null = null;
    private readonly injector = inject(Injector);
    private generation = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.release(true));
        afterNextRender(() => this.load());
    }

    load(): void {
        this.release();
        this.calculationStatus.set(`Loading the complete ${this.size().toLocaleString()}-task plan.`);
        this.message.set('');

        const model = buildLargePlan(this.profiles.find(({ tasks }) => tasks === this.size())!);
        const generation = this.generation;
        const mode = this.calculationMode();

        this.counts = { tasks: model.tasks.length, dependencies: model.dependencies.length, assignments: model.assignments.length };
        this.expanded.set(model.tasks.filter(({ kind }) => kind === 'summary').map(({ projectId, id }) => ({ projectId, taskId: id })));
        this.projection.set({ sort: [], groupBy: [], columns: [], search: '' });

        if (mode !== 'supplied') {
            this.source.set({ kind: 'managed', model, useWorker: mode === 'worker' });
            afterNextRender(
                () => {
                    const root = this.root();

                    if (generation === this.generation && root) this.observe(root.getStore());
                },
                { injector: this.injector }
            );

            return;
        }

        try {
            this.worker = new Worker(new URL('./gantt.worker', import.meta.url), { type: 'module' });
        } catch (error) {
            this.calculationStatus.set('Unable to start the calculation worker.');
            this.message.set(error instanceof Error ? error.message : String(error));

            return;
        }

        this.executor = createGanttWorkerExecutor({ worker: this.worker });

        const created = createGanttStore(model, { calculation: { kind: 'project', projectId: 'delivery' }, executor: this.executor });

        if (!created.ok) {
            this.calculationStatus.set(`Unable to load the plan: ${created.diagnostics.map(({ message }) => message).join(' ')}`);
            this.release();

            return;
        }

        const store = created.value;
        const calculation = store.calculate({});

        this.source.set({ kind: 'supplied', store });
        this.observe(store);
        void calculation.then((result) => {
            if (this.store() !== store) return;

            const failure = result.ok === false ? result : null;

            this.failedCalculation = !failure || failure.reason === 'stale' ? null : { publication: store.getPublication(), cancelled: failure.reason === 'cancelled' };
            this.updateStatus(store);
        });
    }

    private observe(store: GanttStore): void {
        this.store.set(store);
        this.unsubscribe = store.subscribe(() => this.updateStatus(store));
        this.updateStatus(store);
    }

    private updateStatus(store: GanttStore): void {
        if (this.store() !== store) return;

        const publication = store.getPublication();
        const { status } = publication;
        const { tasks, dependencies, assignments } = this.counts;
        const failed = this.failedCalculation?.publication === publication ? this.failedCalculation : null;
        const labels = {
            pending: failed ? (failed.cancelled ? 'Calculation cancelled' : 'Calculation failed') : 'Calculating',
            ready: 'Calculation complete',
            conflicted: 'Calculated with conflicts',
            partial: 'Calculation incomplete',
            inspection: 'Inspection without calculation',
            disposed: 'Plan released'
        };

        this.calculationPending.set(status === 'pending' && !failed);
        this.calculationStatus.set(
            `${labels[status]}: ${tasks.toLocaleString()} tasks, ${dependencies.toLocaleString()} links, and ${assignments.toLocaleString()} assignments.${failed || status === 'conflicted' || status === 'partial' ? ' Review diagnostics.' : ''}`
        );
    }

    private release(force = false): void {
        this.generation++;

        const source = this.source();
        const supplied = source?.kind === 'supplied' ? source.store : null;
        const executor = this.executor;
        const worker = this.worker;

        this.unsubscribe?.();
        this.unsubscribe = null;
        this.failedCalculation = null;
        this.source.set(null);
        this.store.set(null);
        this.calculationPending.set(true);
        this.executor = null;
        this.worker = null;

        const dispose = () => {
            supplied?.dispose();
            executor?.dispose();
            worker?.terminate();
        };

        if (!supplied || force) dispose();
        else afterNextRender(dispose, { injector: this.injector, manualCleanup: true });
    }

    acceptCommit(commit: GanttReadonly<GanttCommit>): void {
        const store = this.store();

        if (!store) return;

        const removed = new Map<string, Set<string>>();
        let changed = false;

        for (const record of commit.authored.records) {
            const { collection, before, after } = record;

            if (before && after) continue;

            if (collection === 'tasks' || collection === 'dependencies' || collection === 'assignments') {
                this.counts[collection] += after ? 1 : -1;
                changed = true;
            }

            if (collection === 'tasks' && !after) {
                const { projectId, id } = record.key as { projectId: string; id: string };
                let ids = removed.get(projectId);

                if (!ids) removed.set(projectId, (ids = new Set()));

                ids.add(id);
            }
        }

        if (removed.size) {
            const keep = (refs: readonly GanttTaskRef[]) => refs.filter((ref) => !removed.get(ref.projectId)?.has(ref.taskId));

            this.expanded.update(keep);
            this.selection.update(keep);
        }

        if (changed) this.updateStatus(store);
    }

    find(): void {
        const task = this.store()
            ?.getSnapshot()
            .model.tasks.find(({ name }) => name.toLocaleLowerCase().includes(this.search().toLocaleLowerCase()));

        if (!task) {
            this.message.set('No task matches. Correct the name and try again.');

            return;
        }

        const result = this.root()?.getActions().reveal({ projectId: task.projectId, taskId: task.id });

        this.message.set(result?.ok ? `Revealed ${task.name}. Keyboard focus follows the logical row.` : (result?.diagnostics.map(({ message }) => message).join(' ') ?? 'The plan is still loading.'));
    }
}
