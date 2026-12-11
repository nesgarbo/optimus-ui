import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttReadonly, type GanttRootHandle, type GanttTaskRecord } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

const projectId = 'harbor';
const defaultSafetyHours = 18;
const extendedSafetyHours = 36;
const after = (from: string, to: string) => ({
    id: \`\${from}-\${to}\`,
    projectId,
    from: { projectId, taskId: from },
    to: { projectId, taskId: to },
    type: 'FS' as const,
    lag: { kind: 'duration' as const, value: { value: 0, unit: 'hour' as const }, sign: 1 as const, calendar: { kind: 'successor' as const } }
});

const created = createGanttModel({
    id: 'harbor-phases',
    projects: [{ id: projectId, name: 'Harbor opening', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', settings: { horizon: { start: '2026-11-16T00:00:00Z', end: '2026-11-28T00:00:00Z' } } }],
    tasks: [
        { id: 'dock', name: 'Dock prep', kind: 'summary' },
        { id: 'survey', name: 'Ramp survey', parentId: 'dock', duration: { value: 18, unit: 'hour' }, completion: { physical: '1' } },
        { id: 'drill', name: 'Crew drill', parentId: 'dock', duration: { value: 9, unit: 'hour' }, completion: { physical: '0.5' } },
        { id: 'safety', name: 'Safety check', parentId: 'dock', duration: { value: defaultSafetyHours, unit: 'hour' }, completion: { physical: '0.3' }, constraint: { kind: 'start-not-before', at: '2026-11-17T08:00:00Z' } },
        { id: 'trials', name: 'Sea trials', kind: 'summary' },
        { id: 'tow', name: 'Tug tow test', parentId: 'trials', duration: { value: 9, unit: 'hour' }, completion: { physical: '0.2' } },
        { id: 'berth', name: 'Berthing trial', parentId: 'trials', duration: { value: 18, unit: 'hour' } },
        { id: 'handover', name: 'Handover', kind: 'summary' },
        { id: 'punch', name: 'Close punch list', parentId: 'handover', duration: { value: 18, unit: 'hour' } },
        { id: 'signoff', name: 'Dock sign-off', parentId: 'handover', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [after('safety', 'tow'), after('tow', 'berth'), after('berth', 'punch'), after('punch', 'signoff')]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const phases = created.value;

@Component({
    selector: 'phase-summary-bars-demo',
    imports: [GanttModule, ButtonDirective, GanttDemoControls, ScenarioLayout],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Safety check duration">
            <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="saving()" (click)="toggleSafetyDuration(root)">Toggle Safety check duration</button>
        </gantt-demo-controls>
        <p-gantt-root #root="pGanttRoot" scenarioLayout [value]="plan" [projectId]="projectId" [columns]="columns" [rowHeight]="44" [showDefaultDiagnostics]="false">
            <span *pGanttTaskbarDef="'summary'; shell: 'none'; let bar" class="phase-band" [class.phase-idle]="!bar.rollupProgress" aria-hidden="true">
                @let percent = rounded(bar.rollupProgress);
                @let phase = workItems(bar.snapshot.model.tasks, bar.task.id);
                @if (bar.layout.width >= 64) {
                    <span class="phase-caption">
                        <strong>{{ percent === null ? 'No forecast' : percent === 0 ? 'Not started' : percent + '%' }}</strong>
                        @if (bar.layout.width >= 168) {
                            <span>{{ phase.done }} of {{ phase.items }} done</span>
                        }
                    </span>
                }
                <span class="phase-meter"><span class="phase-fill" [style.inline-size.%]="bar.rollupProgress ?? 0"></span></span>
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Harbor phase outline" />
                <p-gantt-timeline label="Harbor phase rollup" [cellWidth]="72" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .phase-band {
            --phase-color: var(--p-primary-color);
            display: grid;
            align-content: end;
            row-gap: 0.1875rem;
            inline-size: 100%;
            block-size: 100%;
            padding-block-end: 4px;
            pointer-events: none;
            color: var(--p-text-color);
        }
        .phase-band.phase-idle {
            --phase-color: var(--p-text-muted-color);
        }
        .phase-caption {
            display: flex;
            align-items: baseline;
            gap: 0.375rem;
            min-inline-size: 0;
            padding-inline: 0.25rem;
            overflow: hidden;
            font-size: 0.75rem;
            line-height: 1;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
        }
        .phase-caption strong {
            font-weight: 600;
        }
        .phase-caption span {
            color: var(--p-text-muted-color);
        }
        .phase-meter {
            position: relative;
            block-size: 6px;
            background: color-mix(in srgb, var(--phase-color) 22%, var(--p-content-background));
        }
        .phase-meter::before,
        .phase-meter::after {
            content: '';
            position: absolute;
            inset-block-start: 0;
            inline-size: 2px;
            block-size: 10px;
            background: var(--phase-color);
        }
        .phase-meter::before {
            inset-inline-start: 0;
        }
        .phase-meter::after {
            inset-inline-end: 0;
        }
        .phase-fill {
            display: block;
            block-size: 100%;
            background: var(--phase-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PhaseSummaryBarsDemo {
    readonly plan = phases;
    readonly projectId = projectId;
    readonly columns = [{ id: 'task', header: 'Phase and work item', width: 176, minWidth: 120, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly saving = signal(false);
    private readonly phaseCounts = new WeakMap<GanttReadonly<readonly GanttTaskRecord[]>, Map<string, { done: number; items: number }>>();

    rounded(progress: number | null): number | null {
        return progress === null ? null : Math.round(progress);
    }

    workItems(tasks: GanttReadonly<readonly GanttTaskRecord[]>, summaryId: string) {
        let counts = this.phaseCounts.get(tasks);

        if (!counts) {
            counts = new Map();

            for (const task of tasks) {
                if (task.projectId !== projectId || task.kind !== 'task' || task.parentId === null) continue;

                const count = counts.get(task.parentId) ?? { done: 0, items: 0 };

                count.items++;
                if (Number(task.completion?.physical ?? task.completion?.duration ?? task.completion?.work ?? 0) === 1) count.done++;

                counts.set(task.parentId, count);
            }

            this.phaseCounts.set(tasks, counts);
        }

        return counts.get(summaryId) ?? { done: 0, items: 0 };
    }

    async toggleSafetyDuration(root: GanttRootHandle): Promise<void> {
        const task = root.getSnapshot().model.tasks.find(({ projectId, id }) => projectId === this.projectId && id === 'safety');

        if (!task) return;

        const isExtended = task.duration?.unit === 'second' && Number(task.duration.value) === extendedSafetyHours * 3600;
        const hours = isExtended ? defaultSafetyHours : extendedSafetyHours;

        this.saving.set(true);

        try {
            await root.getActions().execute([{ kind: 'put', collection: 'tasks', record: { ...task, duration: { value: hours, unit: 'hour' } } }]);
        } finally {
            this.saving.set(false);
        }
    }
}`
};
