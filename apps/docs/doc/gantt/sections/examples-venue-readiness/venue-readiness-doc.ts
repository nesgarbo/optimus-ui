import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { VenueReadinessDemo } from '../../demos/examples-venue-readiness-venue-readiness-demo';
import { L_GanttScenarioLayout_1e0d32 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-venue-readiness-venue-readiness-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, VenueReadinessDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <venue-readiness-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">VenueReadinessDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesVenueReadinessVenueReadinessDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Tag } from '@openng/optimus-ui/tag';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import { Check } from '@primeicons/angular/check';
import { Clock } from '@primeicons/angular/clock';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { GanttColumn, GanttProjection, GanttTaskInput } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleDay, scheduleWindow, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'venue';
const readiness = {
    cleared: { label: 'Cleared', severity: 'success' },
    review: { label: 'In review', severity: 'warn' },
    blocked: { label: 'Blocked', severity: 'danger' }
} as const;

type Readiness = keyof typeof readiness;

const checks = [
    { id: 'dock', name: 'Verify load-in', area: 'Loading dock', lead: 'Site ops', readiness: 'cleared', day: 16, hours: 24 },
    { id: 'power', name: 'Test shore power', area: 'Service yard', lead: 'Electrical', readiness: 'review', day: 17, hours: 19 },
    { id: 'rigging', name: 'Inspect rig points', area: 'Main stage', lead: 'Rigging', readiness: 'blocked', day: 18, hours: 18 },
    { id: 'egress', name: 'Walk exit routes', area: 'Lobby', lead: 'Fire marshal', readiness: 'cleared', day: 19, hours: 8 },
    { id: 'radio', name: 'Test crew radios', area: 'Backstage', lead: 'Comms', readiness: 'review', day: 19, hours: 14 },
    { id: 'doors', name: 'Doors clearance', area: 'Front of house', lead: 'Duty manager', readiness: 'blocked', day: 20, hours: 0 }
] satisfies readonly { id: string; name: string; area: string; lead: string; readiness: Readiness; day: number; hours: number }[];
const issues: Partial<Record<string, string>> = {
    dock: 'The loading route is cleared for deliveries.',
    power: 'Electrical needs to confirm the load test.',
    rigging: 'Hold doors until Rigging signs off the main-stage points.',
    egress: 'The fire marshal has cleared the lobby exits.',
    radio: 'Comms needs to confirm backstage coverage.',
    doors: 'The duty manager signs after all safety checks clear.'
};
const inspections = checks.filter(({ hours }) => hours > 0);
const clearedCount = inspections.filter(({ readiness }) => readiness === 'cleared').length;
const signOff = new Map(checks.map((check) => [check.id, check]));
const phases = new Map([
    ['2026-11-16', 'Load-in'],
    ['2026-11-17', 'Power'],
    ['2026-11-18', 'Rigging'],
    ['2026-11-19', 'Exits'],
    ['2026-11-20', 'Doors']
]);

const model = productModel(projectId, 'Venue readiness', novemberDate(16), {
    customFields: [
        { id: 'readiness', namespace: 'venue', name: 'readiness', owner: 'task', valueType: 'text', required: false },
        { id: 'area', namespace: 'venue', name: 'area', owner: 'task', valueType: 'text', required: true }
    ],
    tasks: [
        { id: 'safety', name: 'Pre-opening checks', kind: 'summary', data: { 'venue:area': 'All areas' } },
        ...checks.map(({ id, name, area, readiness, hours, day }): GanttTaskInput => ({
            parentId: 'safety',
            id,
            name,
            kind: hours ? 'task' : 'milestone',
            duration: { value: hours, unit: 'hour' },
            constraint: { kind: hours ? 'start-not-before' : 'must-start', at: novemberDate(day) },
            data: { 'venue:area': area, 'venue:readiness': readiness }
        }))
    ]
});

@Component({
    selector: 'venue-readiness-demo',
    imports: [FormsModule, Tag, ToggleSwitch, Toolbar, Check, Clock, ExclamationTriangle, GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root
            class="product-plan"
            scenarioLayout
            [value]="model"
            [useWorker]="false"
            [projectId]="projectId"
            [columns]="columns"
            [expanded]="expanded"
            [projection]="projection()"
            [text]="text"
            [rowHeight]="45"
            [readOnly]="true"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar label="Venue readiness controls">
                <p-toolbar *pGanttToolbarDef>
                    <ng-template #start>
                        <label class="toolbar-switch"><p-toggleswitch size="small" ariaLabel="Outstanding checks only" [ngModel]="outstandingOnly()" (ngModelChange)="outstandingOnly.set($event)" />Outstanding checks only</label>
                    </ng-template>
                    <ng-template #end>
                        <span class="toolbar-note block h-5 w-48 max-w-full truncate" aria-live="polite">{{ outstandingOnly() ? totals.outstanding + ' outstanding checks shown' : totals.cleared + ' of ' + totals.all + ' checks cleared' }}</span>
                    </ng-template>
                </p-toolbar>
            </p-gantt-toolbar>
            <span class="row-detail" *pGanttCellDef="'check'; let cell">
                <strong>{{ cell.task.name }}</strong>
                @if (check(cell.task.id); as item) {
                    <small>{{ item.area }}</small>
                }
            </span>
            <ng-container *pGanttCellDef="'readiness'; let cell">
                @if (cell.task.kind === 'summary') {
                    <span class="signoff-total">{{ totals.cleared }} / {{ totals.all }} cleared</span>
                } @else if (status(cell.value); as item) {
                    <p-tag [value]="item.label" [severity]="item.severity" />
                }
            </ng-container>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    <span class="phase-band" [class.featured]="phase(range.start) === 'Doors'">
                        <time class="phase-date" [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start)">{{ day(range.start) }}</time>
                        @if (phase(range.start); as phaseName) {
                            <strong>{{ phaseName }}</strong>
                        }
                    </span>
                }
            </ng-container>
            <ng-container *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
                @if (check(bar.task.id); as item) {
                    <span class="bar-art signoff-card" [attr.data-readiness]="item.readiness" aria-hidden="true">
                        <span class="bar-caption">
                            @switch (item.readiness) {
                                @case ('cleared') {
                                    <svg data-p-icon="check"></svg>
                                }
                                @case ('review') {
                                    <svg data-p-icon="clock"></svg>
                                }
                                @case ('blocked') {
                                    <svg data-p-icon="exclamation-triangle"></svg>
                                }
                            }
                            @if (bar.layout.width >= 80) {
                                <strong class="card-title">{{ item.lead }}</strong>
                            }
                        </span>
                    </span>
                }
            </ng-container>
            <strong class="phase-caption" *pGanttTaskbarDef="'summary'">{{ summaryCaption }}</strong>
            <span class="phase-caption" *pGanttTaskbarDef="'milestone'">{{ milestoneCaption }}</span>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (check(tooltip.task.id); as item) {
                    <span>{{ item.area }} · {{ item.lead }}</span>
                    <span>{{ status(item.readiness)?.label }}</span>
                    <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                    <span class="tooltip-foot">{{ issue(tooltip.task.id) }}</span>
                } @else {
                    <span>{{ totals.cleared }} of {{ totals.all }} safety checks cleared</span>
                    <span class="tooltip-foot">Outstanding checks must clear before doors open.</span>
                }
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Venue checks" />
                <p-gantt-timeline label="Venue timeline" [cellWidth]="88" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .signoff-total {
                font-variant-numeric: tabular-nums;
                font-size: 0.6875rem;
                font-weight: 650;
                white-space: nowrap;
            }
            p-tag {
                --p-tag-font-size: 0.6875rem;
                --p-tag-padding: 0.18rem 0.375rem;
                white-space: nowrap;
            }
            .signoff-card svg {
                inline-size: 0.75rem;
                block-size: 0.75rem;
                flex: none;
            }
            .signoff-card {
                padding-inline: min(0.375rem, 10%);
                border: 2px solid currentColor;
                border-radius: 0.25rem;
                color: var(--p-tag-success-color, light-dark(var(--p-green-700, var(--scenario-ink)), var(--p-green-300, var(--scenario-ink))));
            }
            .signoff-card[data-readiness='review'] {
                color: var(--p-tag-warn-color, light-dark(var(--p-amber-800, var(--scenario-ink)), var(--p-amber-300, var(--scenario-ink))));
            }
            .signoff-card[data-readiness='blocked'] {
                color: var(--p-tag-danger-color, light-dark(var(--p-red-700, var(--scenario-ink)), var(--p-red-300, var(--scenario-ink))));
                border-style: dashed;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class VenueReadinessDemo {
    readonly model = model;
    readonly projectId = projectId;
    readonly expanded = [{ projectId, taskId: 'safety' }];
    readonly totals = { all: inspections.length, cleared: clearedCount, outstanding: inspections.length - clearedCount };
    readonly window = scheduleWindow;
    readonly issue = (id: string) => issues[id];
    readonly outstandingOnly = signal(false);
    readonly columns: readonly GanttColumn[] = [
        { id: 'check', header: 'Safety check', width: 187, value: { kind: 'builtin', field: 'name' } },
        { id: 'readiness', header: 'Sign-off', width: 96, value: { kind: 'custom', fieldId: 'readiness' } }
    ];
    readonly projection = computed<GanttProjection>(() => ({
        sort: [],
        search: '',
        groupBy: [],
        columns: [],
        filter: this.outstandingOnly()
            ? {
                  kind: 'or',
                  children: [
                      { kind: 'condition', columnId: 'readiness', operator: 'eq', value: 'review' },
                      { kind: 'condition', columnId: 'readiness', operator: 'eq', value: 'blocked' }
                  ]
              }
            : undefined
    }));
    readonly day = scheduleDay;
    readonly dateLabel = scheduleDateLabel;
    readonly phase = (start: string) => phases.get(start.slice(0, 10));
    readonly check = (id: string) => signOff.get(id);
    readonly summaryCaption = \`\${this.totals.outstanding} outstanding\`;
    readonly milestoneCaption = 'Doors on hold';
    readonly text = taskText(
        (id) => {
            const item = signOff.get(id);

            return item && \`\${item.area}, \${item.lead}, \${readiness[item.readiness].label}\`;
        },
        { summary: \`Venue area. \${this.summaryCaption}\`, milestone: \`Doors clearance. \${this.milestoneCaption}\` }
    );

    status(value: unknown) {
        return typeof value === 'string' && Object.hasOwn(readiness, value) ? readiness[value as Readiness] : undefined;
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [{ name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }];
}
