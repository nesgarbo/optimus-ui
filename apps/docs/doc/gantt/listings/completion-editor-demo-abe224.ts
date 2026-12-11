import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { Percentage } from '@primeicons/angular/percentage';
import { injectGanttStore, type GanttColumn, type GanttEditorPayload, type GanttReadonly, type GanttRootHandle } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoInlineEditor } from '@/doc/gantt/shared/GanttDemoInlineEditor';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';
import { completion, launchPlan, projectId, surveyTask, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'completion-editor-demo',
    imports: [GanttDemoStatus, GanttDemoEditorDialog, GanttDemoEditorSession, GanttDemoInlineEditor, FormsModule, GanttModule, GanttDemoAction, InputNumber, SelectButton, GanttDemoControls, ScenarioLayout, ArrowRight, Percentage],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Completion actions" class="editor-tools">
            <gantt-demo-action [ariaDisabled]="saving()" (press)="open(root)"><svg data-p-icon="percentage" aria-hidden="true"></svg>Update survey completion</gantt-demo-action>
            <gantt-demo-action appearance="text" [disabled]="saving() || !canUndo()" (press)="root.getActions().undo()">Undo change</gantt-demo-action>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout #root="pGanttRoot" class="completion-plan" [store]="store" [projectId]="surveyTask.projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="40">
            <ng-container *pGanttCellDef="'complete'; let cell">
                @if (cell.value === null || cell.task.kind !== 'task') {
                    <span class="complete-empty">—</span>
                } @else {
                    <span class="complete-cell">
                        <span class="complete-meter" aria-hidden="true"><span [style.inline-size.%]="progress(cell.task)"></span></span>
                        <span>{{ progress(cell.task) }}%</span>
                    </span>
                }
            </ng-container>
            <gantt-demo-editor-dialog #editorDialog header="Edit completion" width="min(30rem, calc(100vw - 1.5rem))" [dismissible]="!saving()">
                <p-gantt-editor>
                    <ng-container *pGanttEditorDef="'actuals'; let editor">
                        <ng-template [ganttDemoEditorSession]="editor" (opened)="editorDialog.open($event)" (closed)="editorDialog.close($event)">
                            <form ganttDemoInlineEditor [dismissible]="!saving()" (opened)="percentDraft.set(progress(editor.draft))" class="completion-form" (submit)="save($event, editor, percentDraft())">
                                <p class="completion-task">{{ editor.task.name }}</p>
                                <div class="completion-compare">
                                    <span class="completion-figure">
                                        <small>Accepted</small>
                                        <strong>{{ progress(editor.task) }}%</strong>
                                    </span>
                                    <svg data-p-icon="arrow-right" aria-hidden="true"></svg>
                                    <span class="completion-figure completion-draft">
                                        <small>Draft</small>
                                        <strong>{{ progress(editor.draft) }}%</strong>
                                    </span>
                                </div>
                                <span class="completion-track" aria-hidden="true">
                                    <span class="completion-fill" [style.inline-size.%]="progress(editor.draft)"></span>
                                    <span class="completion-accepted" [style.inset-inline-start.%]="progress(editor.task)"></span>
                                </span>
                                <div class="completion-entry">
                                    <label class="completion-field">
                                        Physical completion
                                        <p-inputnumber
                                            ariaLabel="Physical completion (%)"
                                            [ariaRequired]="true"
                                            suffix="%"
                                            [fluid]="true"
                                            [min]="0"
                                            [max]="100"
                                            [maxFractionDigits]="0"
                                            [readonly]="saving()"
                                            [ngModel]="percentDraft()"
                                            [ngModelOptions]="{ standalone: true }"
                                            (ngModelChange)="updateDraft(editor, $event)"
                                        />
                                    </label>
                                    <p-selectbutton
                                        ariaLabel="Set completion"
                                        [options]="steps"
                                        optionLabel="label"
                                        optionValue="value"
                                        [allowEmpty]="false"
                                        [disabled]="saving()"
                                        [ngModel]="percentDraft()"
                                        [ngModelOptions]="{ standalone: true }"
                                        (ngModelChange)="updateDraft(editor, $event)"
                                        size="small"
                                    />
                                </div>
                                <gantt-demo-status class="completion-status">
                                    @for (diagnostic of editor.diagnostics; track $index) {
                                        <p role="alert">{{ diagnostic.message }}</p>
                                    }
                                </gantt-demo-status>
                                <div class="completion-actions">
                                    <gantt-demo-action [disabled]="saving()" (press)="editor.cancel()">Cancel</gantt-demo-action>
                                    <gantt-demo-action appearance="primary" type="submit" [disabled]="!validPercent(percentDraft())" [ariaDisabled]="saving()">Save completion</gantt-demo-action>
                                </div>
                            </form>
                        </ng-template>
                    </ng-container>
                </p-gantt-editor>
            </gantt-demo-editor-dialog>
            <p-gantt-workspace>
                <p-gantt-grid label="Accepted completion" />
                <p-gantt-timeline label="Harbor completion schedule" [cellWidth]="112" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        completion-editor-demo .editor-tools {
            padding: 0.625rem 0.75rem;
        }
        .completion-plan .complete-cell {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
        }
        .completion-plan .complete-meter,
        .completion-track {
            position: relative;
            display: block;
            overflow: hidden;
            border-radius: 999px;
            background: var(--p-content-border-color);
        }
        .completion-plan .complete-meter {
            flex: none;
            inline-size: 2.5rem;
            block-size: 0.25rem;
        }
        .completion-plan .complete-meter > span,
        .completion-fill {
            display: block;
            block-size: 100%;
            background: var(--p-primary-color);
        }
        .completion-plan .complete-empty {
            color: var(--p-text-muted-color);
        }
        .completion-form {
            display: grid;
            gap: 1rem;
            inline-size: 100%;
        }
        .completion-task {
            margin: 0;
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
        }
        .completion-compare {
            display: flex;
            align-items: center;
            gap: 1rem;
        }
        .completion-compare > svg {
            inline-size: 1rem;
            block-size: 1rem;
            color: var(--p-text-muted-color);
        }
        .completion-figure {
            display: grid;
            gap: 0.125rem;
        }
        .completion-figure small {
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .completion-figure strong {
            font-size: 1.5rem;
            font-weight: 600;
            line-height: 1.1;
            font-variant-numeric: tabular-nums;
        }
        .completion-draft strong {
            color: var(--p-primary-color);
        }
        .completion-track {
            block-size: 0.5rem;
            overflow: visible;
        }
        .completion-fill {
            border-radius: inherit;
        }
        .completion-accepted {
            position: absolute;
            inset-block: -0.25rem;
            inline-size: 2px;
            margin-inline-start: -1px;
            background: var(--p-text-color);
        }
        .completion-entry {
            display: grid;
            gap: 0.75rem;
        }
        .completion-field {
            display: grid;
            gap: 0.5rem;
            font-size: 0.875rem;
            font-weight: 500;
        }
        .completion-form .completion-status {
            --gantt-demo-status-size: 1.25rem;
            padding: 0;
            border: 0;
        }
        .completion-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 0.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class CompletionEditorDemo {
    readonly percentDraft = signal<number | null>(null);
    readonly surveyTask = surveyTask;
    readonly columns = [taskColumn, { id: 'complete', header: 'Complete', width: 104, value: { kind: 'builtin', field: 'physicalCompletion' } }] satisfies readonly GanttColumn[];
    readonly steps = [0, 25, 50, 75, 100].map((value) => ({ label: \`\${value}%\`, value }));
    readonly store = injectGanttStore(launchPlan, { calculation: { kind: 'project', projectId } });
    readonly saving = signal(false);
    readonly canUndo = signal(false);
    readonly progress = completion;

    constructor() {
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.canUndo.set(this.store.getPublication().canUndo)));
    }

    open(root: GanttRootHandle): void {
        if (this.saving()) return;

        root.getActions().edit(surveyTask);
    }

    validPercent(percent: unknown): percent is number {
        return typeof percent === 'number' && Number.isInteger(percent) && percent >= 0 && percent <= 100;
    }

    updateDraft(editor: GanttReadonly<GanttEditorPayload>, percent: number | null): void {
        this.percentDraft.set(percent);
        if (this.validPercent(percent)) editor.setDraft({ ...editor.draft, completion: { ...editor.draft.completion, physical: String(percent / 100) } });
    }

    async save(event: Event, editor: GanttReadonly<GanttEditorPayload>, percent: unknown): Promise<void> {
        event.preventDefault();
        if (this.saving() || !this.validPercent(percent)) return;

        this.saving.set(true);

        try {
            await editor.submit();
        } finally {
            this.saving.set(false);
        }
    }
}`
};
