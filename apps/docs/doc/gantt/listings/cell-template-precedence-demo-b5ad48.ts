import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { Circle } from '@primeicons/angular/circle';
import { type GanttColumn } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { launchPlan, projectId, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

type CellMode = 'plain' | 'status' | 'checklist';

@Component({
    selector: 'cell-template-precedence-demo',
    imports: [FormsModule, GanttModule, SelectButton, Tag, GanttDemoControls, ScenarioLayout, CheckCircle, Circle],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Cell definitions">
            <p-selectbutton ariaLabel="Review cell definition" [options]="modes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="mode()" (ngModelChange)="mode.set($event)" size="small" />
            <span class="definition-note">{{ notes[mode()] }}</span>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout class="review-definitions" [value]="plan" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [readOnly]="true" [rowHeight]="46">
            <ng-container *pGanttCellDef="let cell">{{ cell.value ?? '—' }}</ng-container>
            @if (mode() !== 'plain') {
                <ng-container *pGanttCellDef="'status'; let cell">
                    @if (cell.value) {
                        <p-tag [value]="'' + cell.value" [severity]="severity(cell.value)" [rounded]="true" />
                    } @else {
                        <span class="review-empty">—</span>
                    }
                </ng-container>
            }
            @if (mode() === 'checklist') {
                <ng-container *pGanttCellDef="'status'; let cell">
                    @if (checks.get(cell.task.id); as check) {
                        <span class="review-check" [class.review-check-done]="check.done">
                            @if (check.done) {
                                <svg data-p-icon="check-circle" aria-hidden="true"></svg>
                            } @else {
                                <svg data-p-icon="circle" aria-hidden="true"></svg>
                            }
                            <span>{{ check.action }}</span>
                            <span class="sr-only">{{ check.done ? 'Done' : 'Open' }}</span>
                        </span>
                    } @else {
                        <span class="review-empty">—</span>
                    }
                </ng-container>
            }
            <p-gantt-workspace>
                <p-gantt-grid label="Harbor review definitions" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .definition-note {
            align-self: center;
            min-inline-size: 0;
            overflow: hidden;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .review-definitions p-tag {
            --p-tag-font-size: 0.75rem;
            --p-tag-padding: 0.125rem 0.5rem;
        }
        .review-check {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .review-check > span {
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .review-check svg {
            flex: none;
            inline-size: 1rem;
            block-size: 1rem;
            color: var(--p-text-muted-color);
        }
        .review-check-done svg {
            color: var(--p-primary-color);
        }
        .review-check-done > span {
            color: var(--p-text-muted-color);
            text-decoration: line-through;
        }
        .review-empty {
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellTemplatePrecedenceDemo {
    readonly plan = launchPlan;
    readonly projectId = projectId;
    readonly columns = [
        { ...taskColumn, width: 168 },
        { id: 'status', header: 'Review', width: 196, value: { kind: 'custom', fieldId: 'status' } }
    ] satisfies readonly GanttColumn[];
    readonly mode = signal<CellMode>('checklist');
    readonly modes: { label: string; value: CellMode }[] = [
        { label: 'Plain', value: 'plain' },
        { label: 'Status', value: 'status' },
        { label: 'Checklist', value: 'checklist' }
    ];
    readonly notes: Record<CellMode, string> = {
        plain: 'Review uses the fallback',
        status: 'Review uses the earlier exact definition',
        checklist: 'Review uses the later exact definition'
    };
    readonly checks = new Map([
        ['survey', { action: 'Confirm ramp slope', done: true }],
        ['drill', { action: 'Walk the loading route', done: false }],
        ['safety', { action: 'Log barrier checks', done: false }]
    ]);

    severity(value: unknown): 'warn' | 'info' | 'secondary' {
        return value === 'In review' ? 'warn' : value === 'In progress' ? 'info' : 'secondary';
    }
}`
};
