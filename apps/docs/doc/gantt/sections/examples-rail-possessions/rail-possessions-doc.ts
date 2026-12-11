import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { RailPossessionsDemo } from '../../demos/examples-rail-possessions-rail-possessions-demo';
import { L_GanttScenarioLayout_1e0d32 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-rail-possessions-rail-possessions-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RailPossessionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <rail-possessions-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">RailPossessionsDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesRailPossessionsRailPossessionsDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import type { GanttCalendarInput, GanttColumn, GanttTaskInput } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { handoffs, novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleWindow, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'rail';
const workWindow: GanttCalendarInput = {
    id: 'engineering-window',
    name: 'Weekend engineering window, UTC',
    zone: 'UTC',
    week: ([5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '06:00:00', end: '18:00:00', endDay: 0 }] }))
};
const moves = [
    { id: 'isolate', name: 'Isolate platform feed', code: 'EL', crew: 'Electrical', line: 'P2', day: 20, hour: 6, hours: 12 },
    { id: 'lift', name: 'Lift turnout panels', code: 'CR', crew: 'Cranage', line: 'T7', day: 20, hour: 10, hours: 10 },
    { id: 'relay', name: 'Relay west points', code: 'PW', crew: 'Permanent way', line: 'T7', day: 21, hour: 8, hours: 14 },
    { id: 'bond', name: 'Bond return rail', code: 'EL', crew: 'Electrical', line: 'T8', day: 21, hour: 6, hours: 12 },
    { id: 'test', name: 'Prove interlocking', code: 'SG', crew: 'Signalling', line: 'T8', day: 22, hour: 10, hours: 5 },
    { id: 'handback', name: 'Return to traffic', code: 'OPS', crew: 'Control', line: 'P2', day: 22, hour: 16, hours: 0 }
];
const movesById = new Map(moves.map((move) => [move.id, move]));
const handbackNotes: Partial<Record<string, string>> = {
    isolate: 'Clear the platform feed before engineering work begins.',
    lift: 'Turnout panels must be clear before the points are relaid.',
    relay: 'Hand over to Signalling for the interlocking test.',
    bond: 'Complete return bonding before the interlocking test.',
    test: 'Control takes the line back after the interlocking is proved.',
    handback: 'After the interlocking test, Control can release the line.'
};
const phases = new Map([
    ['2026-11-20', 'Isolate'],
    ['2026-11-21', 'Renew'],
    ['2026-11-22', 'Return']
]);
const model = productModel(projectId, 'West Junction · weekend possession', novemberDate(20, 6), {
    calendars: [workWindow],
    customFields: [{ id: 'line', namespace: 'rail', name: 'line', owner: 'task', valueType: 'text', required: false }],
    tasks: [
        { id: 'junction', name: 'West Junction', kind: 'summary' },
        ...moves.map(({ id, name, line, day, hour, hours }): GanttTaskInput => ({
            id,
            name,
            parentId: 'junction',
            kind: hours ? 'task' : 'milestone',
            duration: { value: hours, unit: 'hour' },
            constraint: { kind: 'start-not-before', at: novemberDate(day, hour) },
            data: { 'rail:line': line }
        }))
    ],
    dependencies: handoffs(projectId, [
        ['lift', 'relay'],
        ['relay', 'test'],
        ['bond', 'test'],
        ['test', 'handback']
    ])
});

@Component({
    selector: 'rail-possessions-demo',
    imports: [ButtonDirective, Toolbar, GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root
            class="product-plan show-working-window"
            scenarioLayout
            [value]="model"
            [useWorker]="false"
            [projectId]="projectId"
            [columns]="columns()"
            [expanded]="expanded"
            [rowHeight]="compact() ? 28 : 42"
            [text]="text"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar label="Possession controls">
                <p-toolbar *pGanttToolbarDef>
                    <ng-template #start>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="!compact()" [attr.aria-pressed]="compact()" (click)="compact.set(!compact())">Compact rows</button>
                    </ng-template>
                    <ng-template #end>
                        <span class="toolbar-note">Working window <strong>06:00–18:00 UTC</strong>. Shaded time is outside this window.</span>
                    </ng-template>
                </p-toolbar>
            </p-gantt-toolbar>
            <span class="work-name" *pGanttCellDef="'work'; let cell" [title]="cell.task.name">{{ cell.task.name }}</span>
            <ng-container *pGanttCellDef="'line'; let cell">
                @if (move(cell.task.id); as item) {
                    <span class="rail-section"
                        ><code class="code-chip">{{ item.line }}</code> {{ item.code }}</span
                    >
                }
            </ng-container>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    @let phaseName = range.start.slice(11, 16) === '06:00' ? phase(range.start) : undefined;
                    <span class="phase-band rail-band" [class.featured]="phaseName === 'Return'">
                        <time class="rail-window" [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start) + ', ' + header.label">{{ header.label }}</time>
                        @if (phaseName) {
                            <strong>{{ phaseName }}</strong>
                        }
                    </span>
                }
            </ng-container>
            <ng-container *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
                @if (move(bar.task.id); as item) {
                    <span class="bar-art rail-card" aria-hidden="true">
                        <span class="bar-caption">
                            <strong>{{ item.code }}</strong>
                            @if (bar.layout.width >= 100) {
                                <span class="card-title">{{ item.crew }}</span>
                            }
                        </span>
                    </span>
                }
            </ng-container>
            <strong class="phase-caption rail-code" *pGanttTaskbarDef="'summary'">{{ summaryCaption }}</strong>
            <span class="bar-art handback-flag" aria-hidden="true" *pGanttTaskbarDef="'milestone'; shell: 'none'; let bar" [class.reverse]="bar.layout.timeDirection === 'reverse'"></span>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (move(tooltip.task.id); as item) {
                    <span>Line {{ item.line }} · {{ item.crew }} ({{ item.code }})</span>
                }
                <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                <span class="tooltip-foot">{{ handbackNote(tooltip.task.id) ?? 'Weekend possession · Fri–Sun, 06:00–18:00 UTC' }}</span>
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Track work" />
                <p-gantt-timeline label="Possession windows" [cellWidth]="224" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .rail-section,
            .rail-code,
            .rail-band {
                font-family: ui-monospace, monospace;
            }
            .rail-section {
                font-size: 0.6875rem;
                white-space: nowrap;
            }
            .rail-window {
                color: var(--scenario-muted);
                font-size: 0.625rem;
            }
            .rail-card {
                padding-inline: min(0.375rem, 7%);
                border: 1px solid var(--scenario-muted);
                border-radius: 0.125rem;
                background: var(--scenario-ink);
                color: var(--scenario-surface);
            }
            .rail-card strong {
                font-family: ui-monospace, monospace;
            }
            .handback-flag {
                color: light-dark(var(--p-primary-700, var(--scenario-ink)), var(--p-primary-300, var(--scenario-ink)));
            }
            .handback-flag::before,
            .handback-flag::after {
                position: absolute;
                box-sizing: border-box;
                content: '';
            }
            .handback-flag::before {
                inset-block: 8%;
                inset-inline-start: calc(50% - 1px);
                border-inline-start: 2px solid currentColor;
            }
            .handback-flag::after {
                inset-block-start: 8%;
                inset-inline-start: 50%;
                inline-size: 48%;
                block-size: 48%;
                border: 1px solid currentColor;
                background: currentColor;
            }
            .handback-flag.reverse::after {
                inset-inline: auto 50%;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RailPossessionsDemo {
    readonly model = model;
    readonly projectId = projectId;
    readonly compact = signal(true);
    readonly expanded = [{ projectId, taskId: 'junction' }];
    readonly narrow = signal(false);
    readonly columns = computed<readonly GanttColumn[]>(() => [
        { id: 'work', header: 'Track work', width: this.narrow() ? 160 : 212, value: { kind: 'builtin', field: 'name' } },
        { id: 'line', header: 'Line', width: 76, value: { kind: 'custom', fieldId: 'line' } }
    ]);

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);

        afterNextRender(() => {
            const root = host.querySelector('p-gantt-root');

            if (!root || typeof ResizeObserver === 'undefined') return;

            const observer = new ResizeObserver(() => this.narrow.set(root.clientWidth < 480));

            observer.observe(root);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
    readonly window = scheduleWindow;
    readonly handbackNote = (id: string) => handbackNotes[id];
    readonly dateLabel = scheduleDateLabel;
    readonly phase = (start: string) => phases.get(start.slice(0, 10));
    readonly move = (id: string) => movesById.get(id);
    readonly summaryCaption = 'Track closed';
    readonly text = taskText(
        (id) => {
            const item = movesById.get(id);

            return item && \`Line \${item.line}, \${item.crew}\`;
        },
        { summary: \`Possession. \${this.summaryCaption}\`, milestone: 'Traffic handback' }
    );
}`
    };
    readonly files: { name: string; code: Code }[] = [{ name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }];
}
