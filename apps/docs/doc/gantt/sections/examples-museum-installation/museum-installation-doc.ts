import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { MuseumInstallationDemo } from '../../demos/examples-museum-installation-museum-installation-demo';
import { L_GanttScenarioLayout_1e0d32 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-museum-installation-museum-installation-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, MuseumInstallationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <museum-installation-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">MuseumInstallationDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesMuseumInstallationMuseumInstallationDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { GanttColumn, GanttTaskInput, GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleDay, scheduleWindow, selectedTaskName, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'gallery';
const credits = new Map([
    ['prepare', { initials: 'ML', name: 'Mina Levin', role: 'Preparators', object: 'West gallery' }],
    ['mount', { initials: 'SA', name: 'Sofia Aras', role: 'Art handling', object: 'Works on paper' }],
    ['lighting', { initials: 'JP', name: 'Jules Park', role: 'Lighting', object: 'Track fixtures' }],
    ['inspection', { initials: 'RO', name: 'Rory Okafor', role: 'Registrar', object: 'Public access' }]
]);
const checkpoints = new Map([
    ['prepare', 'Check plinth placement and clear the handling route'],
    ['mount', 'Match frame labels to the registrar’s object list'],
    ['lighting', 'Record light levels at the works on paper'],
    ['inspection', 'Sign off the gallery before public access']
]);
const inspection = { projectId, taskId: 'inspection' };
const phases = new Map([
    ['2026-11-16', 'Prep'],
    ['2026-11-17', 'Hang'],
    ['2026-11-18', 'Light'],
    ['2026-11-19', 'Inspect']
]);
const model = productModel(projectId, 'West gallery installation', novemberDate(16), {
    customFields: [{ id: 'discipline', namespace: 'exhibit', name: 'discipline', owner: 'task', valueType: 'text', required: false }],
    tasks: (
        [
            { id: 'west', name: 'West gallery', kind: 'summary' },
            { id: 'prepare', name: 'Prep gallery', parentId: 'west', duration: { value: 16, unit: 'hour' }, completion: { physical: '1' } },
            { id: 'mount', name: 'Mount works', parentId: 'west', duration: { value: 16, unit: 'hour' }, constraint: { kind: 'start-not-before', at: novemberDate(17) }, completion: { physical: '0.5' } },
            { id: 'lighting', name: 'Focus lights', parentId: 'west', duration: { value: 8, unit: 'hour' }, constraint: { kind: 'start-not-before', at: novemberDate(18) } },
            { id: 'inspection', name: 'Safety inspection', parentId: 'west', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'must-start', at: novemberDate(19, 10) } }
        ] satisfies GanttTaskInput[]
    ).map((task) => {
        const credit = credits.get(task.id);

        return credit ? { ...task, data: { 'exhibit:discipline': credit.role } } : task;
    })
});

@Component({
    selector: 'museum-installation-demo',
    imports: [FormsModule, AvatarModule, ButtonDirective, ToggleSwitch, Toolbar, GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root
            class="product-plan"
            scenarioLayout
            [value]="model"
            [useWorker]="false"
            [projectId]="projectId"
            [columns]="columns"
            [(selection)]="selection"
            [expanded]="expanded"
            [text]="text"
            [rowHeight]="54"
            [readOnly]="true"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar label="Installation plan controls">
                <p-toolbar *pGanttToolbarDef="let toolbar">
                    <ng-template #start>
                        <div class="toolbar-actions">
                            <label class="toolbar-switch"><p-toggleswitch size="small" ariaLabel="Object checklist" [ngModel]="showChecklist()" (ngModelChange)="showChecklist.set($event)" />Object checklist</label>
                            <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="toolbar.actions.select([inspection]); toolbar.actions.reveal(inspection)">Find inspection</button>
                        </div>
                    </ng-template>
                    <ng-template #end>
                        <span class="toolbar-note block h-5 w-48 max-w-full truncate text-end" aria-live="polite"
                            >Selected <strong>{{ selectedTaskName(toolbar) ?? 'None' }}</strong></span
                        >
                    </ng-template>
                </p-toolbar>
            </p-gantt-toolbar>
            <span class="row-detail" *pGanttCellDef="'task'; let cell">
                <strong>{{ cell.task.name }}</strong>
                @if (credit(cell.task.id); as item) {
                    <small>{{ item.object }}</small>
                }
            </span>
            <span class="work-name discipline-name" *pGanttCellDef="'discipline'; let cell" [title]="cell.value">{{ cell.value }}</span>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    <span class="phase-band" [class.featured]="phase(range.start) === 'Inspect'">
                        <time class="phase-date" [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start)">{{ day(range.start) }}</time>
                        @if (phase(range.start); as phaseName) {
                            <strong>{{ phaseName }}</strong>
                        }
                    </span>
                }
            </ng-container>
            <span class="bar-art crew-pill" aria-hidden="true" *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
                @if (credit(bar.task.id); as item) {
                    <span class="bar-caption">
                        @if (showChecklist()) {
                            @if (bar.layout.width >= 86) {
                                <span class="row-detail">
                                    <strong>{{ item.object }}</strong>
                                    <small>{{ checkpoint(bar.task.id) }}</small>
                                </span>
                            } @else {
                                <span class="crew-dot"></span>
                            }
                        } @else {
                            <p-avatar [label]="item.initials" shape="circle" />
                            @if (bar.layout.width >= 96) {
                                <span class="row-detail">
                                    <strong>{{ item.name }}</strong>
                                    <small>{{ item.role }}</small>
                                </span>
                            }
                        }
                    </span>
                }
            </span>
            <span class="phase-caption" *pGanttTaskbarDef="'summary'">{{ summaryCaption }}</span>
            <ng-template pGanttTaskbarDef="milestone"></ng-template>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (credit(tooltip.task.id); as item) {
                    <span>{{ item.object }} · {{ item.name }} ({{ item.role }})</span>
                }
                @if (completion.get(tooltip.task.id); as progress) {
                    <span>{{ progress }}</span>
                }
                <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                <span class="tooltip-foot">{{ checkpoint(tooltip.task.id) ?? 'Registrar Rory Okafor clears the installed gallery for visitors.' }}</span>
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Installation tasks" />
                <p-gantt-timeline label="Installation timeline" [cellWidth]="95" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .discipline-name {
                font-weight: 400;
            }
            .crew-pill {
                padding-inline: min(0.5rem, 12%);
                border: 1px solid var(--p-primary-color, var(--primary-color));
                border-radius: 999px;
                background: color-mix(in srgb, var(--p-primary-color, var(--primary-color)) 14%, var(--scenario-surface));
                color: var(--scenario-ink);
            }
            .crew-dot {
                inline-size: 0.45rem;
                block-size: 0.45rem;
                border-radius: 50%;
                background: currentColor;
            }
            p-avatar {
                --p-avatar-width: 1.375rem;
                --p-avatar-height: 1.375rem;
                --p-avatar-font-size: 0.625rem;
                --p-avatar-background: var(--p-primary-color, var(--primary-color));
                --p-avatar-color: var(--p-primary-contrast-color, var(--scenario-ink));
                flex: none;
            }
            @media (forced-colors: active) {
                .crew-dot {
                    border: 1px solid CanvasText;
                }
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MuseumInstallationDemo {
    readonly model = model;
    readonly projectId = projectId;
    readonly showChecklist = signal(false);
    readonly inspection = inspection;
    readonly expanded = [{ projectId, taskId: 'west' }];
    readonly selection = signal<readonly GanttTaskRef[]>([{ projectId, taskId: 'mount' }]);
    readonly columns: readonly GanttColumn[] = [
        { id: 'task', header: 'Object / work', width: 194, value: { kind: 'builtin', field: 'name' } },
        { id: 'discipline', header: 'Discipline', width: 113, value: { kind: 'custom', fieldId: 'discipline' } }
    ];
    readonly day = scheduleDay;
    readonly window = scheduleWindow;
    readonly selectedTaskName = selectedTaskName;
    readonly checkpoint = (id: string) => checkpoints.get(id);
    readonly dateLabel = scheduleDateLabel;
    readonly phase = (start: string) => phases.get(start.slice(0, 10));
    readonly credit = (id: string) => credits.get(id);
    readonly summaryCaption = '3 crews';
    readonly completion = new Map<string, string>();
    readonly text = taskText(
        (id) => {
            const item = credits.get(id);

            return item && \`\${item.name}, \${item.role}, \${item.object}\`;
        },
        { summary: \`Installation phase. \${this.summaryCaption}\`, milestone: 'Registrar checkpoint' },
        this.completion
    );
}`
    };
    readonly files: { name: string; code: Code }[] = [{ name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }];
}
