import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createGanttModel, type GanttColumn } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { launchPlan, projectId, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

const baselineId = 'approved';
const approvedDates = [
    { taskId: 'survey', start: '2026-11-16T08:00:00Z', finish: '2026-11-17T12:00:00Z' },
    { taskId: 'drill', start: '2026-11-16T08:00:00Z', finish: '2026-11-17T15:00:00Z' },
    { taskId: 'safety', start: '2026-11-18T08:00:00Z', finish: '2026-11-19T15:00:00Z' }
];
const created = createGanttModel({
    ...launchPlan,
    baselines: [
        {
            id: baselineId,
            name: 'Approved plan',
            capturedAt: '2026-11-13T08:00:00Z',
            context: { documentId: launchPlan.id, editVersion: 1, editRevision: 0, settingsRevision: 0 },
            tasks: approvedDates.map(({ taskId, start, finish }) => ({ task: { projectId, taskId }, start, finish, segments: [] })),
            assignments: [],
            calendars: launchPlan.calendars,
            projectSettings: launchPlan.projects.map(({ id, settings }) => ({ projectId: id, settings })),
            costs: []
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const plan = created.value;
const hour = 3_600_000;

@Component({
    selector: 'baseline-style-demo',
    imports: [FormsModule, GanttModule, Tag, ToggleSwitch, GanttDemoControls, ScenarioLayout],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Baseline comparison" class="approval-controls">
            <label><p-toggleswitch inputId="approved-baseline-toggle" [ngModel]="showBaseline()" (ngModelChange)="showBaseline.set($event)" />Approved baseline</label>
            <span class="baseline-legend" [class.invisible]="!showBaseline()" aria-hidden="true">
                <span class="legend-forecast">Forecast</span>
                <span class="legend-approved">Approved</span>
            </span>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout class="approved-baseline" [value]="plan" [projectId]="projectId" [columns]="columns" [baselineIds]="showBaseline() ? baselineIds : []" [rowHeight]="52" [showDefaultDiagnostics]="false">
            <ng-container *pGanttCellDef="'variance'; let cell">
                @if (variance(cell.task.id, cell.schedule?.finish); as slip) {
                    <p-tag [value]="slip.label" [severity]="slip.severity" [rounded]="true" />
                } @else {
                    <span class="no-variance" aria-label="No approved date">—</span>
                }
            </ng-container>
            <p-gantt-workspace>
                <p-gantt-grid label="Baseline work items" />
                <p-gantt-timeline label="Forecast with approved dates" [cellWidth]="96" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        baseline-style-demo {
            --p-gantt-baseline-color: light-dark(var(--p-surface-500), var(--p-surface-400));
        }
        .approval-controls .baseline-legend {
            display: inline-flex;
            align-self: center;
            gap: 1rem;
            margin-inline-start: auto;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .baseline-legend > span {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
        }
        .baseline-legend > span::before {
            content: '';
            inline-size: 1.5rem;
            border-radius: 3px;
        }
        .baseline-legend .legend-forecast::before {
            block-size: 0.625rem;
            background: color-mix(in srgb, var(--p-primary-color) 36%, var(--p-content-background));
        }
        .approval-controls .legend-approved::before,
        .approved-baseline [data-baseline-id='approved'] {
            box-sizing: border-box;
            block-size: 6px;
            border: 1.5px solid var(--p-gantt-baseline-color);
            border-radius: 3px;
            background: color-mix(in srgb, var(--p-gantt-baseline-color) 20%, transparent);
        }
        .approved-baseline .no-variance {
            color: var(--p-text-muted-color);
        }
        .approved-baseline p-tag {
            --p-tag-font-size: 0.75rem;
            --p-tag-padding: 0.125rem 0.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class BaselineStyleDemo {
    readonly plan = plan;
    readonly projectId = projectId;
    readonly columns = [taskColumn, { id: 'variance', header: 'Finish vs plan', width: 116, value: { kind: 'builtin', field: 'finish' } }] satisfies readonly GanttColumn[];
    readonly baselineIds = [baselineId];
    readonly showBaseline = signal(true);
    private readonly approvedFinish = new Map(approvedDates.map(({ taskId, finish }) => [taskId, Date.parse(finish)]));

    variance(taskId: string, finish: string | null | undefined): { label: string; severity: 'warn' | 'success' | 'secondary' } | null {
        const approved = this.approvedFinish.get(taskId);

        if (approved === undefined || !finish) return null;

        const hours = (Date.parse(finish) - approved) / hour;
        const size = Math.abs(hours) >= 24 ? \`\${Math.round(Math.abs(hours) / 24)}d\` : \`\${Math.round(Math.abs(hours))}h\`;

        if (Math.abs(hours) < 0.5) return { label: 'On plan', severity: 'secondary' };

        return hours > 0 ? { label: \`\${size} late\`, severity: 'warn' } : { label: \`\${size} early\`, severity: 'success' };
    }
}`
};
