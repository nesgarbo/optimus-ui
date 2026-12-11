import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { LargePlanFeaturesDemo } from '../../demos/features-performance-worker-large-plan-features-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_a7b94a,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_e7cdcf,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d2-listings';

@Component({
    selector: 'gantt-features-performance-worker-cancel-calculation-and-dispose-the-store-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, LargePlanFeaturesDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>If the application owns cancellation, pass its <i>AbortSignal</i> to <i>store.calculate(&#123; signal &#125;)</i>. A stale result cannot replace a newer accepted Store revision.</p>
            <p>
                When closing a plan, detach any roots that consume the Store, then call the returned <i>dispose()</i> method. It disposes the Store and executor and terminates the Worker. The executor releases its pending requests and listeners. The
                application owns the Worker's lifetime.
            </p>
        </app-docsectiontext>
        <div class="card">
            <large-plan-features-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">LargePlanFeaturesDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                Choose <strong>Supplied Store</strong> to try the application-owned Worker, or choose a managed mode to use the same plan with root-owned calculation. When copying the example, keep <strong>GanttSuppliedWorker.ts</strong> in the
                <i>gantt-demo</i> folder shown in the source tabs so the relative Worker URL resolves. See <a [routerLink]="'/gantt/reference/performance'" class="doc-link">Performance</a> for measurement boundaries.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceWorkerCancelCalculationAndDisposeTheStoreDoc {
    readonly demoMain: Code = {
        typescript: `import { NgTemplateOutlet } from '@angular/common';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoAction, GanttDemoCheck, GanttDemoChoice, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttTaskEditorUI } from '@openng/optimus-ui/gantt';
import { AccessibleLargePlan } from '@/doc/gantt/shared/AccessibleLargePlan';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

@Component({
    selector: 'large-plan-features-demo',
    imports: [
        NgTemplateOutlet,
        GanttDemoDisclosure,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoStatus,
        GanttDemoPlanToolbar,
        GanttDemoControls,
        GanttDemoAction,
        GanttDemoCheck,
        GanttDemoChoice,
        GanttDemoWorkflowScale,
        ScenarioLayout,
        GanttModule,
        GanttTaskEditorUI,
        FormsModule,
        ButtonModule,
        InputTextModule,
        SelectModule
    ],
    standalone: true,
    template: \` <ng-template #planSetupControls>
            <gantt-demo-disclosure label="Plan setup" #planSetup>
                <div class="flex flex-wrap items-end gap-3">
                    <label class="grid gap-1"
                        >Calculation<p-select
                            appendTo="body"
                            ariaLabel="Calculation"
                            [options]="calculationModes"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="calculationMode()"
                            (ngModelChange)="calculationMode.set($event); reloadAfterCalculationChange(planSetup)"
                    /></label>
                    <label class="grid gap-1">Plan size<p-select appendTo="body" ariaLabel="Plan size" [options]="profiles" optionLabel="label" optionValue="tasks" [ngModel]="size()" (ngModelChange)="size.set($event)" /></label>
                    <button pButton severity="secondary" type="button" (click)="planSetup.close(); load()" [outlined]="true">Reload plan</button>
                </div>
            </gantt-demo-disclosure>
        </ng-template>
        <div class="grid min-w-0 grid-cols-1 gap-3">
            @if (source(); as binding) {
                <div [class.fixed]="workView()" [class.inset-0]="workView()" [class.z-[100]]="workView()" [style.height]="workView() ? '100dvh' : null" class="grid min-w-0 grid-cols-1 grid-rows-[minmax(0,1fr)] bg-surface-0 dark:bg-surface-900">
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
                        <gantt-demo-editor-dialog #taskDialog>
                            <p-gantt-editor>
                                <ng-container *pGanttEditorDef="let editor">
                                    <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                                        <gantt-task-editor-ui />
                                    </ng-template>
                                </ng-container>
                            </p-gantt-editor>
                        </gantt-demo-editor-dialog>
                        <gantt-demo-status>{{ message() }} {{ calculationStatus() }}<p-gantt-diagnostics /></gantt-demo-status>
                    </p-gantt-root>
                </div>
            } @else {
                <gantt-demo-controls label="Plan calculation"><ng-container [ngTemplateOutlet]="planSetupControls" /></gantt-demo-controls>
                <gantt-demo-status>{{ message() }} {{ calculationStatus() }}</gantt-demo-status>
            }
        </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LargePlanFeaturesDemo extends AccessibleLargePlan {
    protected reloadAfterCalculationChange(setup: GanttDemoDisclosure): void {
        queueMicrotask(() => {
            setup.close();
            this.load();
        });
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
