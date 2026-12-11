import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { AccessibleLargePlanDemo } from '../../demos/examples-accessible-large-plan-accessible-large-plan-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-accessible-large-plan-accessible-large-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, AccessibleLargePlanDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The 1,000-task plan loads automatically. Use <strong>Reveal</strong> to find an offscreen task, <strong>View options</strong> to change layout or time direction, or <strong>Plan setup</strong> to reload a different size.
                <strong>Undo</strong> and <strong>Redo</strong> step through the loaded plan’s edit history. <strong>Edit</strong> opens the selected task.
            </p>
        </app-docsectiontext>
        <div class="card">
            <accessible-large-plan-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">AccessibleLargePlanDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesAccessibleLargePlanAccessibleLargePlanDoc {
    readonly demoMain: Code = {
        typescript: `import { NgTemplateOutlet } from '@angular/common';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoAction, GanttDemoCheck, GanttDemoChoice, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { type GanttCommit, type GanttDiagnostic, type GanttTaskGestureEvent, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttTaskEditorUI } from '@openng/optimus-ui/gantt';
import { AccessibleLargePlan } from '@/doc/gantt/shared/AccessibleLargePlan';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

@Component({
    selector: 'accessible-large-plan-demo',
    imports: [
        NgTemplateOutlet,
        GanttDemoDisclosure,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoStatus,
        GanttDemoPlanToolbar,
        GanttDemoAction,
        GanttDemoCheck,
        GanttDemoChoice,
        GanttDemoWorkflowScale,
        ScenarioLayout,
        GanttModule,
        GanttTaskEditorUI,
        FormsModule,
        InputTextModule
    ],
    standalone: true,
    template: \` <ng-template #planSetupControls>
            <gantt-demo-disclosure label="Plan setup" #planSetup>
                <div class="grid justify-items-start gap-3">
                    <div class="grid gap-1"><span>Calculation</span><gantt-demo-choice label="Calculation" [options]="calculationModes" [value]="calculationMode()" (valueChange)="calculationMode.set($event); planSetup.close(); load()" /></div>
                    <div class="grid gap-1"><span>Plan size</span><gantt-demo-choice label="Plan size" [options]="profileOptions" [(value)]="size" /></div>
                    <gantt-demo-action (press)="planSetup.close(); load()">Reload plan</gantt-demo-action>
                </div>
            </gantt-demo-disclosure>
        </ng-template>
        <div class="grid min-w-0 grid-cols-1 gap-3">
            @if (source(); as binding) {
                <div [class.fixed]="workView()" [class.inset-0]="workView()" [class.z-[100]]="workView()" class="grid min-w-0 grid-cols-1 grid-rows-[minmax(0,1fr)] bg-surface-0 dark:bg-surface-900" [style.height]="workView() ? '100dvh' : null">
                    <p-gantt-root
                        #planRoot
                        scenarioLayout
                        #layout="scenarioLayout"
                        [value]="binding.kind === 'managed' ? binding.model : undefined"
                        [store]="binding.kind === 'supplied' ? binding.store : undefined"
                        [useWorker]="binding.kind === 'supplied' || binding.useWorker"
                        projectId="delivery"
                        [columns]="columns"
                        [rowHeight]="36"
                        [overscan]="overscan()"
                        [expanded]="expanded()"
                        (expandedChange)="expanded.set($event ?? [])"
                        [(projection)]="projection"
                        [direction]="direction()"
                        [timeDirection]="reverse() ? 'reverse' : 'forward'"
                        [baselineIds]="showBaselines() ? baselines : []"
                        [(selection)]="selection"
                        [showDefaultDiagnostics]="false"
                        [style.height]="workView() ? '100%' : 'auto'"
                        style="position: relative"
                        (commit)="acceptCommit($event)"
                        [text]="gestureText"
                        (taskDragStart)="gestureRefusal.set('')"
                        (taskResizeStart)="gestureRefusal.set('')"
                        (taskDragStop)="gestureStopped($event)"
                        (taskResizeStop)="gestureStopped($event)"
                        (operationError)="showGestureRefusal($event)"
                    >
                        <p-gantt-toolbar label="Large plan">
                            <gantt-demo-plan-toolbar [workflow]="true">
                                <gantt-demo-workflow-scale workflowContext [(scale)]="layout.scale" />
                                <gantt-demo-disclosure workflowContext label="View options">
                                    <div class="grid gap-3">
                                        <gantt-demo-check label="RTL layout" [checked]="direction() === 'rtl'" (checkedChange)="direction.set($event ? 'rtl' : 'ltr')" />
                                        <gantt-demo-check label="Reverse time" [(checked)]="reverse" />
                                        <gantt-demo-check label="Baselines" [(checked)]="showBaselines" />
                                        <div class="grid gap-1">
                                            <span>Overscan</span
                                            ><gantt-demo-choice
                                                label="Overscan"
                                                [segmented]="true"
                                                [options]="overscanOptions"
                                                [value]="overscan().rows === 0 ? 'zero' : 'default'"
                                                (valueChange)="overscan.set($event === 'zero' ? { rows: 0, columns: 0, timeCells: 0 } : {})"
                                            />
                                        </div>
                                    </div>
                                </gantt-demo-disclosure>
                                <gantt-demo-action workflowContext [appearance]="workView() ? 'primary' : 'outlined'" [selected]="workView()" (press)="workView.set(!workView())">Work view</gantt-demo-action>
                                <form workflowContext class="flex max-w-full flex-wrap items-center gap-1.5" role="search" aria-label="Plan tasks" (submit)="$event.preventDefault(); find()">
                                    <input pInputText pSize="small" class="w-40 min-w-0 max-w-full" aria-label="Find task" placeholder="Find task" [ngModel]="search()" (ngModelChange)="search.set($event)" [ngModelOptions]="{ standalone: true }" />
                                    <gantt-demo-action type="submit" appearance="primary" [disabled]="calculationPending()">Reveal</gantt-demo-action>
                                </form>
                                @let actions = store() ? root()?.getActions() : undefined;
                                @let selected = selection()[0];
                                <gantt-demo-action workflowActions [disabled]="!actions?.getAvailability('undo').enabled" (press)="actions?.undo()">Undo</gantt-demo-action>
                                <gantt-demo-action workflowActions [disabled]="!actions?.getAvailability('redo').enabled" (press)="actions?.redo()">Redo</gantt-demo-action>
                                <gantt-demo-action workflowActions label="Edit selected" [disabled]="!selected || calculationPending() || !actions?.getAvailability('edit').enabled" (press)="selected && actions?.edit(selected)"
                                    >Edit</gantt-demo-action
                                >
                                <ng-container ngProjectAs="[workflowActions]" [ngTemplateOutlet]="planSetupControls" />
                            </gantt-demo-plan-toolbar>
                        </p-gantt-toolbar>
                        <p-gantt-workspace style="min-height: 20rem" [style.flex]="workView() ? '1 1 20rem' : '0 0 32rem'"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="120" /></p-gantt-workspace>

                        <ng-container *pGanttCellDef="'name'; let cell">
                            <span class="large-plan-name flex min-w-0 items-center gap-2">
                                <span class="truncate">{{ cell.task.name }}</span>
                                @if (cell.task.mode === 'manual') {
                                    <span class="large-plan-manual shrink-0 rounded-sm border px-1.5 text-xs" title="Manually scheduled">Manual<span class="sr-only"> schedule</span></span>
                                }
                            </span>
                        </ng-container>
                        <ng-container *pGanttCellDef="'team'; let cell"
                            ><span>{{ cell.task.data?.['field:team'] }}</span></ng-container
                        >
                        <gantt-demo-editor-dialog #taskDialog>
                            <p-gantt-editor>
                                <ng-container *pGanttEditorDef="let editor">
                                    <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                                        <gantt-task-editor-ui />
                                    </ng-template>
                                </ng-container>
                            </p-gantt-editor>
                        </gantt-demo-editor-dialog>
                        <gantt-demo-status>
                            {{ gestureRefusal() }} {{ message() }} {{ calculationStatus() }}
                            @if (gestureRefusal()) {
                                <span ganttDemoStatusActions><gantt-demo-action appearance="text" (press)="gestureRefusal.set('')">Dismiss</gantt-demo-action></span>
                            }
                            <p-gantt-diagnostics />
                        </gantt-demo-status>
                    </p-gantt-root>
                </div>
            } @else {
                <div class="gantt-workflow-toolbar" role="group" aria-label="Plan calculation"><ng-container [ngTemplateOutlet]="planSetupControls" /></div>
                <gantt-demo-status>{{ message() }} {{ calculationStatus() }}</gantt-demo-status>
            }
        </div>\`,
    styles: \`
        :host ::ng-deep .p-gantt-cell-content:has(> .large-plan-name) {
            max-inline-size: var(--p-gantt-grid-width);
            padding-inline-start: min(calc(0.75rem + var(--p-gantt-indent)), calc(10% + var(--p-gantt-indent)), calc(0.75rem + var(--p-gantt-indent) / 4 + max(0px, var(--p-gantt-grid-width) - 11rem)), 60%);
        }
        .large-plan-manual {
            border-color: var(--p-content-border-color);
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AccessibleLargePlanDemo extends AccessibleLargePlan {
    readonly profileOptions = this.profiles.map(({ label, tasks }) => ({ label, value: tasks }));
    readonly gestureRefusal = signal('');
    private readonly reportedRefusal = new WeakSet<GanttDiagnostic>();
    private refusalStop?: GanttTaskGestureEvent;
    readonly gestureText: GanttTextOverrides = {
        formatDiagnostic: (item) => {
            if (this.reportedRefusal.has(item)) return '';

            if (item.code === 'invalid-input' && item.path === '$.dates' && item.message === 'The task finish cannot precede its start.') return dateOrderMessage;

            if (item.code === 'manual-availability' || (item.code === 'constraint-conflict' && item.message === 'A fixed endpoint lies outside its permitted working intervals.')) return 'The task has a fixed start or finish outside working hours.';

            if (item.code === 'manual-duration-mismatch') return 'The task keeps its entered start and finish. The duration calculated from those dates differs from the entered duration.';

            return item.message;
        }
    };

    override load(): void {
        this.gestureRefusal.set('');
        super.load();
    }

    override acceptCommit(commit: GanttCommit): void {
        this.gestureRefusal.set('');
        super.acceptCommit(commit);
    }

    gestureStopped(event: GanttTaskGestureEvent): void {
        if (!event.cancelled || event.jsEvent.type !== 'pointerup') return;

        this.refusalStop = event;
        queueMicrotask(() => {
            if (this.refusalStop === event) this.refusalStop = undefined;
        });
    }

    showGestureRefusal(diagnostics: readonly GanttDiagnostic[]): void {
        if (!this.refusalStop) return;

        this.refusalStop = undefined;
        for (const item of diagnostics) this.reportedRefusal.add(item);

        const [issue] = diagnostics;

        if (diagnostics.length === 1 && issue.code === 'constraint-conflict' && issue.path === '$.duration' && issue.message === 'The resized edge does not change the task duration in its calendar.') return;

        let message = 'This change couldn’t be made.';

        if (diagnostics.some(({ code, path }) => code === 'invalid-input' && path === '$.dates')) message = dateOrderMessage;
        else if (diagnostics.some(({ code }) => code === 'actuals-conflict')) message = 'This change would overlap recorded work.';
        else if (diagnostics.some(({ code }) => code === 'stale-revision')) message = 'The schedule changed. Try again.';
        else if (diagnostics.some(({ code }) => code === 'constraint-conflict' || code === 'manual-availability')) message = "This change doesn't fit the task's schedule.";

        this.gestureRefusal.set(message);
    }
}

const dateOrderMessage = 'The start must stay before the finish.';`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
