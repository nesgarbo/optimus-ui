import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { PenToSquare } from '@primeicons/angular/pen-to-square';
import { injectGanttStore, type GanttEditorPayload, type GanttReadonly, type GanttRootHandle, type GanttTaskRecord, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { InputText } from '@openng/optimus-ui/inputtext';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoInlineEditor } from '@/doc/gantt/shared/GanttDemoInlineEditor';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';
import { launchPlan, projectId, surveyTask, taskBrief, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

let nextInputId = 0;

@Component({
    selector: 'task-editor-demo',
    imports: [GanttDemoStatus, GanttDemoEditorDialog, GanttDemoEditorSession, GanttDemoInlineEditor, GanttDemoControls, ScenarioLayout, GanttModule, GanttDemoAction, AvatarModule, InputText, PenToSquare],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Work item actions" class="editor-tools">
            <gantt-demo-action #rename (press)="open(root, rename.element())"><svg data-p-icon="pen-to-square" aria-hidden="true"></svg>Rename survey</gantt-demo-action>
            <span class="save-feedback" role="status" [attr.title]="feedback() || null">{{ feedback() }}</span>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout #root="pGanttRoot" [store]="store" [projectId]="projectId" [columns]="columns" [text]="text" [showDefaultDiagnostics]="false" [rowHeight]="40">
            <gantt-demo-editor-dialog #editorDialog header="Rename work item" width="min(30rem, calc(100vw - 1.5rem))" [dismissible]="!saving()">
                <p-gantt-editor>
                    <ng-container *pGanttEditorDef="'name'; let editor">
                        <ng-template [ganttDemoEditorSession]="editor" (opened)="editorDialog.open($event)" (closed)="editorDialog.close($event)">
                            <form ganttDemoInlineEditor [dismissible]="!saving()" class="rename-form" (submit)="save($event, editor)">
                                <div class="rename-context">
                                    @if (brief(editor.task.id); as item) {
                                        <p-avatar [label]="item.lead" shape="circle" aria-hidden="true" />
                                    }
                                    <span class="rename-facts">
                                        <strong>{{ editor.task.name }}</strong>
                                        <small>{{ context(editor.task) }}</small>
                                    </span>
                                </div>
                                <label class="rename-field" [for]="inputId">
                                    Work item name
                                    <input
                                        pInputText
                                        [id]="inputId"
                                        name="taskName"
                                        autocomplete="off"
                                        [value]="editor.draft.name"
                                        (input)="editor.setName($any($event.target).value)"
                                        [invalid]="editor.diagnostics.length > 0"
                                        [attr.aria-invalid]="editor.diagnostics.length > 0 || null"
                                        [attr.aria-describedby]="hintId"
                                        [readOnly]="saving()"
                                        required
                                    />
                                </label>
                                <small class="rename-hint" [id]="hintId">Names are unique within the plan.</small>
                                <gantt-demo-status class="rename-status">
                                    @for (diagnostic of editor.diagnostics; track $index) {
                                        <p role="alert">{{ text.formatDiagnostic?.(diagnostic) }}</p>
                                    }
                                </gantt-demo-status>
                                <div class="rename-actions">
                                    <gantt-demo-action [disabled]="saving()" (press)="editor.cancel()">Cancel</gantt-demo-action>
                                    <gantt-demo-action appearance="primary" type="submit" [disabled]="saving()">Save name</gantt-demo-action>
                                </div>
                            </form>
                        </ng-template>
                    </ng-container>
                </p-gantt-editor>
            </gantt-demo-editor-dialog>

            <p-gantt-workspace>
                <p-gantt-grid label="Harbor work items" />
                <p-gantt-timeline label="Harbor schedule" [cellWidth]="112" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        task-editor-demo .editor-tools {
            padding: 0.625rem 0.75rem;
        }
        task-editor-demo .save-feedback {
            flex: 1 1 13rem;
            min-inline-size: 0;
            block-size: 2.5rem;
            overflow: hidden;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            line-height: 2.5rem;
            white-space: nowrap;
            text-overflow: ellipsis;
        }
        .rename-form {
            display: grid;
            gap: 0.5rem;
            inline-size: 100%;
        }
        .rename-context {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin-block-end: 0.75rem;
            padding: 0.75rem;
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-hover-background);
        }
        .rename-context p-avatar {
            flex: none;
            --p-avatar-background: var(--p-highlight-background);
            --p-avatar-color: var(--p-highlight-color);
        }
        .rename-facts {
            display: grid;
            min-inline-size: 0;
            line-height: 1.3;
        }
        .rename-facts strong {
            font-weight: 600;
        }
        .rename-facts small {
            overflow: hidden;
            color: var(--p-text-muted-color);
            font-size: 0.8125rem;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .rename-field {
            display: grid;
            gap: 0.5rem;
            font-size: 0.875rem;
            font-weight: 500;
        }
        .rename-hint {
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .rename-form .rename-status {
            --gantt-demo-status-size: 1.5rem;
            padding: 0;
            border: 0;
        }
        .rename-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 0.5rem;
            padding-block-start: 0.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class TaskEditorDemo {
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly brief = taskBrief;
    readonly inputId = \`gantt-rename-\${++nextInputId}\`;
    readonly hintId = \`\${this.inputId}-hint\`;
    readonly feedback = signal('');
    readonly saving = signal(false);
    readonly text: GanttTextOverrides = {
        formatDiagnostic: (item) => (item.code === 'transaction-veto' ? 'That name is already in this plan. Enter a different name.' : item.message)
    };
    readonly store = injectGanttStore(launchPlan, {
        calculation: { kind: 'project', projectId },
        beforeTransaction: ({ readProposal }) => {
            const names = readProposal()
                .candidate.tasks.filter((task) => task.projectId === projectId)
                .map((task) => task.name.trim().toLocaleLowerCase('en'));

            return new Set(names).size === names.length;
        }
    });
    private readonly dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric' });

    context(task: GanttReadonly<GanttTaskRecord>): string {
        const { model, schedule } = this.store.getSnapshot();
        const phase = model.tasks.find((record) => record.projectId === task.projectId && record.id === task.parentId)?.name;
        const timing = schedule?.tasks.find((record) => record.task.projectId === task.projectId && record.task.taskId === task.id);
        const range = timing?.start && timing.finish ? this.dates.formatRange(new Date(timing.start), new Date(timing.finish)) : '';

        return [phase, taskBrief(task.id)?.owner, range].filter(Boolean).join(' · ');
    }

    open(root: GanttRootHandle, button: HTMLButtonElement): void {
        if (this.saving()) return;

        button.focus();
        if (root.getActions().edit(surveyTask).ok) this.feedback.set('');
    }

    async save(event: Event, editor: GanttReadonly<GanttEditorPayload>): Promise<void> {
        event.preventDefault();

        if (this.saving()) return;

        const form = event.currentTarget as HTMLFormElement;
        const input = form.elements.namedItem('taskName') as HTMLInputElement;
        const name = input.value.trim();

        this.saving.set(true);
        editor.setName(name);

        try {
            const result = await editor.submit();

            if (result.status === 'committed') this.feedback.set(\`Saved \${name}.\`);
            else if (result.status !== 'noop' && input.isConnected) input.focus();
        } finally {
            this.saving.set(false);
        }
    }
}`
};
