import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ShiftResourcePlanningDemo } from '../../demos/examples-shift-resource-planning-shift-resource-planning-demo';
import {
    L_CapacityWindow_314fc5,
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDialog_b5c412,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-shift-resource-planning-shift-resource-planning-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ShiftResourcePlanningDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <shift-resource-planning-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">ShiftResourcePlanningDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesShiftResourcePlanningShiftResourcePlanningDoc {
    readonly demoMain: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoDialog } from '@/doc/gantt/shared/GanttDemoDialog';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoAction, GanttDemoChoice, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { capacityWindow } from '@/doc/gantt/shared/CapacityWindow';
import { ShiftCalendarPlan, shiftPlanBody, shiftPlanRoot } from '@/doc/gantt/shared/ShiftCalendarPlan';

const shiftScenarioTemplate = \`
    \${shiftPlanRoot}
        <div class="shift-capacity">
            <div class="shift-capacity__context">
                <strong>Berlin crew</strong>
                <span>24–25 Oct · 22:00–06:00 Berlin</span>
            </div>
            <div class="shift-capacity__load" role="status" tabindex="0" [title]="capacitySummary()">
                @if (shiftLoad(); as load) {
                    <span class="shift-capacity__meter" [class.is-overbooked]="load.overbooked" aria-hidden="true">
                        <span [style.inline-size.%]="load.bookedShare"></span>
                        <i [style.inset-inline-start.%]="load.capacityShare"></i>
                    </span>
                    <span class="shift-capacity__text"><strong>{{ load.booked | number: '1.0-2' }} h</strong> booked / <strong>{{ load.capacity | number: '1.0-2' }} h</strong> capacity</span>
                    <strong class="shift-capacity__state" [class.is-overbooked]="load.overbooked">{{ load.overbooked ? 'Overbooked' : 'Within capacity' }}</strong>
                } @else {
                    {{ capacityStatus() }}
                }
            </div>
            <gantt-demo-action appearance="primary" [disabled]="!shiftLoad()?.tasks.length" (press)="showContributingWork()">Show contributing tasks</gantt-demo-action>
        </div>
        <p-gantt-toolbar label="Shift calendar and load">
            <gantt-demo-plan-toolbar [workflow]="true">
                <gantt-demo-workflow-scale workflowContext [(scale)]="layout.scale" />
                <gantt-demo-disclosure workflowContext label="Resource load">
                    <ng-template #panelContent>
                        <div class="grid w-[28rem] max-w-full min-w-0 gap-3">
                            <gantt-demo-choice label="Load interval" [segmented]="true" [options]="loadIntervals" [(value)]="bucket" />
                            <p-gantt-root [store]="store" projectId="delivery" [(selection)]="selection" [showDefaultDiagnostics]="false">
                                <p-gantt-histogram zone="Europe/Berlin" [range]="range" [bucket]="bucket()" />
                            </p-gantt-root>
                        </div>
                    </ng-template>
                </gantt-demo-disclosure>
                <gantt-demo-dialog workflowActions #resources [workflow]="true" label="Manage resources" [fixedSize]="true">
                    <ng-template #dialogContent>
                        <p-gantt-root class="flex-1" [store]="store" projectId="delivery" [showDefaultDiagnostics]="false">
                            <gantt-resource-editor-ui [resource]="resource()" />
                        </p-gantt-root>
                    </ng-template>
                </gantt-demo-dialog>
                <gantt-demo-disclosure workflowActions label="Calendar actions">
                    <div class="gantt-workflow-group">
                        <gantt-demo-action (press)="closeCalendar()">Close working calendar</gantt-demo-action>
                        <gantt-demo-action (press)="restoreCalendar()">Restore calendar</gantt-demo-action>
                        <gantt-demo-action (press)="protectActuals()">Try ordinary actuals overwrite</gantt-demo-action>
                    </div>
                </gantt-demo-disclosure>
                <gantt-demo-disclosure workflowActions label="Diagnostics">
                    <ng-template #panelContent>
                        <gantt-conflict-ui [diagnostics]="diagnostics()" />
                        @let entries = supplementalDiagnostics();
                        <div class="shift-diagnostics" role="region" aria-label="Plan diagnostics" [attr.tabindex]="entries.length ? 0 : null">
                            <div role="status">
                                @if (entries.length) {
                                    <ul class="gantt-demo-status-more-list" role="list">
                                        @for (entry of entries; track entry.key) {
                                            <li [class.gantt-demo-status-more-urgent]="entry.urgent">{{ entry.text }}</li>
                                        }
                                    </ul>
                                }
                            </div>
                        </div>
                    </ng-template>
                </gantt-demo-disclosure>
                <gantt-toolbar-ui [commandIds]="['undo', 'redo', 'edit', 'view']" />
            </gantt-demo-plan-toolbar>
        </p-gantt-toolbar>
        \${shiftPlanBody}
\`;

@Component({
    selector: 'shift-resource-planning-demo',
    imports: [
        DecimalPipe,
        GanttDemoPlanToolbar,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoDialog,
        GanttDemoDisclosure,
        GanttDemoAction,
        GanttDemoChoice,
        GanttDemoStatus,
        GanttDemoWorkflowScale,
        ScenarioLayout,
        GanttModule,
        GanttUIModule
    ],
    standalone: true,
    template: shiftScenarioTemplate,
    styles: \`
        .shift-capacity,
        .shift-capacity__load {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }
        .shift-capacity {
            justify-content: space-between;
            gap: 0.5rem 1rem;
            padding: 0.75rem;
            border-block-end: 1px solid var(--p-content-border-color);
            font-size: 0.875rem;
        }
        .shift-capacity__context {
            display: grid;
            gap: 0.25rem;
        }
        .shift-capacity__context span,
        .shift-capacity__load {
            color: var(--p-text-muted-color);
            font-size: 0.8125rem;
            font-variant-numeric: tabular-nums;
        }
        .shift-capacity__load {
            flex: 1 1 17rem;
            flex-wrap: nowrap;
            min-inline-size: 0;
            block-size: 3.25rem;
            overflow: hidden;
            white-space: nowrap;
        }
        .shift-capacity__text {
            min-inline-size: 0;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .shift-capacity__state {
            flex: none;
        }
        .shift-capacity__load strong {
            color: var(--p-text-color);
        }
        .shift-capacity__state.is-overbooked {
            color: light-dark(var(--p-orange-800), var(--p-orange-300));
        }
        .shift-capacity__meter {
            position: relative;
            display: inline-flex;
            flex: none;
            inline-size: 2.5rem;
            block-size: 0.5rem;
            background: var(--p-content-hover-background);
        }
        .shift-capacity__meter span {
            background: var(--p-primary-color);
        }
        .shift-capacity__meter.is-overbooked span {
            background: light-dark(var(--p-orange-700), var(--p-orange-400));
        }
        .shift-capacity__meter i {
            position: absolute;
            inset-block: -0.125rem;
            border-inline-start: 1px solid var(--p-text-color);
        }
        .shift-diagnostics {
            block-size: 6rem;
            overflow: auto;
            overscroll-behavior: contain;
        }
        .shift-diagnostics .gantt-demo-status-more-list {
            max-block-size: none;
            overflow: visible;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShiftResourcePlanningDemo extends ShiftCalendarPlan {
    override readonly message = signal('');
    private readonly status = viewChild.required(GanttDemoStatus);
    private readonly snapshot = signal(this.store.getSnapshot());
    private readonly clearedConflictMessages = signal<ReadonlySet<string>>(new Set());
    protected readonly supplementalDiagnostics = computed(() => {
        const active = new Set(this.diagnostics().map(({ message }) => message));
        const cleared = this.clearedConflictMessages();
        const accepted = new Set(this.snapshot().diagnostics.map(({ message }) => message));

        return this.status()
            .diagnosticEntries()
            .filter(({ text }) => !active.has(text) && (!cleared.has(text) || accepted.has(text)));
    });
    protected readonly shiftLoad = computed(() => capacityWindow(this.snapshot(), 'Europe/Berlin', { start: '2026-10-24T20:00:00Z', end: '2026-10-25T05:00:00Z' }, { scope: 'document', resourceId: 'crew' }));
    protected readonly capacityStatus = computed(() => (this.snapshot().status === 'pending' ? 'Calculating shift load…' : 'Shift load unavailable'));
    private readonly hours = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
    protected readonly capacitySummary = computed(() => {
        const load = this.shiftLoad();
        const hours = (value: number) => this.hours.format(value);

        return load ? \`\${hours(load.booked)} h booked / \${hours(load.capacity)} h capacity · \${load.overbooked ? 'Overbooked' : 'Within capacity'}\` : this.capacityStatus();
    });

    constructor() {
        super();
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
    }

    override async restoreCalendar(): Promise<void> {
        const conflicts = this.diagnostics();

        await super.restoreCalendar();

        if (conflicts.length && !this.diagnostics().length) this.clearedConflictMessages.set(new Set(conflicts.map(({ message }) => message)));
    }

    protected showContributingWork(): void {
        const tasks = this.shiftLoad()?.tasks;

        if (!tasks?.length) return;

        const actions = this.root().getActions();

        actions.select(tasks);
        actions.reveal(tasks[0]);
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoDialog.ts', code: { typescript: L_GanttDemoDialog_b5c412 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'CapacityWindow.ts', code: { typescript: L_CapacityWindow_314fc5 } }
    ];
}
