import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import type { GanttDiagnostic, GanttLoadResult, GanttRange, GanttReadonly, GanttResourceRef, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { parseDecimal } from './core/decimal';
import { parseInstant } from './core/time';
import { GANTT_ROOT } from './gantt-context';
import { formatDateTime, formatWeekdayMonthDay } from './gantt-format';
import { effortHours, formatEffort, loadDiagnostics, queryLoad, resourceKey, resourceOf, sameResource } from './gantt-resource-shared';

/** The inner width of the bars of a row: the `viewBox` is `-1 0 112 24`, so a full bar is 110 wide. */
const BAR_WIDTH = 110;

/** An instant as the original writes it in `datetime`: whole seconds (`2026-11-16T00:00:00Z`). */
const isoOf = (ms: number): string => new Date(ms).toISOString().replace(/\.000Z$/, 'Z');

type LoadBucket = GanttReadonly<GanttLoadResult>['buckets'][number];

/** One interval of one resource, as the table shows it. */
interface LoadRow {
    readonly key: string;
    readonly start: string;
    readonly periodEnd: string;
    readonly label: string;
    readonly endLabel: string;
    readonly title: string;
    readonly effort: string;
    readonly available: string;
    readonly barWidth: number;
    readonly capacityX: number;
    readonly overload: boolean;
    readonly overloadCount: number;
    readonly drillText: string;
    readonly drillLabel: string;
    readonly status: string;
    readonly bucket: LoadBucket;
}

interface LoadGroup {
    readonly key: string;
    readonly name: string;
    readonly ref: GanttReadonly<GanttResourceRef>;
    readonly rows: readonly LoadRow[];
}

/**
 * Civil load buckets of the work resources from one complete accepted revision, with the capacity next to the effort and a button that selects the tasks behind an overload. The
 * zone sets where the day, week and month boundaries fall.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-histogram',
    standalone: true,
    template: `
        <section [attr.aria-label]="text().resourceWorkload">
            <header [class]="cls().header">
                <h3 [class]="cls().title">{{ text().resourceWorkload }}</h3>
                <dl [class]="cls().summary" aria-live="polite">
                    <div>
                        <dt>{{ text().loadInterval }}</dt>
                        <dd>{{ bucketWord() }}</dd>
                    </div>
                    <div>
                        <dt>{{ text().timeZone }}</dt>
                        <dd>{{ zone() }}</dd>
                    </div>
                    <div>
                        <dt>{{ text().calculation }}</dt>
                        <dd>{{ calculation() }}</dd>
                    </div>
                </dl>
            </header>
            @if (hasTable()) {
                @if (groups().length) {
                    <table [attr.aria-label]="text().formatWorkCapacity(text().work, text().capacity)">
                        <thead>
                            <tr>
                                <th scope="col">{{ text().formatResourceTimeline(text().resources, text().timeline) }}</th>
                                <th scope="col">
                                    <span [class]="cls().legend">
                                        <span><i aria-hidden="true" [class]="cls().legendWork"></i>{{ text().work }}</span>
                                        <span><i aria-hidden="true" [class]="cls().legendCapacity"></i>{{ text().capacity }}</span>
                                    </span>
                                </th>
                                <th scope="col">{{ text().status }}</th>
                            </tr>
                        </thead>
                        @for (group of groups(); track group.key) {
                            <tbody>
                                <tr>
                                    <th scope="rowgroup" colspan="3">{{ group.name }}</th>
                                </tr>
                                @for (row of group.rows; track row.key) {
                                    <tr [attr.class]="row.overload ? cls().overload : null">
                                        <th scope="row" [attr.title]="row.title">
                                            @if (bucket() === 'day') {
                                                <time [attr.datetime]="row.start">{{ row.label }}</time>
                                            } @else {
                                                <span [class]="cls().period">
                                                    <time [attr.datetime]="row.start">{{ row.label }}</time>
                                                    <span> – </span>
                                                    <time [attr.datetime]="row.periodEnd">{{ row.endLabel }}</time>
                                                </span>
                                            }
                                        </th>
                                        <td>
                                            <strong [class]="cls().effort">{{ row.effort }}</strong>
                                            <span [class]="cls().available">{{ ' / ' + row.available }}</span>
                                            <svg [class]="cls().chart" width="120" height="24" viewBox="-1 0 112 24" aria-hidden="true">
                                                <rect [class]="cls().bar" x="0" y="6" height="12" rx="3" [attr.width]="row.barWidth" />
                                                <line y1="1" y2="23" stroke="currentColor" stroke-width="2" [attr.x1]="row.capacityX" [attr.x2]="row.capacityX" />
                                            </svg>
                                        </td>
                                        <td>
                                            @if (row.overload) {
                                                <button type="button" [class]="cls().drill" [attr.aria-label]="row.drillLabel" [attr.aria-description]="row.title" (click)="drill(group, row)">{{ row.drillText }}</button>
                                            } @else {
                                                <span [class]="cls().status">{{ row.status }}</span>
                                            }
                                        </td>
                                    </tr>
                                }
                            </tbody>
                        }
                    </table>
                } @else {
                    <p [class]="cls().empty">{{ text().noWorkResources }}</p>
                }
            }
            <div role="status" [attr.aria-label]="text().workloadDiagnostics">
                @if (diagnostics().length) {
                    <div [class]="cls().diagnostics">
                        <h4>{{ text().calculationDiagnostics }}</h4>
                        <ul>
                            @if (partial()) {
                                <li>{{ text().partialData }}</li>
                            }
                            @for (item of diagnostics(); track $index) {
                                <li>{{ message(item) }}</li>
                            }
                        </ul>
                    </div>
                }
            </div>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class]': 'cls().histogram' }
})
export class GanttHistogram {
    /**
     * Civil bucket scale.
     * @group Props
     */
    readonly bucket = input<'day' | 'week' | 'month'>('day');
    /**
     * Positive report range.
     * @group Props
     */
    readonly range = input.required<GanttRange>();
    /**
     * Omitted means all work resources; an empty list remains empty.
     * @group Props
     */
    readonly resources = input<readonly GanttResourceRef[] | undefined>(undefined);
    /**
     * Explicit display zone for civil bucket boundaries.
     * @group Props
     */
    readonly zone = input.required<string>();

    private readonly gantt = inject(GANTT_ROOT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    /** Mounted histogram element. */
    get root(): HTMLElement | null {
        return this.host.nativeElement ?? null;
    }

    protected readonly text = this.gantt.context.text;

    protected readonly cls = computed(() => {
        const cx = (key: string) => this.gantt.cx(key);
        return {
            available: cx('loadAvailable'),
            bar: cx('loadBar'),
            chart: cx('loadChart'),
            diagnostics: cx('loadDiagnostics'),
            drill: cx('loadDrill'),
            effort: cx('loadEffort'),
            empty: cx('resourceEmpty'),
            header: cx('loadHeader'),
            histogram: cx('histogram'),
            legend: cx('loadLegend'),
            legendCapacity: cx('loadLegendCapacity'),
            legendWork: cx('loadLegendWork'),
            overload: cx('overload'),
            period: cx('loadPeriod'),
            status: cx('loadStatus'),
            summary: cx('loadSummary'),
            title: cx('resourceTitle')
        };
    });

    private readonly result = computed(() => queryLoad(this.gantt.context.snapshot(), { bucket: this.bucket(), range: this.range(), resources: this.resources(), zone: this.zone() }));

    protected readonly bucketWord = computed(() => {
        const text = this.text();
        const bucket = this.bucket();
        return bucket === 'day' ? text.day : bucket === 'week' ? text.week : text.month;
    });

    /** `Complete` or `Partial`: a query that failed has no data at all. */
    protected readonly calculation = computed(() => {
        const result = this.result();
        return result.ok && result.value.status === 'complete' ? this.text().complete : this.text().partial;
    });

    protected readonly partial = computed(() => {
        const result = this.result();
        return !result.ok || result.value.status === 'partial';
    });

    /** The table is there once the schedule answered; while it is still being calculated the section holds the header only. */
    protected readonly hasTable = computed(() => this.result().ok);

    /** What the status area says: the diagnostics of the calculation, none while the schedule is pending. */
    protected readonly diagnostics = computed<readonly GanttReadonly<GanttDiagnostic>[]>(() => {
        const result = this.result();
        if (result.ok === false && result.reason === 'stale') return [];
        // A complete report keeps the calculation diagnostics to the plan (the root lists them): this area is for a partial one or a query that failed.
        return result.ok && result.value.status === 'complete' ? [] : loadDiagnostics(result);
    });

    protected readonly groups = computed<readonly LoadGroup[]>(() => {
        const result = this.result();
        if (!result.ok) return [];
        const context = this.gantt.context;
        const text = this.text();
        const locale = context.locale();
        const zone = result.value.zone;
        const env = { locale, zone };
        const model = context.snapshot().model;
        const count = new Intl.NumberFormat(locale);
        const order: string[] = [];
        const byResource = new Map<string, { ref: GanttReadonly<GanttResourceRef>; buckets: LoadBucket[] }>();
        for (const bucket of result.value.buckets) {
            const key = resourceKey(bucket.resource);
            let entry = byResource.get(key);
            if (!entry) {
                entry = { buckets: [], ref: bucket.resource };
                byResource.set(key, entry);
                order.push(key);
            }
            entry.buckets.push(bucket);
        }
        return order.map((key): LoadGroup => {
            const entry = byResource.get(key)!;
            const name = resourceOf(model, entry.ref)?.name ?? entry.ref.resourceId;
            const rows = entry.buckets.map((bucket, index): LoadRow => {
                const start = parseInstant(bucket.range.start) ?? 0;
                const end = parseInstant(bucket.range.end) ?? start;
                const demand = effortHours(bucket.demand);
                const capacity = effortHours(bucket.capacity);
                const top = Math.max(demand, capacity);
                const overloads = bucket.overloads.length;
                const title = text.formatTaskDateRange(formatDateTime(start, env), formatDateTime(end, env));
                const formatted = count.format(overloads);
                return {
                    available: formatEffort(bucket.capacity, locale),
                    barWidth: top > 0 ? (demand / top) * BAR_WIDTH : 0,
                    bucket,
                    capacityX: top > 0 ? (capacity / top) * BAR_WIDTH : 0,
                    drillLabel: `${text.formatOverloadLabel(text.overload, overloads, formatted, name)}, ${title}`,
                    drillText: text.formatOverload(text.overload, overloads, formatted),
                    effort: formatEffort(bucket.demand, locale),
                    endLabel: formatWeekdayMonthDay(Math.max(start, end - 1), env),
                    key: `${index}:${start}`,
                    label: formatWeekdayMonthDay(start, env),
                    overload: overloads > 0,
                    overloadCount: overloads,
                    periodEnd: isoOf(Math.max(start, end - 1)),
                    start: isoOf(start),
                    status: capacity > 0 ? text.withinCapacity : text.noCapacity,
                    title
                };
            });
            return { key, name, ref: entry.ref, rows };
        });
    });

    protected message(item: GanttReadonly<GanttDiagnostic>): string {
        try {
            return this.text().formatDiagnostic(item as GanttDiagnostic);
        } catch {
            return item.message;
        }
    }

    /** Selects the tasks that contribute to the overload of a resource in an interval. */
    protected drill(group: LoadGroup, row: LoadRow): void {
        const tasks = this.contributing(group.ref, row.bucket.overloads);
        const result = this.gantt.context.actions.select(tasks);
        if (!result.ok) {
            this.gantt.report(result.diagnostics);
            return;
        }
        const text = this.text();
        this.gantt.announce(text.formatSelectedTasks(tasks.length, new Intl.NumberFormat(this.gantt.context.locale()).format(tasks.length)));
    }

    /** The tasks whose assignments of the resource work during some of the overloaded ranges. */
    private contributing(ref: GanttReadonly<GanttResourceRef>, ranges: readonly GanttReadonly<GanttRange>[]): GanttTaskRef[] {
        const snapshot = this.gantt.context.snapshot();
        const windows = ranges.map((range) => ({ end: parseInstant(range.end) ?? 0, start: parseInstant(range.start) ?? 0 }));
        const seen = new Set<string>();
        const tasks: GanttTaskRef[] = [];
        for (const entry of snapshot.schedule?.assignments ?? []) {
            const assignment = snapshot.model.assignments.find(({ id, projectId }) => id === entry.assignment.assignmentId && projectId === entry.assignment.projectId);
            if (!assignment || !sameResource(assignment.resource, ref)) continue;
            const works = entry.periods.some((period) => {
                const from = parseInstant(period.range.start) ?? 0;
                const to = parseInstant(period.range.end) ?? 0;
                const units = parseDecimal(period.units);
                return units !== null && units > 0n && windows.some((window) => from < window.end && to > window.start);
            });
            const key = `${assignment.task.projectId}\u0000${assignment.task.taskId}`;
            if (!works || seen.has(key)) continue;
            seen.add(key);
            tasks.push({ projectId: assignment.task.projectId, taskId: assignment.task.taskId });
        }
        return tasks;
    }
}
