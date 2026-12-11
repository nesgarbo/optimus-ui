import { Directive, signal, viewChild } from '@angular/core';
import { createGanttStore, GanttRoot, injectGanttStore, type GanttCommit, type GanttCommand, type GanttModel, type GanttReadonly, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { engineeringModel } from '@/doc/gantt/shared/engineering-model';

const calculation = { kind: 'project', projectId: 'delivery' } as const;
const baselines: readonly GanttCommand[] = [
    { kind: 'capture-baseline', projectId: 'delivery', id: 'approved', name: 'Approved', at: '2026-11-16T08:00:00Z' },
    { kind: 'capture-baseline', projectId: 'delivery', id: 'forecast', name: 'Forecast', at: '2026-11-17T08:00:00Z' }
];

/*
 * Not printed in the docs; copied from the original bundle. The two baselines are captured on a temporary Store and the resulting model is
 * synchronized into the managed Store, so the capture is not an Undo step.
 */
@Directive()
export class EngineeringPlan {
    readonly store = injectGanttStore(engineeringModel, { calculation });
    readonly root = viewChild.required(GanttRoot);
    readonly expanded = signal<readonly GanttTaskRef[]>(Array.from({ length: 5 }, (_, index) => ({ projectId: 'delivery', taskId: `level-${index}` })));
    readonly baselineIds = signal<readonly string[]>([]);
    readonly initialized = signal(false);
    readonly showBaselines = signal(false);
    readonly message = signal('Calculating the complete engineering plan.');

    constructor() {
        void this.initialize();
    }

    private async initialize(): Promise<void> {
        const { instanceId, epoch, context } = this.store.getPublication().ref;
        const captured = await captureBaselines();

        if (captured.ok === false) {
            this.message.set(captured.message);

            return;
        }

        const synchronized = this.store.synchronize({ model: captured.model, expected: { instanceId, epoch, context }, saved: true });

        if (!synchronized.ok) {
            this.message.set(synchronized.diagnostics.map((item) => item.message).join(' '));

            return;
        }

        const calculated = await this.store.calculate({});

        if (!calculated.ok) {
            this.message.set(calculated.diagnostics.map((item) => item.message).join(' '));

            return;
        }

        this.baselineIds.set(baselines.map((command) => (command as { id: string }).id));
        this.initialized.set(true);
        this.message.set('Two baselines captured. Delay design, inspect the cascade, then Undo once.');
    }

    acceptCommit(commit: GanttReadonly<GanttCommit>): void {
        const removed = commit.authored.records.filter((record) => record.collection === 'tasks' && record.after === null);
        const keep = (refs: readonly GanttTaskRef[]) => refs.filter((ref) => !removed.some(({ key }) => (key as { projectId?: string }).projectId === ref.projectId && (key as { id?: string }).id === ref.taskId));
        const baselineGone = commit.authored.records.filter((record) => record.collection === 'baselines' && record.after === null);

        if (removed.length) this.expanded.update(keep);
        if (baselineGone.length) this.baselineIds.update((ids) => ids.filter((id) => !baselineGone.some(({ key }) => (key as { id?: string }).id === id)));
    }

    async cascade(): Promise<void> {
        const snapshot = this.store.getSnapshot();
        const design = snapshot.model.tasks.find(({ id }) => id === 'design');
        const scheduled = snapshot.schedule?.tasks.find(({ task }) => task.projectId === design!.projectId && task.taskId === design!.id);

        if (!scheduled?.start || !scheduled.finish) {
            this.message.set('Resolve the design schedule before delaying it.');

            return;
        }

        const start = new Date(Date.parse(scheduled.start) + 864e5).toISOString();
        const finish = new Date(Date.parse(scheduled.finish) + 864e5).toISOString();
        const result = await this.root()
            .getActions()
            .execute([{ kind: 'put', collection: 'tasks', record: { ...design!, start, finish } }]);

        this.message.set(result.status === 'committed' ? 'The complete cascade committed once. Undo restores every affected task.' : result.status);
    }
}

async function captureBaselines(): Promise<{ ok: true; model: GanttModel } | { ok: false; message: string }> {
    const created = createGanttStore(engineeringModel, { mode: 'managed', calculation });

    if (!created.ok) return { ok: false, message: created.diagnostics.map((item) => item.message).join(' ') };

    const store = created.value;

    try {
        const calculated = await store.calculate({});

        if (!calculated.ok) return { ok: false, message: calculated.diagnostics.map((item) => item.message).join(' ') };

        const result = await store.transact({ id: 'engineering-baselines', base: store.getVersionContext(), origin: { kind: 'api' }, commands: baselines });

        return result.status === 'committed' ? { ok: true, model: store.getSnapshot().model as GanttModel } : { ok: false, message: result.diagnostics.map((item) => item.message).join(' ') || result.status };
    } finally {
        store.dispose();
    }
}
