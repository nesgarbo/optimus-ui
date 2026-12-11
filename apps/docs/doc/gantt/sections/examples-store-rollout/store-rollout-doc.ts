import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { StoreRolloutDemo } from '../../demos/examples-store-rollout-store-rollout-demo';
import { L_GanttScenarioLayout_1e0d32 } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-store-rollout-store-rollout-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, StoreRolloutDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <store-rollout-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">StoreRolloutDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesStoreRolloutStoreRolloutDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import type { GanttColumn, GanttTaskInput, GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { handoffs, novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleDay, scheduleShortDate, scheduleWeekday, scheduleWindow, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'rollout';
const markets = [
    { id: 'porto', name: 'Porto', site: 'PT‑04', address: 'Rua de Cedofeita', day: 16, opens: 18, crew: 'Inês Ramos' },
    { id: 'valencia', name: 'Valencia', site: 'ES‑11', address: 'Carrer de Colón', day: 18, opens: 20, crew: 'Mateo Soler' }
];
const stages = [
    { id: 'fit', name: 'Fit sales floor', trade: 'Fixtures', handoff: 'Hand the fitted sales floor to the stockroom team.', daysAfterStart: 0, hours: 16 },
    { id: 'stock', name: 'Set opening stock', trade: 'Stockroom', handoff: 'Opening depends on stock placement.', daysAfterStart: 1, hours: 9 },
    { id: 'open', name: 'Open to the public', trade: 'Store lead', handoff: 'The store lead opens after the stockroom handoff.', daysAfterStart: 2, hours: 0 }
];
const planTasks = markets.flatMap((market) => stages.map((stage) => ({ ...stage, id: \`\${market.id}-\${stage.id}\`, phase: stage.id, market })));
const tasksById = new Map(planTasks.map((task) => [task.id, task]));
const marketsById = new Map(markets.map((market) => [market.id, market]));
const openingDates = new Map(markets.map((market) => [novemberDate(market.opens).slice(0, 10), market.name]));
const model = productModel(projectId, 'Iberian store rollout', novemberDate(16), {
    customFields: [{ id: 'site', namespace: 'rollout', name: 'site', owner: 'task', valueType: 'text', required: true }],
    tasks: markets.flatMap((market): GanttTaskInput[] => [
        { id: market.id, name: market.name, kind: 'summary', data: { 'rollout:site': market.site } },
        ...planTasks
            .filter((task) => task.market === market)
            .map(({ id, name, hours, daysAfterStart }): GanttTaskInput => ({
                id,
                name,
                parentId: market.id,
                kind: hours ? 'task' : 'milestone',
                duration: { value: hours, unit: 'hour' },
                constraint: { kind: 'start-not-before', at: novemberDate(market.day + daysAfterStart, hours ? 8 : 10) },
                data: { 'rollout:site': market.site }
            }))
    ]),
    dependencies: handoffs(
        projectId,
        markets.map(({ id }) => [\`\${id}-stock\`, \`\${id}-open\`])
    )
});

@Component({
    selector: 'store-rollout-demo',
    imports: [ButtonDirective, Tag, Toolbar, GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root class="product-plan" scenarioLayout [value]="model" [useWorker]="false" [projectId]="projectId" [columns]="columns()" [(expanded)]="expanded" [rowHeight]="45" [text]="text" [showDefaultDiagnostics]="false">
            <p-gantt-toolbar label="Rollout controls">
                <p-toolbar *pGanttToolbarDef="let toolbar">
                    <ng-template #start>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="toolbar.actions.setExpanded(expanded()?.length ? [] : allMarkets)">
                            {{ expanded()?.length ? 'Fold markets' : 'Expand markets' }}
                        </button>
                    </ng-template>
                    <ng-template #end>
                        <span class="toolbar-note"
                            >Planned openings <strong>{{ openingDays }}</strong></span
                        >
                    </ng-template>
                </p-toolbar>
            </p-gantt-toolbar>
            <span class="row-detail market-name" *pGanttCellDef="'task'; let cell">
                <strong>{{ cell.task.name }}</strong>
                @if (market(cell.task.id); as item) {
                    <small>{{ item.address }}</small>
                } @else if (task(cell.task.id); as item) {
                    <small>{{ item.trade }}</small>
                }
            </span>
            <ng-container *pGanttCellDef="'site'; let cell">
                @if (task(cell.task.id); as item) {
                    @if (item.phase === 'open' && cell.schedule?.start; as start) {
                        @let moved = openingMoved(start, item.market.opens);
                        <p-tag [value]="moved ? 'Moved' : 'On plan'" [severity]="moved ? 'warn' : 'success'" />
                    }
                } @else if (market(cell.task.id); as item) {
                    <span class="row-detail"
                        ><strong>{{ item.site }}</strong
                        ><small>Opens {{ plannedOpening(item.opens) }}</small></span
                    >
                }
            </ng-container>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    @let opening = opens(range.start);
                    <span class="phase-band" [class.featured]="opening">
                        <time class="phase-date" [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start)">{{ day(range.start) }}</time>
                        <strong>{{ opening ?? weekday(range.start) }}</strong>
                    </span>
                }
            </ng-container>
            <ng-template pGanttTaskbarDef="task"></ng-template>
            <span class="bar-art market-bracket" aria-hidden="true" *pGanttTaskbarDef="'summary'; shell: 'none'"></span>
            <ng-template pGanttTaskbarDef="milestone"></ng-template>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (task(tooltip.task.id); as item) {
                    <span>{{ item.market.name }} · {{ item.market.address }}</span>
                    <span>{{ item.market.crew }} · {{ item.trade }}</span>
                    @if (completion.get(tooltip.task.id); as progress) {
                        <span>{{ progress }}</span>
                    }
                    <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                    @if (item.phase === 'open') {
                        <span class="tooltip-detail">Planned {{ plannedOpening(item.market.opens) }}, 10:00 UTC</span>
                    }
                    <span class="tooltip-foot">{{ item.handoff }}</span>
                } @else if (market(tooltip.task.id); as item) {
                    <span>{{ item.site }} · {{ item.address }}</span>
                    @if (completion.get(tooltip.task.id); as progress) {
                        <span>{{ progress }}</span>
                    }
                    <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                    <span class="tooltip-foot">Planned opening {{ plannedOpening(item.opens) }}</span>
                }
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Store launch tasks" />
                <p-gantt-timeline label="Market openings" [cellWidth]="90" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .market-bracket::after {
                position: absolute;
                box-sizing: border-box;
                inset-inline: 0;
                inset-block-end: 0;
                block-size: 33.333%;
                border-block-start: 2px solid currentColor;
                border-inline: 2px solid currentColor;
                color: light-dark(var(--p-primary-700, var(--scenario-ink)), var(--p-primary-300, var(--scenario-ink)));
                content: '';
            }
            p-tag {
                --p-tag-font-size: 0.6875rem;
                --p-tag-padding: 0.18rem 0.375rem;
                white-space: nowrap;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoreRolloutDemo {
    readonly model = model;
    readonly projectId = projectId;
    readonly allMarkets = markets.map(({ id }) => ({ projectId, taskId: id }));
    readonly expanded = signal<readonly GanttTaskRef[] | undefined>(this.allMarkets);
    readonly narrow = signal(false);
    readonly columns = computed<readonly GanttColumn[]>(() => [
        { id: 'task', header: 'Market / work', width: this.narrow() ? 160 : 200, value: { kind: 'builtin', field: 'name' } },
        { id: 'site', header: 'Site', width: 96, value: { kind: 'custom', fieldId: 'site' } }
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
    readonly day = scheduleDay;
    readonly window = scheduleWindow;
    readonly openingDays = markets.map(({ name, opens }) => \`\${name} \${scheduleShortDate(novemberDate(opens))}\`).join(' · ');
    readonly dateLabel = scheduleDateLabel;
    readonly weekday = scheduleWeekday;
    readonly opens = (start: string) => openingDates.get(start.slice(0, 10));
    readonly market = (id: string) => marketsById.get(id);
    readonly task = (id: string) => tasksById.get(id);
    readonly completion = new Map<string, string>();
    readonly text = taskText(
        (id) => {
            const task = tasksById.get(id);
            const market = task?.market ?? marketsById.get(id);

            return market && [market.site, market.address, task?.trade, market.crew].filter(Boolean).join(', ');
        },
        { summary: 'Market opening plan', milestone: 'Open to customers' },
        this.completion
    );

    plannedOpening(day: number) {
        return scheduleShortDate(novemberDate(day));
    }

    openingMoved(start: string, day: number) {
        return Date.parse(start) !== Date.parse(novemberDate(day, 10));
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [{ name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }];
}
