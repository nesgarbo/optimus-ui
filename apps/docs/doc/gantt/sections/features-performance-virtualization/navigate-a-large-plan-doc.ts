import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { VirtualizationDemo } from '../../demos/features-performance-virtualization-virtualization-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_e7cdcf, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32 } from '../features-d2-listings';

@Component({
    selector: 'gantt-features-performance-virtualization-navigate-a-large-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, VirtualizationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This plan contains 2,000 deliveries across a year. The first six share a date, with different shift lengths. Select <strong>Reveal delivery 1501</strong> to jump to a task outside the mounted row and date ranges. Scroll either pane to
                move both row windows. The grid and timeline keep separate horizontal scroll positions.
            </p>
        </app-docsectiontext>
        <div class="card">
            <virtualization-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">VirtualizationDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                Select <strong>Reveal delivery 1501</strong> to mount and focus that task. <strong>Select all</strong> selects the complete project while the viewport keeps a bounded set of rows. <strong>RTL</strong> mirrors the layout, and
                <strong>Reverse time</strong> changes the displayed chronology without changing task dates.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceVirtualizationNavigateALargePlanDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ButtonModule } from '@openng/optimus-ui/button';
import { GanttRoot, createGanttModel, type GanttColumn, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';

const instant = (day: number, hour: number) => new Date(Date.UTC(2026, 0, 1 + day, hour)).toISOString();
const shifts = [
    { start: 8, finish: 12 },
    { start: 12, finish: 17 },
    { start: 8, finish: 16 },
    { start: 9, finish: 15 }
];
const created = createGanttModel({
    id: 'large-plan',
    projects: [{ id: 'delivery', name: 'Delivery portfolio', anchor: instant(0, 8), zone: 'UTC' }],
    tasks: Array.from({ length: 2000 }, (_, index) => {
        const day = Math.floor((index * 365) / 2000);
        const { start, finish } = shifts[index % shifts.length];

        return {
            id: \`task-\${index}\`,
            name: \`Delivery \${String(index + 1).padStart(4, '0')}\`,
            mode: 'manual',
            start: instant(day, start),
            finish: instant(day, finish),
            duration: { value: finish - start, unit: 'hour', basis: 'elapsed' },
            wbs: \`\${1 + Math.floor(index / 100)}.\${1 + (index % 100)}\`
        };
    }),
    dependencies: [
        {
            id: 'first-handoff',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'task-0' },
            to: { projectId: 'delivery', taskId: 'task-1' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'first-last',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'task-0' },
            to: { projectId: 'delivery', taskId: 'task-1999' },
            type: 'SS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('\\n'));

const model = created.value;

@Component({
    selector: 'virtualization-demo',
    imports: [GanttDemoStatus, FormsModule, ToggleSwitch, SelectButton, GanttDemoControls, GanttDemoScale, ScenarioLayout, GanttModule, ButtonModule],
    standalone: true,
    template: \` <gantt-demo-controls label="Plan controls"
            ><gantt-demo-scale [(scale)]="layout.scale" />
            <p-button severity="secondary" label="Reveal delivery 1501" (onClick)="reveal()" [outlined]="true" />
            <p-button label="Select all" severity="secondary" (onClick)="selectAll()" [outlined]="true" />
            <label><p-toggleswitch ariaLabel="RTL layout" [ngModel]="direction() === 'rtl'" (ngModelChange)="direction.set($event ? 'rtl' : 'ltr')" />RTL</label>
            <label><p-toggleswitch ariaLabel="Reverse time" [ngModel]="chronology() === 'reverse'" (ngModelChange)="chronology.set($event ? 'reverse' : 'forward')" />Reverse time</label>
            <label
                >Overscan<p-selectbutton
                    ariaLabel="Overscan"
                    [options]="['default', 'zero']"
                    [allowEmpty]="false"
                    [ngModel]="overscan().rows === 0 ? 'zero' : 'default'"
                    (ngModelChange)="overscan.set($event === 'zero' ? { rows: 0, timeCells: 0, columns: 0 } : {})"
            /></label>
        </gantt-demo-controls>
        <p-gantt-root
            scenarioLayout
            #layout="scenarioLayout"
            [value]="model"
            projectId="delivery"
            [columns]="columns"
            selectionMode="multiple"
            [(selection)]="selection"
            [rowHeight]="rowHeight"
            [direction]="direction()"
            [timeDirection]="chronology()"
            [overscan]="overscan()"
            style="height: auto"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-workspace style="height: 32rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="128" /></p-gantt-workspace>
            <gantt-demo-status>
                {{ selection().length }} of {{ model.tasks.length }} tasks selected. Every tenth row is 52 px tall. The other rows are 36 px.
                <p-gantt-diagnostics />
            </gantt-demo-status>
        </p-gantt-root>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class VirtualizationDemo {
    readonly model = model;
    readonly selection = signal<readonly GanttTaskRef[]>([]);
    readonly root = viewChild.required(GanttRoot);
    readonly direction = signal<'ltr' | 'rtl'>('ltr');
    readonly chronology = signal<'forward' | 'reverse'>('forward');
    readonly overscan = signal<{ rows?: number; timeCells?: number; columns?: number }>({});
    readonly rowHeight = (task: { id: string }) => (Number(task.id.split('-')[1]) % 10 === 0 ? 52 : 36);
    readonly columns: readonly GanttColumn[] = [
        { id: 'name', header: 'Delivery', width: 220, locked: true, value: { kind: 'builtin', field: 'name' } },
        { id: 'wbs', header: 'WBS', width: 100, value: { kind: 'builtin', field: 'wbs' } },
        { id: 'start', header: 'Start', width: 160, value: { kind: 'builtin', field: 'start' } },
        { id: 'finish', header: 'Finish', width: 160, value: { kind: 'builtin', field: 'finish' } },
        { id: 'duration', header: 'Duration', width: 140, value: { kind: 'builtin', field: 'duration' } },
        { id: 'work', header: 'Work', width: 140, value: { kind: 'builtin', field: 'work' } },
        { id: 'completion', header: 'Completion', width: 140, value: { kind: 'builtin', field: 'physicalCompletion' } },
        { id: 'resources', header: 'Resources', width: 180, value: { kind: 'builtin', field: 'resources' } }
    ];
    reveal(): void {
        this.root().getActions().reveal({ projectId: 'delivery', taskId: 'task-1500' });
    }
    selectAll(): void {
        this.root()
            .getActions()
            .select(
                this.root()
                    .getSnapshot()
                    .model.tasks.map((task) => ({ projectId: task.projectId, taskId: task.id }))
            );
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
