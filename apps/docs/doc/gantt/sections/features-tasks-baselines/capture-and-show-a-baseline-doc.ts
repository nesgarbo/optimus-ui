import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { BaselinesDemo } from '../../demos/features-tasks-baselines-baselines-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_e7cdcf, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32, L_id_ed1189 } from '../features-d2-listings';

@Component({
    selector: 'gantt-features-tasks-baselines-capture-and-show-a-baseline-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, BaselinesDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A baseline is a snapshot of the approved schedule. Its dates stay put when you reschedule a task.</p>
            <p>
                After the schedule is accepted, use <a [routerLink]="'/gantt/reference/api'" fragment="context-actions-and-handles" class="doc-link"><i>execute</i></a> to submit a <i>capture-baseline</i> command with an ID, name, project ID, and
                capture time. Pass the IDs you want to show to <a [routerLink]="'/gantt/reference/api'" fragment="root-bindings" class="doc-link"><i>baselineIds</i></a
                >. Gantt draws the saved dates as thin lines under the current task bars.
            </p>
            <p>This demo starts with the approved baseline visible. Choose <strong>Delay Design by 1 day</strong> and compare the right edges of the two bars. <strong>Reset Design</strong> restores its original dates.</p>
        </app-docsectiontext>
        <div class="card">
            <baselines-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">BaselinesDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttFeaturesTasksBaselinesCaptureAndShowABaselineDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { createGanttModel, injectGanttStore, queryGanttVariance, type GanttColumn } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { createId } from '@/doc/gantt/shared/id';

const projectId = 'studio';
const baselineId = 'approved';
const secondsPerDay = 24 * 60 * 60;
const design = { id: 'design', name: 'Design', mode: 'manual' as const, start: '2026-11-16T08:00:00Z', finish: '2026-11-17T17:00:00Z' };
const plan = createGanttModel({
    id: 'baseline-comparison',
    projects: [{ id: projectId, name: 'Studio delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [{ id: 'brief', name: 'Brief', mode: 'manual', start: '2026-11-16T08:00:00Z', finish: '2026-11-16T17:00:00Z' }, design, { id: 'review', name: 'Review', mode: 'manual', start: '2026-11-19T08:00:00Z', finish: '2026-11-19T17:00:00Z' }]
});

if (!plan.ok) throw new Error(plan.diagnostics.map(({ message }) => message).join('\\n'));

const model = plan.value;

@Component({
    selector: 'baselines-demo',
    imports: [GanttModule, ButtonDirective, GanttDemoControls, GanttDemoStatus, ScenarioLayout],
    template: \`
        <gantt-demo-controls label="Design baseline comparison">
            <button pButton type="button" size="small" [disabled]="busy() || finishVariance() !== 0" (click)="moveDesign(1)">Delay Design by 1 day</button>
            <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="busy() || finishVariance() !== 1" (click)="moveDesign(0)">Reset Design</button>
            <span class="baseline-key">Thin line: approved baseline</span>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout class="baseline-plan" [store]="store" [projectId]="projectId" [columns]="columns" [baselineIds]="baselineIds" [rowHeight]="48" [readOnly]="true" [showDefaultDiagnostics]="false">
            <p-gantt-workspace>
                <p-gantt-grid label="Studio tasks" />
                <p-gantt-timeline label="Current schedule and approved baseline" [cellWidth]="88" />
            </p-gantt-workspace>
            <gantt-demo-status>
                @let days = finishVariance();
                @if (issue()) {
                    {{ issue() }}
                } @else if (days === null) {
                    {{ busy() ? 'Capturing the approved plan.' : 'Design finish variance is unavailable.' }}
                } @else if (days === 0) {
                    <strong>Design finish variance: 0 days.</strong> The current bar and baseline end together.
                } @else {
                    <strong>Design finish variance: +{{ days }} day.</strong> The current bar ends a day after the baseline.
                }
            </gantt-demo-status>
        </p-gantt-root>
    \`,
    styles: \`
        :host {
            --demo-baseline-color: var(--p-text-muted-color, light-dark(#64748b, #94a3b8));
        }
        .baseline-plan {
            --p-gantt-baseline-color: var(--demo-baseline-color);
            block-size: auto;
        }
        p-gantt-workspace {
            block-size: 14rem;
            flex: none;
        }
        .baseline-key {
            display: inline-flex;
            align-items: center;
            align-self: center;
            gap: 0.5rem;
            color: var(--p-text-muted-color);
            font-size: 0.8125rem;
        }
        .baseline-key::before {
            content: '';
            flex: none;
            inline-size: 1.5rem;
            block-size: 2px;
            background: var(--demo-baseline-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BaselinesDemo {
    protected readonly projectId = projectId;
    protected readonly baselineIds = [baselineId];
    protected readonly columns = [{ id: 'name', header: 'Task', width: 124, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    protected readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId } });
    protected readonly busy = signal(true);
    protected readonly issue = signal('');
    private readonly snapshot = signal(this.store.getSnapshot());
    protected readonly finishVariance = computed(() => {
        const snapshot = this.snapshot();

        if (!snapshot.model.baselines.some(({ id }) => id === baselineId)) return null;

        const result = queryGanttVariance(snapshot, baselineId);
        const row = result.ok ? result.value.tasks.find(({ task }) => task.taskId === design.id) : undefined;
        const finish = row?.status === 'comparable' ? row.finish : undefined;

        return finish ? (finish.sign * Number(finish.value.value)) / secondsPerDay : null;
    });

    constructor() {
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
        void this.captureBaseline();
    }

    private async captureBaseline(): Promise<void> {
        try {
            const calculated = await this.store.calculate({});

            if (!calculated.ok) {
                this.issue.set(calculated.diagnostics[0]?.message ?? 'The approved plan could not be calculated.');

                return;
            }

            const result = await this.store.transact({
                id: createId(),
                base: this.store.getVersionContext(),
                origin: { kind: 'api' },
                commands: [{ kind: 'capture-baseline', id: baselineId, name: 'Approved', projectId, at: '2026-11-16T08:00:00Z' }]
            });

            if (result.status !== 'committed') this.issue.set(result.diagnostics[0]?.message ?? 'The approved baseline could not be captured.');
        } finally {
            this.busy.set(false);
        }
    }

    protected async moveDesign(days: 0 | 1): Promise<void> {
        const task = this.snapshot().model.tasks.find(({ id }) => id === design.id);

        if (!task || this.busy()) return;

        this.busy.set(true);
        this.issue.set('');
        const shift = (instant: string) => new Date(Date.parse(instant) + days * secondsPerDay * 1000).toISOString();

        try {
            const result = await this.store.transact({
                id: createId(),
                base: this.store.getVersionContext(),
                origin: { kind: 'api' },
                commands: [{ kind: 'put', collection: 'tasks', record: { ...task, start: shift(design.start), finish: shift(design.finish) } }]
            });

            if (result.status !== 'committed') this.issue.set(result.diagnostics[0]?.message ?? 'Design could not be rescheduled.');
        } finally {
            this.busy.set(false);
        }
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'id.ts', code: { typescript: L_id_ed1189 } }
    ];
}
