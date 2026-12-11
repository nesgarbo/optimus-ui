import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, PLATFORM_ID, afterNextRender, afterRenderEffect, computed, effect, inject, input, signal, untracked, viewChild, type Signal } from '@angular/core';
import type { GanttBaselineRecord, GanttDependencyRecord, GanttReadonly, GanttTaskGestureEvent, GanttTaskRef, GanttTaskResizeEvent } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './core/diagnostics';
import { buildCalendars, civilDayOf, type WorkCalendar } from './core/calendar';
import { formatInstant, parseInstant } from './core/time';
import { buildAxis, axisRange, type GanttAxis, type GanttScale } from './gantt-axis';
import { GANTT_HEADER_CONTEXT, GANTT_WORKSPACE, type GanttRow, type GanttTimelineApi } from './gantt-context';
import { finishToStart, linkBetween, linkable, newGanttId } from './gantt-commands';
import { formatFullDate, rollupProgress, scheduleBounds } from './gantt-format';
import { canvasTextMeter, edgeX, estimateTextWidth, LINK_EDGES, layoutBar, lineStrokes, lineY, polylinePoints, routeDependency, type GanttBarLayout, type GanttLinkType, type GanttStroke, type GanttTextMeter } from './gantt-geometry';
import { elapsedText, gestureCommands, moveSpan, resizeSpan, sameSpan, stepMove, stepResize, validSpan, type GanttSpan } from './gantt-gestures';
import { timelineNavigate } from './gantt-navigation';
import { GanttDefOutlet } from './gantt-outlet';
import { GanttRoot } from './gantt-root';
import { rowAt, rowWindow, sameTask, taskKey } from './gantt-rows';
import { GANTT_TIMELINE, GanttTaskGhost, GanttTimelineRow, type GanttGestureState, type GanttGhostBox, type GanttLinkState, type GanttTimelineHost, type GanttTooltipPlacement } from './gantt-taskbar';

const SCALES: readonly GanttScale[] = ['day', 'week', 'month'];
/** Pixels the pointer travels before a press on a bar becomes a gesture. */
const DRAG_THRESHOLD = 3;
/** How long a touch holds a bar before it starts to move. */
const HOLD_MS = 350;

/** A dependency drawn on the Timeline. */
interface DependencyLine {
    readonly fromKey: string;
    readonly id: string;
    readonly label: string;
    readonly points: string;
    readonly related: boolean;
    readonly toKey: string;
}

interface PendingGesture {
    readonly edge: 'start' | 'finish' | null;
    readonly mode: 'move' | 'resize';
    readonly pointerId: number;
    readonly pointerType: string;
    readonly row: GanttRow;
    readonly startX: number;
    readonly startY: number;
}

/**
 * The Timeline: a two tier time header, the bars of the rows, the dependencies, today's marker, and the gestures that move, resize and link tasks. The axis comes from the
 * schedule, `scale` and `cellWidth`; the rows are the Grid's row list.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-timeline',
    standalone: true,
    imports: [GanttTimelineRow, GanttTaskGhost, GanttDefOutlet],
    template: `
        <div #headerScroll [class]="root.cx('headerScroll')" (wheel)="onWheel($event)">
            <div [class]="root.cx('timelineHeader')" [style.width.px]="axis().width">
                <div [class]="root.cx('timeTier', { upper: true })">
                    @for (group of visibleGroups(); track group.start) {
                        <div [class]="root.cx('timeGroup')" [title]="group.title" role="group" [attr.aria-label]="group.title" [style.inset-inline-start.px]="group.x" [style.width.px]="group.width">
                            <span [class]="root.cx('timeGroupLabel')">
                                <span [class]="root.cx('timeCaption')" aria-hidden="true">{{ group.caption }}</span>
                            </span>
                        </div>
                    }
                </div>
                <div [class]="root.cx('timeTier')">
                    @for (cell of visibleCells(); track cell.start) {
                        <div
                            [class]="root.cx('timeCell', { nonworking: cell.nonworking })"
                            [title]="cell.title"
                            [attr.data-start]="iso(cell.start)"
                            [attr.data-finish]="iso(cell.end)"
                            [style.width.px]="cell.width"
                            [style.inset-inline-start.px]="cell.x"
                        >
                            <span [class]="root.cx('timeLabel')">
                                <span [class]="root.cx('timeCaption')">
                                    @if (headerDef(); as def) {
                                        <ng-container [pGanttDefOutlet]="def.template" [pGanttDefOutletToken]="headerToken" [pGanttDefOutletData]="headerData(cell.caption, cell.start, cell.end)" />
                                    } @else {
                                        {{ cell.caption }}
                                    }
                                </span>
                            </span>
                        </div>
                    }
                </div>
                @if (today(); as marker) {
                    <span role="img" [class]="root.cx('todayMarker')" [title]="marker.title" [attr.aria-label]="marker.title" [style.inset-inline-start.px]="marker.x - 1"></span>
                }
            </div>
        </div>
        <div
            #scroll
            [class]="root.cx('timelineScroll')"
            role="region"
            tabindex="-1"
            [attr.aria-label]="name()"
            [attr.data-task-gesture]="gestureAttribute()"
            (scroll)="onBodyScroll()"
            (wheel)="onWheel($event)"
            (click)="onBodyClick($event)"
            (dblclick)="onBodyDblclick($event)"
        >
            <div #content [class]="root.cx('timelineContent')" [style.width.px]="axis().width" [style.height.px]="root.rowsHeight()">
                <div [class]="root.cx('timeBackground')" aria-hidden="true">
                    @for (cell of visibleCells(); track cell.start) {
                        <div [class]="root.cx('timeCell', { nonworking: cell.nonworking })" [style.width.px]="cell.width" [style.inset-inline-start.px]="cell.x"></div>
                    }
                </div>
                @if (today(); as marker) {
                    <span aria-hidden="true" [class]="root.cx('todayLine')" [style.inset-inline-start.px]="marker.x - 1"></span>
                }
                @for (row of mounted(); track row.ref.taskId) {
                    <p-gantt-timeline-row [row]="row" />
                }
                <p-gantt-task-ghost />
                <svg [class]="root.cx('dependencies')" role="group" [attr.width]="axis().width" [attr.height]="root.rowsHeight()" aria-label="Dependencies">
                    <defs>
                        <marker [class]="root.cx('dependencyArrowhead')" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse" [id]="root.uid">
                            <path d="M 0 0 L 8 4 L 0 8 z" />
                        </marker>
                        <marker viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" orient="auto" [id]="root.uid + '-preview'">
                            <path d="M 0 0 L 8 4 L 0 8 z" />
                        </marker>
                    </defs>
                    @for (line of lines(); track line.id) {
                        <g [class]="root.cx('dependency', { related: line.related })">
                            <polyline [class]="root.cx('linkHit')" aria-hidden="true" [attr.points]="line.points" (click)="onLineClick($event, line)" (dblclick)="onLineDblclick($event, line)" />
                            <polyline
                                [class]="root.cx('link')"
                                tabindex="-1"
                                role="button"
                                [attr.data-dependency-id]="line.id"
                                [attr.points]="line.points"
                                [attr.marker-end]="'url(#' + root.uid + ')'"
                                [attr.aria-label]="line.label"
                                (click)="onLineClick($event, line)"
                                (dblclick)="onLineDblclick($event, line)"
                                (keydown)="onLineKeydown($event, line)"
                            />
                        </g>
                    }
                    @if (preview(); as path) {
                        <polyline [class]="root.cx('linkPreview', { invalid: path.invalid })" [attr.points]="path.points" [attr.marker-end]="'url(#' + root.uid + '-preview)'" />
                    }
                </svg>
            </div>
            @if (feedback(); as box) {
                <div [class]="root.cx('linkFeedback')" role="status" [style.max-width]="'min(28rem, ' + box.maxWidth + 'px)'" [style.max-height.px]="box.maxHeight" [style.left.px]="box.left" [style.top.px]="box.top">
                    <span>{{ box.message }}</span>
                </div>
            }
        </div>
        <div #hscroll [class]="root.cx('horizontalScroll')" tabindex="-1" (scroll)="onHScroll()">
            <div [style.width.px]="axis().width"></div>
        </div>
    `,
    providers: [{ provide: GANTT_TIMELINE, useExisting: GanttTimeline }],
    host: {
        '[class]': 'root.cx("timeline", { linking: link() !== null, linkDragging: link()?.dragging === true })'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttTimeline implements GanttTimelineApi, GanttTimelineHost {
    protected readonly root = inject(GanttRoot);
    protected readonly workspace = inject(GANTT_WORKSPACE);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);
    private readonly headerScroll = viewChild<ElementRef<HTMLElement>>('headerScroll');
    private readonly scroll = viewChild<ElementRef<HTMLElement>>('scroll');
    private readonly content = viewChild<ElementRef<HTMLElement>>('content');
    private readonly hscroll = viewChild<ElementRef<HTMLElement>>('hscroll');

    /**
     * Accessible timeline name.
     * @group Props
     */
    readonly label = input<string | undefined>(undefined);
    /**
     * Positive finite width of each day, week or month interval in pixels.
     * @group Props
     */
    readonly cellWidth = input<number>(112);
    /**
     * Time header interval.
     * @group Props
     */
    readonly scale = input<'day' | 'week' | 'month'>('day');

    protected readonly headerToken = GANTT_HEADER_CONTEXT;
    protected readonly name = computed(() => this.label() ?? this.root.resolvedText().timeline);

    // ---- settings -------------------------------------------------------------------------------------------------------------

    private readonly validScale = computed<GanttScale>(() => (SCALES.includes(this.scale() as GanttScale) ? (this.scale() as GanttScale) : 'day'));
    private readonly validCellWidth = computed(() => {
        const value = this.cellWidth();
        return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 112;
    });

    // ---- the axis -------------------------------------------------------------------------------------------------------------

    private readonly viewportWidth = signal(0);
    private readonly scrollLeft = signal(0);
    private readonly meterState = signal<GanttTextMeter>(estimateTextWidth);
    readonly meter: Signal<GanttTextMeter> = this.meterState.asReadonly();
    private readonly remState = signal(16);
    private axisState: { axis: GanttAxis; direction: string; left: number; viewportWidth: number } | null = null;
    private pendingCenter: number | null = null;
    private readonly injector = inject(Injector);
    private rangeMemo: { end: number; key: string; start: number } | null = null;
    readonly taskbarShell = computed(() => this.root.taskbarShell());

    private readonly calendar = computed<WorkCalendar | null>(() => {
        const model = this.root.snapshotSignal().model;
        const project = model.projects.find((item) => item.id === this.root.projectId());
        if (!project) return null;
        return buildCalendars(model.calendars as never).get(project.calendarId) ?? null;
    });

    private readonly schedules = computed(() => {
        const schedule = this.root.snapshotSignal().schedule;
        const project = this.root.projectId();
        const map = new Map<string, GanttReadonly<NonNullable<typeof schedule>['tasks'][number]>>();
        for (const entry of schedule?.tasks ?? []) if (entry.task.projectId === project) map.set(entry.task.taskId, entry);
        return map;
    });

    readonly rollups = computed(() => rollupProgress(this.root.snapshotSignal().model, this.root.projectId(), this.schedules()));

    readonly baselines: Signal<readonly GanttReadonly<GanttBaselineRecord>[]> = computed(() => this.root.snapshotSignal().model.baselines);

    readonly axis: Signal<GanttAxis> = computed(() => {
        const env = this.root.formatEnv();
        const model = this.root.snapshotSignal().model;
        const project = model.projects.find((item) => item.id === this.root.projectId());
        const dates: number[] = [];
        for (const entry of this.schedules().values()) {
            const bounds = scheduleBounds(entry);
            if (bounds) dates.push(bounds.start, bounds.finish);
        }
        // The baselines on show widen the range too.
        const ids = this.root.baselineIds();
        if (ids.length > 0) {
            for (const baseline of model.baselines) {
                if (!ids.includes(baseline.id)) continue;
                for (const entry of baseline.tasks) {
                    if (entry.task.projectId !== this.root.projectId()) continue;
                    for (const value of [entry.start, entry.finish]) {
                        const ms = value === undefined ? null : parseInstant(value);
                        if (ms !== null) dates.push(ms);
                    }
                }
            }
        }
        const fallback = (project ? parseInstant(project.anchor) : null) ?? this.root.referenceMs() ?? 0;
        const found = axisRange(dates, fallback);
        // The axis only grows while the plan, the project and the baselines on show stay the same: a task that moves in does not shrink the axis behind it.
        const key = `${model.id}\u0000${this.root.projectId()}\u0000${ids.join('\u0001')}`;
        const kept = this.rangeMemo?.key === key && dates.length > 0 ? this.rangeMemo : null;
        const range = { end: Math.max(found.end, kept?.end ?? -Infinity), start: Math.min(found.start, kept?.start ?? Infinity) };
        this.rangeMemo = { end: range.end, key, start: range.start };
        const scale = this.validScale();
        const calendar = this.calendar();
        const zone = env.zone;
        const isNonworking = calendar
            ? (from: number, to: number): boolean => {
                  const first = civilDayOf(from, zone);
                  const last = civilDayOf(Math.max(from, to - 1), zone);
                  for (let day = first; day <= last; day += 1) for (const piece of calendar.piecesOn(day)) if (piece.start < to && piece.end > from) return false;
                  return true;
              }
            : undefined;
        return buildAxis({ cellWidth: this.validCellWidth(), env, isNonworking, minWidth: this.viewportWidth(), rangeEnd: range.end, rangeStart: range.start, reverse: this.root.timeDirection() === 'reverse', scale });
    });

    private readonly window = computed(() => {
        const axis = this.axis();
        if (!this.root.virtualizationResolved().time) return { from: 0, to: axis.width };
        const left = Math.abs(this.scrollLeft());
        const room = this.root.overscanResolved().timeCells * axis.cellWidth;
        return { from: left - room, to: left + Math.max(this.viewportWidth(), 1) + room };
    });
    protected readonly visibleCells = computed(() => {
        const { from, to } = this.window();
        return this.axis().lower.filter((cell) => cell.x + cell.width >= from && cell.x <= to);
    });
    protected readonly visibleGroups = computed(() => {
        const { from, to } = this.window();
        return this.axis().upper.filter((group) => group.x + group.width >= from && group.x <= to);
    });
    protected readonly headerDef = computed(() => this.root.defs.resolve('header', 'timeline'));

    protected readonly today = computed(() => {
        const at = this.root.referenceMs();
        const axis = this.axis();
        if (at === null || at < axis.start || at > axis.end) return null;
        return { title: formatFullDate(at, this.root.formatEnv()), x: axis.toX(at) };
    });

    // ---- rows -----------------------------------------------------------------------------------------------------------------

    private readonly tabKey = signal<string | null>(null);
    private readonly rowIndex = computed(() => new Map(this.root.rows().map((row) => [taskKey(row.ref), row])));
    private readonly rowRange = computed(() => {
        const view = this.workspace.viewport();
        return rowWindow(this.root.rows(), view.scrollTop, view.height, this.root.overscanResolved().rows, this.root.virtualizationResolved().rows);
    });

    /** The bar that Tab reaches: the last one focused, else the first with dates. */
    readonly tabStop: Signal<string | null> = computed(() => {
        const rows = this.root.rows();
        const key = this.tabKey();
        const kept = key === null ? undefined : this.rowIndex().get(key);
        if (kept && scheduleBounds(kept.schedule)) return key;
        const { end, start } = this.rowRange();
        const first = rows.slice(start, end).find((row) => scheduleBounds(row.schedule)) ?? rows.find((row) => scheduleBounds(row.schedule));
        return first ? taskKey(first.ref) : null;
    });

    protected readonly mounted = computed<readonly GanttRow[]>(() => {
        const rows = this.root.rows();
        const { end, start } = this.rowRange();
        const list = rows.slice(start, end);
        const stop = this.tabKey() === null ? null : this.tabStop();
        const row = stop === null ? undefined : this.rowIndex().get(stop);
        return row && (row.index < start || row.index >= end) ? (row.index < start ? [row, ...list] : [...list, row]) : list;
    });

    // ---- dependency lines -----------------------------------------------------------------------------------------------------

    /** The layout of every bar of the plan's rows with dates, with its row, for the lines and the labels. */
    private readonly boxes = computed(() => {
        const axis = this.axis();
        const map = new Map<string, { layout: GanttBarLayout; row: GanttRow }>();
        for (const row of this.root.rows()) {
            const bounds = scheduleBounds(row.schedule);
            if (!bounds) continue;
            const segments = row.task.kind === 'task' ? (row.schedule?.segments ?? []).map((segment) => ({ finish: Date.parse(segment.range.end), id: segment.segmentId, start: Date.parse(segment.range.start) })) : [];
            map.set(taskKey(row.ref), { layout: layoutBar({ axis, finish: bounds.finish, kind: row.task.kind, progress: 0, rowHeight: row.height, segments, start: bounds.start }), row });
        }
        return map;
    });

    protected readonly routes = computed(() => {
        const model = this.root.snapshotSignal().model;
        const project = this.root.projectId();
        const reverse = this.root.timeDirection() === 'reverse';
        const range = this.rowRange();
        const index = this.rowIndex();
        const boxes = this.boxes();
        const result: { dependency: GanttReadonly<GanttDependencyRecord>; fromKey: string; points: [number, number][]; toKey: string }[] = [];
        for (const dependency of model.dependencies as readonly GanttReadonly<GanttDependencyRecord>[]) {
            if (dependency.projectId !== project) continue;
            const fromKey = taskKey(dependency.from);
            const toKey = taskKey(dependency.to);
            const from = index.get(fromKey);
            const to = index.get(toKey);
            if (!from || !to) continue;
            const inView = (row: GanttRow) => row.index >= range.start && row.index < range.end;
            // Both rows must be mounted, as in the original.
            if (!inView(from) || !inView(to)) continue;
            const a = boxes.get(fromKey);
            const b = boxes.get(toKey);
            if (!a || !b) continue;
            const y1 = lineY(from.task.kind, from.top, from.height, a.layout.height);
            const y2 = lineY(to.task.kind, to.top, to.height, b.layout.height);
            const between = y2 > y1 ? to.top : to.top + to.height;
            result.push({ dependency, fromKey, points: routeDependency(dependency.type, a.layout, b.layout, { between, from: y1, to: y2 }, reverse), toKey });
        }
        return result;
    });

    /** The strokes of the dependency lines the labels keep clear of, sorted from the inline start. */
    readonly strokes: Signal<readonly GanttStroke[]> = computed(() =>
        this.routes()
            .flatMap((route) => lineStrokes(route.points))
            .sort((a, b) => a.left - b.left)
    );

    /** The part of the content in view along the inline axis, `null` before the first measure. */
    readonly viewport: Signal<{ end: number; start: number } | null> = computed(() => {
        const width = this.viewportWidth();
        if (width <= 0) return null;
        const left = Math.abs(this.scrollLeft());
        return { end: left + width, start: left };
    });

    /** The root font size in px. */
    readonly rem: Signal<number> = this.remState.asReadonly();

    protected readonly lines = computed<readonly DependencyLine[]>(() => {
        const text = this.root.resolvedText();
        const axis = this.axis();
        const rtl = this.root.direction() === 'rtl';
        const selected = this.root.selectedKeys();
        const index = this.rowIndex();
        const word: Record<GanttLinkType, string> = { FF: text.finishToFinish, FS: text.finishToStart, SF: text.startToFinish, SS: text.startToStart };
        return this.routes().map(({ dependency, fromKey, points, toKey }) => {
            const from = index.get(fromKey)!;
            const to = index.get(toKey)!;
            return { fromKey, id: dependency.id, label: text.formatDependencyLabel(from.task.name, to.task.name, word[dependency.type]), points: polylinePoints(points, axis.width, rtl), related: selected.has(fromKey) || selected.has(toKey), toKey };
        });
    });

    // ---- state of gestures ----------------------------------------------------------------------------------------------------

    private readonly gestureState = signal<GanttGestureState | null>(null);
    readonly gesture: Signal<GanttGestureState | null> = this.gestureState.asReadonly();
    private readonly linkState = signal<GanttLinkState | null>(null);
    readonly link: Signal<GanttLinkState | null> = this.linkState.asReadonly();
    private readonly linkPointer = signal<{ x: number; y: number } | null>(null);
    private readonly feedbackState = signal<{ left: number; maxHeight: number; maxWidth: number; message: string; top: number } | null>(null);
    protected readonly feedback = this.feedbackState.asReadonly();
    private readonly tooltipState = signal<GanttTooltipPlacement | null>(null);
    readonly tooltip: Signal<GanttTooltipPlacement | null> = this.tooltipState.asReadonly();

    protected readonly gestureAttribute = computed(() => {
        const gesture = this.gestureState();
        return gesture ? (gesture.valid ? gesture.mode : 'invalid') : null;
    });

    readonly ghost: Signal<GanttGhostBox | null> = computed(() => {
        const gesture = this.gestureState();
        if (!gesture) return null;
        const row = this.rowIndex().get(gesture.key);
        if (!row) return null;
        const axis = this.axis();
        const env = this.root.formatEnv();
        const milestone = row.task.kind === 'milestone';
        const layout = layoutBar({ axis, finish: gesture.candidate.finish, kind: row.task.kind, progress: 0, rowHeight: row.height, segments: [], start: gesture.candidate.start });
        const rtl = this.root.direction() === 'rtl';
        const x = rtl ? axis.width - layout.left - layout.width : layout.left;
        const y = row.top + layout.top;
        const pointer = gesture.pointer;
        const left = (pointer ? pointer.x : layout.left) + 12;
        const physical = rtl ? axis.width - left : left;
        const formatter = (ms: number) => this.root.dateTime(ms);
        const range = `${formatter(gesture.candidate.start)} \u2013 ${formatter(gesture.candidate.finish)}`;
        const edgeMs = gesture.edge === 'start' ? gesture.candidate.start : gesture.candidate.finish;
        return {
            diamond: layout.diamond,
            height: layout.height,
            invalid: !gesture.valid,
            milestone,
            name: row.task.name,
            rowHeight: row.height,
            tooltip: {
                duration: elapsedText(gesture.candidate, env.text, env.locale),
                edge: gesture.mode === 'resize' ? formatter(edgeMs) : null,
                left: Math.max(0, physical),
                maxWidth: Math.max(80, axis.width - left - 8),
                range,
                top: Math.max(0, y - 28)
            },
            width: layout.width,
            x,
            y
        };
    });

    protected readonly preview = computed(() => {
        const link = this.linkState();
        const pointer = this.linkPointer();
        if (!link || !link.dragging || !pointer) return null;
        const row = this.rowIndex().get(link.fromKey);
        const bounds = row ? scheduleBounds(row.schedule) : null;
        if (!row || !bounds) return null;
        const layout = layoutBar({ axis: this.axis(), finish: bounds.finish, kind: row.task.kind, progress: 0, rowHeight: row.height, segments: [], start: bounds.start });
        const x = edgeX(layout, link.edge);
        const y = row.top + layout.top + layout.height / 2;
        const rtl = this.root.direction() === 'rtl';
        return {
            invalid: link.target !== null && !link.target.valid,
            points: polylinePoints(
                [
                    [x, y],
                    [pointer.x, pointer.y]
                ],
                this.axis().width,
                rtl
            )
        };
    });

    // ---- pending focus --------------------------------------------------------------------------------------------------------

    private readonly pendingBar = signal<string | null>(null);

    private teardown: (() => void) | null = null;
    private suppressClick = false;
    private dependencyOwner: string | null = null;

    constructor() {
        const off = this.workspace.register('timeline', this);
        this.destroyRef.onDestroy(() => {
            off();
            this.teardown?.();
        });
        effect(() => {
            if (this.scale() !== undefined && !SCALES.includes(this.scale() as GanttScale)) this.root.report([diagnostic('invalid-scale', this.root.resolvedText().invalidScale, { category: 'format', severity: 'warning' })]);
        });
        effect(() => {
            const width = this.cellWidth();
            if (!(typeof width === 'number' && Number.isFinite(width) && width > 0)) this.root.report([diagnostic('invalid-cell-width', this.root.resolvedText().invalidCellWidth, { category: 'format', severity: 'warning' })]);
        });
        effect(() => {
            const request = this.root.revealRequest();
            if (request) untracked(() => this.revealTask(request.ref));
        });
        effect(() => this.keepCenter());
        effect(() => {
            const request = this.root.focusRequest();
            if (!request || this.root.focusPane !== 'timeline') return;
            untracked(() => this.focusTask(request.ref));
        });
        afterNextRender(() => {
            if (!isPlatformBrowser(this.platformId)) return;
            const element = this.scroll()?.nativeElement;
            if (!element) return;
            const measure = (): void => {
                const width = Math.round(element.clientWidth);
                if (width !== this.viewportWidth()) this.viewportWidth.set(width);
            };
            measure();
            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(measure);
                observer.observe(element);
                this.destroyRef.onDestroy(() => observer.disconnect());
            }
            const meter = canvasTextMeter(() => getComputedStyle(element).font);
            if (meter) this.meterState.set(meter);
            const rem = parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize);
            if (Number.isFinite(rem) && rem > 0) this.remState.set(rem);
        });
        afterRenderEffect(() => {
            this.mounted();
            const key = this.pendingBar();
            if (key === null) return;
            const element = this.barElement(key);
            if (element) {
                element.focus({ preventScroll: true });
                untracked(() => this.pendingBar.set(null));
            }
        });
    }

    // ---- GanttTimelineApi -----------------------------------------------------------------------------------------------------

    focus(): { ok: boolean } {
        const stop = this.tabStop();
        if (stop !== null) {
            const row = this.rowIndex().get(stop);
            if (row) {
                this.focusTask(row.ref);
                return ok(undefined);
            }
        }
        const element = this.scroll()?.nativeElement;
        if (!element || !element.isConnected) return fail('invalid', [diagnostic('timeline-unavailable', this.root.resolvedText().timelineRequired, { category: 'capability' })]);
        element.focus();
        return ok(undefined);
    }

    reveal(task: GanttTaskRef): { ok: boolean } {
        const text = this.root.resolvedText();
        if (task.projectId !== this.root.projectId()) return fail('invalid', [diagnostic('outside-project', text.taskOutsideProject, { category: 'capability' })]);
        if (!this.rowIndex().has(taskKey(task))) return fail('invalid', [diagnostic('not-visible', text.taskNotVisible, { category: 'capability' })]);
        this.workspace.revealRow(task);
        this.revealTask(task);
        return ok(undefined);
    }

    focusTask(task: GanttTaskRef): void {
        const row = this.rowIndex().get(taskKey(task));
        if (!row) return;
        this.workspace.revealRow(task);
        this.scrollToTask(task);
        const key = taskKey(task);
        this.tabKey.set(key);
        this.pendingBar.set(key);
        const element = this.barElement(key);
        if (element) {
            element.focus({ preventScroll: true });
            this.pendingBar.set(null);
        }
    }

    // ---- DOM ------------------------------------------------------------------------------------------------------------------

    private barElement(key: string): HTMLElement | null {
        const row = this.rowIndex().get(key);
        const content = this.content()?.nativeElement;
        if (!row || !content) return null;
        const id = row.ref.taskId.replace(/["\\]/g, '\\$&');
        return content.querySelector<HTMLElement>(`p-gantt-timeline-row[data-task-id="${id}"] > .p-gantt-taskbar`);
    }

    private barOf(row: GanttRow) {
        const bounds = scheduleBounds(row.schedule);
        if (!bounds) return null;
        return layoutBar({ axis: this.axis(), finish: bounds.finish, kind: row.task.kind, progress: 0, rowHeight: row.height, segments: [], start: bounds.start });
    }

    /** Scrolls along the inline axis until a task's bar is in view. */
    private scrollToTask(task: GanttTaskRef): void {
        const row = this.rowIndex().get(taskKey(task));
        const bar = this.hscroll()?.nativeElement;
        if (!row || !bar) return;
        const layout = this.barOf(row);
        if (!layout) return;
        const left = Math.abs(bar.scrollLeft);
        const room = bar.clientWidth || this.viewportWidth();
        if (layout.left >= left && layout.left + layout.width <= left + room) return;
        const next = Math.max(0, layout.left - Math.max(24, room / 4));
        bar.scrollLeft = this.root.direction() === 'rtl' ? -next : next;
    }

    /** Reveals a task like the original: its start goes to the inline start edge of the viewport (a task without dates leaves the scroll as it is). */
    private revealTask(task: GanttTaskRef): void {
        const row = this.rowIndex().get(taskKey(task));
        const bar = this.hscroll()?.nativeElement;
        if (!row || !bar) return;
        const bounds = scheduleBounds(row.schedule);
        if (!bounds) return;
        const axis = this.axis();
        const next = Math.max(0, axis.reverse ? axis.toX(bounds.finish) : axis.toX(bounds.start));
        // What the viewer sees now is where the axis is anchored: a recentring would undo this.
        this.axisState = null;
        this.pendingCenter = null;
        bar.scrollLeft = this.root.direction() === 'rtl' ? -next : next;
    }

    /**
     * Keeps what the viewer looks at in place when the geometry of the axis changes (the scale, the width of a cell, the direction, the reverse of time, a longer axis in front):
     * the instant in the middle of the viewport before the change is put back in the middle after it.
     */
    private keepCenter(): void {
        const axis = this.axis();
        const width = this.viewportWidth();
        const left = Math.abs(this.scrollLeft());
        const direction = this.root.direction();
        const tasks = this.root.view() === 'tasks';
        untracked(() => {
            const before = this.axisState;
            const centerOf = (state: NonNullable<typeof before>): number => state.axis.toMs(Math.max(0, Math.min(state.axis.width, state.left + state.viewportWidth / 2)));
            if (!tasks || width <= 0) {
                if (before) this.pendingCenter ??= centerOf(before);
                return;
            }
            const state = { axis, direction, left, viewportWidth: width };
            this.axisState = state;
            if (!before || before.viewportWidth <= 0) return;
            const sameEdge = axis.reverse ? before.axis.end === axis.end : before.axis.start === axis.start;
            if (this.pendingCenter === null && sameEdge && before.axis.cellWidth === axis.cellWidth && before.axis.reverse === axis.reverse && before.direction === direction && before.axis.scale === axis.scale) return;
            this.pendingCenter ??= centerOf(before);
            afterNextRender(
                () => {
                    const instant = this.pendingCenter;
                    this.pendingCenter = null;
                    const bar = this.hscroll()?.nativeElement;
                    if (instant === null || !bar || !this.axisState) return;
                    const current = this.axis();
                    const next = Math.max(0, Math.min(current.width - this.viewportWidth(), current.toX(instant) - this.viewportWidth() / 2));
                    bar.scrollLeft = this.root.direction() === 'rtl' ? -next : next;
                },
                { injector: this.injector }
            );
        });
    }

    // ---- scrolling ------------------------------------------------------------------------------------------------------------

    protected onHScroll(): void {
        const bar = this.hscroll()?.nativeElement;
        if (!bar) return;
        const left = bar.scrollLeft;
        const header = this.headerScroll()?.nativeElement;
        const body = this.scroll()?.nativeElement;
        if (header && header.scrollLeft !== left) header.scrollLeft = left;
        if (body && body.scrollLeft !== left) body.scrollLeft = left;
        if (this.scrollLeft() !== left) this.scrollLeft.set(left);
    }

    protected onBodyScroll(): void {
        const bar = this.hscroll()?.nativeElement;
        const body = this.scroll()?.nativeElement;
        if (!bar || !body || bar.scrollLeft === body.scrollLeft) return;
        bar.scrollLeft = body.scrollLeft;
    }

    protected onWheel(event: WheelEvent): void {
        const bar = this.hscroll()?.nativeElement;
        if (!bar) return;
        const horizontal = event.shiftKey && event.deltaY !== 0 ? event.deltaY : Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
        if (horizontal === 0) return;
        event.preventDefault();
        bar.scrollLeft += horizontal;
    }

    // ---- helpers for the template ---------------------------------------------------------------------------------------------

    protected iso(ms: number): string {
        return new Date(ms).toISOString();
    }

    /** The payloads handed to a header definition, kept per tier cell: a fresh object on every check would re-render the definition forever (NG0103). */
    private readonly headerPayloads = new Map<string, Record<string, unknown>>();

    protected headerData(label: string, start: number, end: number): Record<string, unknown> {
        const key = `${start}|${end}|${label}`;
        let payload = this.headerPayloads.get(key);
        if (!payload) {
            if (this.headerPayloads.size > 2000) this.headerPayloads.clear();
            payload = { actions: this.root.actions, column: null, label, range: { end: this.iso(end), start: this.iso(start) }, region: 'timeline' };
            this.headerPayloads.set(key, payload);
        }
        return payload;
    }

    /** The pointer in timeline content coordinates: the inline offset and the offset from the top. */
    private contentPoint(event: { clientX: number; clientY: number }): { x: number; y: number } {
        const rect = this.content()?.nativeElement.getBoundingClientRect();
        if (!rect) return { x: 0, y: 0 };
        const rtl = this.root.direction() === 'rtl';
        return { x: rtl ? rect.right - event.clientX : event.clientX - rect.left, y: event.clientY - rect.top };
    }

    // ---- empty timeline -------------------------------------------------------------------------------------------------------

    private dateEvent(event: MouseEvent) {
        const target = event.target as HTMLElement | null;
        if (target?.closest('.p-gantt-taskbar, .p-gantt-link-create, .p-gantt-link, .p-gantt-link-hit, .p-gantt-link-feedback')) return null;
        const point = this.contentPoint(event);
        const axis = this.axis();
        const rows = this.root.rows();
        const index = rowAt(rows, point.y);
        const row = rows[index];
        return { at: formatInstant(Math.round(axis.toMs(point.x))), jsEvent: event, task: row ? row.ref : null, view: this.root.view() };
    }

    protected onBodyClick(event: MouseEvent): void {
        if (this.link() && !this.link()?.dragging) {
            const target = event.target as HTMLElement | null;
            if (!target?.closest('.p-gantt-taskbar, .p-gantt-link-create')) {
                this.cancelLink();
                return;
            }
        }
        const payload = this.dateEvent(event);
        if (payload) this.root.dateClick.emit(payload);
    }

    protected onBodyDblclick(event: MouseEvent): void {
        const payload = this.dateEvent(event);
        if (payload) this.root.dateDblclick.emit(payload);
    }

    // ---- dependency lines -----------------------------------------------------------------------------------------------------

    private dependencyOf(id: string): GanttReadonly<GanttDependencyRecord> | undefined {
        return this.root.snapshotSignal().model.dependencies.find((item) => item.id === id) as GanttReadonly<GanttDependencyRecord> | undefined;
    }

    protected onLineClick(event: MouseEvent, line: DependencyLine): void {
        const dependency = this.dependencyOf(line.id);
        if (!dependency) return;
        const element = (event.currentTarget as SVGElement | null)?.parentElement?.querySelector<HTMLElement>('.p-gantt-link') ?? null;
        this.root.linkClick.emit({ dependency, el: element, jsEvent: event, view: this.root.view() });
    }

    protected onLineDblclick(event: MouseEvent, line: DependencyLine): void {
        const dependency = this.dependencyOf(line.id);
        if (!dependency) return;
        const element = (event.currentTarget as SVGElement | null)?.parentElement?.querySelector<HTMLElement>('.p-gantt-link') ?? null;
        this.root.linkDblclick.emit({ dependency, el: element, jsEvent: event, view: this.root.view() });
    }

    protected onLineKeydown(event: KeyboardEvent, line: DependencyLine): void {
        if (event.defaultPrevented || event.isComposing) return;
        const owner = this.dependencyOwner;
        const mine = owner === null ? [] : this.lines().filter((item) => item.fromKey === owner || item.toKey === owner);
        const bracket = event.key === ']' ? 1 : event.key === '[' ? -1 : 0;
        if (bracket !== 0 && !event.ctrlKey && !event.metaKey && mine.length > 0) {
            event.preventDefault();
            const at = mine.findIndex((item) => item.id === line.id);
            const next = mine[(at + bracket + mine.length) % mine.length];
            this.focusLine(next.id);
            return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const dependency = this.dependencyOf(line.id);
            if (dependency) this.root.linkClick.emit({ dependency, el: event.currentTarget as HTMLElement | null, jsEvent: event, view: this.root.view() });
            return;
        }
        if (event.key === 'Escape' && owner !== null) {
            event.preventDefault();
            const row = this.rowIndex().get(owner);
            if (row) this.focusTask(row.ref);
        }
    }

    private focusLine(id: string): void {
        const element = this.content()?.nativeElement.querySelector<SVGElement>(`.p-gantt-link[data-dependency-id="${id.replace(/["\\]/g, '\\$&')}"]`);
        element?.focus();
    }

    // ---- tooltip --------------------------------------------------------------------------------------------------------------

    barEnter(event: MouseEvent, row: GanttRow): void {
        this.placeTooltip(event.currentTarget as HTMLElement, row);
        this.root.taskMouseenter.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    barLeave(event: MouseEvent, row: GanttRow): void {
        if (this.tooltipState()?.key === taskKey(row.ref) && document.activeElement !== event.currentTarget) this.tooltipState.set(null);
        this.root.taskMouseleave.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    private placeTooltip(bar: HTMLElement, row: GanttRow): void {
        if (typeof window === 'undefined') return;
        const rect = bar.getBoundingClientRect();
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - 120));
        const top = rect.bottom + 4;
        this.tooltipState.set({ key: taskKey(row.ref), left, maxHeight: Math.max(48, window.innerHeight - top - 8), maxWidth: Math.max(96, window.innerWidth - left - 8), top });
    }

    // ---- bars: focus, click, keys ---------------------------------------------------------------------------------------------

    barFocus(event: FocusEvent, row: GanttRow): void {
        this.root.focusPane = 'timeline';
        this.tabKey.set(taskKey(row.ref));
        this.dependencyOwner = taskKey(row.ref);
        if ((event.currentTarget as HTMLElement).matches(':focus-visible')) this.placeTooltip(event.currentTarget as HTMLElement, row);
    }

    barBlur(row: GanttRow): void {
        const key = taskKey(row.ref);
        if (this.tooltipState()?.key === key) this.tooltipState.set(null);
        const gesture = this.gestureState();
        if (gesture?.keyboard && gesture.key === key) this.endGesture(false, null);
    }

    barClick(event: MouseEvent, row: GanttRow): void {
        if (this.suppressClick) return;
        const link = this.linkState();
        if (link && !link.dragging) {
            void this.completeLink(link, row, null, event);
            return;
        }
        this.root.picker.click(row.ref, { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey });
        this.root.taskClick.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    barDblclick(event: MouseEvent, row: GanttRow): void {
        this.root.taskDblclick.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    barKeyup(event: KeyboardEvent, row: GanttRow): void {
        const gesture = this.gestureState();
        if (event.key === 'Alt' && gesture?.keyboard && gesture.key === taskKey(row.ref)) this.endGesture(true, event);
    }

    private editableRow(row: GanttRow): boolean {
        const status = row.schedule?.status;
        return this.root.canAuthor && (status === 'scheduled' || status === 'manual') && row.task.kind !== 'summary';
    }

    barKeydown(event: KeyboardEvent, row: GanttRow): void {
        if (event.defaultPrevented || event.isComposing) return;
        const target = event.target as HTMLElement | null;
        if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
        const ctrl = event.ctrlKey || event.metaKey;
        const key = taskKey(row.ref);
        const text = this.root.resolvedText();
        const gesture = this.gestureState();

        // A keyboard gesture in progress.
        if (gesture && gesture.key === key) {
            if (event.key === 'Escape') {
                event.preventDefault();
                this.endGesture(false, event);
                return;
            }
            if (event.key === 'Enter') {
                event.preventDefault();
                this.endGesture(true, event);
                return;
            }
        }
        if (event.key === 'Escape') {
            if (this.gestureState()) {
                event.preventDefault();
                this.endGesture(false, event);
                return;
            }
            if (this.linkState()) {
                event.preventDefault();
                this.cancelLink();
                return;
            }
            if (this.root.picker.clear()) {
                event.preventDefault();
                this.root.announce(text.selectionCleared);
            }
            return;
        }

        // Alt + arrows: move or resize by one snap step.
        if (event.altKey && !ctrl && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            event.preventDefault();
            if (this.linkState() || !this.editableRow(row)) return;
            const rtl = this.root.direction() === 'rtl';
            const reverse = this.root.timeDirection() === 'reverse';
            const laterIsRight = rtl === reverse;
            const steps: 1 | -1 = (event.key === 'ArrowRight') === laterIsRight ? 1 : -1;
            this.keyboardGesture(row, event.shiftKey && row.task.kind !== 'milestone' ? 'resize' : 'move', steps, event);
            return;
        }

        // Undo and redo.
        if (ctrl && !event.altKey && this.root.historyShortcuts() && !this.root.readOnly()) {
            const letter = event.key.toLowerCase();
            if (letter === 'z' && !event.shiftKey) {
                event.preventDefault();
                void this.root.actions.undo();
                return;
            }
            if (letter === 'y' || (letter === 'z' && event.shiftKey)) {
                event.preventDefault();
                void this.root.actions.redo();
                return;
            }
        }
        if (ctrl && event.key.toLowerCase() === 'a' && !event.altKey) {
            if (this.root.picker.selectAll()) event.preventDefault();
            return;
        }

        // Dependencies of the task.
        if ((event.key === ']' || event.key === '[') && !ctrl && !this.linkState()) {
            const mine = this.lines().filter((item) => item.fromKey === key || item.toKey === key);
            if (mine.length > 0) {
                event.preventDefault();
                this.dependencyOwner = key;
                this.focusLine((event.key === ']' ? mine[0] : mine[mine.length - 1]).id);
            }
            return;
        }

        // Activation.
        if (event.key === 'Enter' && !event.altKey && !ctrl) {
            event.preventDefault();
            const link = this.linkState();
            if (link && !link.dragging) {
                void this.completeLink(link, row, null, event);
                return;
            }
            this.root.picker.enter(row.ref);
            this.root.taskClick.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
            return;
        }
        if ((event.key === ' ' || event.key === 'Spacebar') && !ctrl && !event.altKey) {
            event.preventDefault();
            const link = this.linkState();
            if (link && !link.dragging) {
                void this.completeLink(link, row, null, event);
                return;
            }
            if (!this.root.picker.space(row.ref)) this.root.taskClick.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
            return;
        }
        if (event.key === 'F2') {
            if (!this.root.readOnly()) {
                event.preventDefault();
                void this.root.actions.edit(row.ref);
            }
            return;
        }

        // Navigation.
        const rows = this.root.rows();
        const next = timelineNavigate(row.index, rows.length, { alt: event.altKey, ctrl, key: event.key, shift: event.shiftKey });
        if (next === null) return;
        event.preventDefault();
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') return;
        const direction = next >= row.index ? 1 : -1;
        let index = next;
        while (index >= 0 && index < rows.length && !scheduleBounds(rows[index].schedule)) index += direction;
        const destination = rows[index] ?? (event.key === 'Home' || event.key === 'End' ? row : undefined);
        if (!destination) return;
        if (event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) this.root.picker.extendTo(destination.ref);
        this.focusTask(destination.ref);
    }

    // ---- gestures: move and resize --------------------------------------------------------------------------------------------

    private baseEvent(row: GanttRow, element: HTMLElement | null, jsEvent: GanttTaskGestureEvent['jsEvent'], gesture: GanttGestureState, phase: 'start' | 'move' | 'stop', cancelled: boolean): GanttTaskGestureEvent | GanttTaskResizeEvent {
        const span = (value: GanttSpan) => ({ finish: formatInstant(value.finish), start: formatInstant(value.start) });
        const base = { ...this.root.taskEvent(row, element, jsEvent), before: span(gesture.before), cancelled, phase, preview: cancelled ? null : span(gesture.candidate) };
        return gesture.mode === 'resize' ? ({ ...base, edge: gesture.edge ?? 'finish' } as GanttTaskResizeEvent) : (base as GanttTaskGestureEvent);
    }

    private emitGesture(gesture: GanttGestureState, phase: 'start' | 'move' | 'stop', jsEvent: GanttTaskGestureEvent['jsEvent'] | null, cancelled = false): void {
        const row = this.rowIndex().get(gesture.key);
        if (!row) return;
        const event = this.baseEvent(row, this.barElement(gesture.key), (jsEvent ?? new Event('gesture')) as GanttTaskGestureEvent['jsEvent'], gesture, phase, cancelled);
        if (gesture.mode === 'move') (phase === 'start' ? this.root.taskDragStart : phase === 'move' ? this.root.taskDrag : this.root.taskDragStop).emit(event);
        else (phase === 'start' ? this.root.taskResizeStart : phase === 'move' ? this.root.taskResize : this.root.taskResizeStop).emit(event as GanttTaskResizeEvent);
    }

    private spanOf(row: GanttRow): GanttSpan | null {
        return scheduleBounds(row.schedule);
    }

    barPointerDown(event: PointerEvent, row: GanttRow, mode: 'move' | 'resize', edge: 'start' | 'finish' | null): void {
        if (event.button !== 0 || !this.editableRow(row) || this.gestureState() || this.linkState() || this.teardown) return;
        if (mode === 'resize' && row.task.kind === 'milestone') return;
        const pending: PendingGesture = { edge, mode, pointerId: event.pointerId, pointerType: event.pointerType, row, startX: event.clientX, startY: event.clientY };
        this.watchGesture(pending, event.currentTarget as HTMLElement);
    }

    private watchGesture(pending: PendingGesture, element: HTMLElement): void {
        const key = taskKey(pending.row.ref);
        const before = this.spanOf(pending.row);
        if (!before) return;
        const start = this.contentPoint({ clientX: pending.startX, clientY: pending.startY });
        let started = false;
        let hold: ReturnType<typeof setTimeout> | null = null;
        const touch = pending.pointerType === 'touch';
        const begin = (jsEvent: PointerEvent | null): void => {
            if (started) return;
            started = true;
            if (hold) clearTimeout(hold);
            element.classList.add('p-gantt-gesture-pending');
            element.classList.remove('p-gantt-gesture-pending');
            const state: GanttGestureState = { before, candidate: before, edge: pending.mode === 'resize' ? pending.edge : null, key, keyboard: false, mode: pending.mode, pointer: start, ref: pending.row.ref, valid: true };
            this.gestureState.set(state);
            this.emitGesture(state, 'start', jsEvent ?? null);
            this.root.announce(
                pending.mode === 'move'
                    ? this.root.resolvedText().formatGestureMoveStart(pending.row.task.name, this.root.dateTime(before.start), this.root.dateTime(before.finish), elapsedText(before, this.root.resolvedText(), this.root.formatEnv().locale))
                    : this.root.resolvedText().formatGestureResizeStart(pending.row.task.name, this.root.dateTime(pending.edge === 'start' ? before.start : before.finish))
            );
        };
        if (touch) hold = setTimeout(() => begin(null), HOLD_MS);
        const move = (next: PointerEvent): void => {
            if (next.pointerId !== pending.pointerId) return;
            if (!started) {
                if (Math.hypot(next.clientX - pending.startX, next.clientY - pending.startY) < DRAG_THRESHOLD) return;
                if (touch) {
                    // Moved before the hold: the touch scrolls.
                    finish(false, null);
                    return;
                }
                begin(next);
            }
            next.preventDefault();
            const point = this.contentPoint(next);
            const axis = this.axis();
            const candidate = pending.mode === 'move' ? moveSpan(before, point.x - start.x, axis) : resizeSpan(before, pending.edge ?? 'finish', point.x, axis);
            const current = this.gestureState();
            if (!current) return;
            const state: GanttGestureState = { ...current, candidate, pointer: point, valid: validSpan(candidate, pending.row.task.kind) };
            this.gestureState.set(state);
            this.emitGesture(state, 'move', next);
        };
        const key2 = (next: KeyboardEvent): void => {
            if (next.key !== 'Escape') return;
            next.preventDefault();
            next.stopPropagation();
            finish(false, null);
        };
        const up = (next: PointerEvent): void => {
            if (next.pointerId !== pending.pointerId) return;
            finish(next.type === 'pointerup', next);
        };
        const finish = (submit: boolean, jsEvent: PointerEvent | null): void => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', up);
            document.removeEventListener('keydown', key2, true);
            if (hold) clearTimeout(hold);
            this.teardown = null;
            if (started) {
                this.suppressClick = true;
                setTimeout(() => (this.suppressClick = false), 0);
                this.endGesture(submit, jsEvent);
            }
        };
        document.addEventListener('pointermove', move, { passive: false });
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
        document.addEventListener('keydown', key2, true);
        this.teardown = () => finish(false, null);
    }

    /** A keyboard step of a move or resize: it starts the gesture on the first step and moves its candidate on the next ones. */
    private keyboardGesture(row: GanttRow, mode: 'move' | 'resize', steps: 1 | -1, jsEvent: KeyboardEvent): void {
        const key = taskKey(row.ref);
        const reverseProject = this.root.snapshotSignal().model.projects.find((item) => item.id === row.ref.projectId)?.direction === 'backward';
        const edge: 'start' | 'finish' | null = mode === 'resize' ? (reverseProject ? 'start' : 'finish') : null;
        let state = this.gestureState();
        if (!state || state.key !== key) {
            const before = this.spanOf(row);
            if (!before) return;
            state = { before, candidate: before, edge, keyboard: true, key, mode, pointer: null, ref: row.ref, valid: true };
            this.gestureState.set(state);
            this.emitGesture(state, 'start', jsEvent);
        }
        const axis = this.axis();
        const candidate = state.mode === 'move' ? stepMove(state.candidate, steps, axis) : stepResize(state.candidate, state.edge ?? 'finish', steps, axis);
        const next: GanttGestureState = { ...state, candidate, valid: validSpan(candidate, row.task.kind) };
        this.gestureState.set(next);
        this.emitGesture(next, 'move', jsEvent);
        const text = this.root.resolvedText();
        this.root.announce(text.formatGesturePreview(`${this.root.dateTime(candidate.start)} \u2013 ${this.root.dateTime(candidate.finish)}`, elapsedText(candidate, text, this.root.formatEnv().locale)));
    }

    /** Ends the running gesture: a submitted valid candidate becomes one transaction. */
    private endGesture(submit: boolean, jsEvent: PointerEvent | KeyboardEvent | null): void {
        const gesture = this.gestureState();
        if (!gesture) return;
        const row = this.rowIndex().get(gesture.key);
        this.gestureState.set(null);
        const text = this.root.resolvedText();
        const cancelled = !submit || !gesture.valid;
        this.emitGesture(gesture, 'stop', jsEvent, cancelled);
        if (!row) return;
        if (!submit) {
            this.root.announce(gesture.mode === 'move' ? text.gestureMoveCancelled : text.gestureResizeCancelled);
            return;
        }
        if (!gesture.valid) {
            this.root.announce(text.reversedTaskDates);
            return;
        }
        if (sameSpan(gesture.candidate, gesture.before)) {
            this.root.announce(text.unchangedTaskDates);
            return;
        }
        const commands = gestureCommands(row.task, row.ref, gesture.mode, gesture.edge, gesture.before, gesture.candidate);
        this.root.announce(text.applyingTaskChange);
        void this.root.actions.execute(commands).then((result) => {
            if (result.status === 'committed' || result.status === 'pending') {
                const range = `${this.root.dateTime(gesture.candidate.start)} \u2013 ${this.root.dateTime(gesture.candidate.finish)}`;
                this.root.announce(
                    gesture.mode === 'move' ? text.formatGestureMoveComplete(range, row.task.mode === 'auto' ? text.gestureManualStart : '') : text.formatGestureResizeComplete(range, row.task.mode === 'auto' ? text.gestureManualStart : '')
                );
            }
        });
    }

    // ---- gestures: dependencies -----------------------------------------------------------------------------------------------

    linkPointerDown(event: PointerEvent, row: GanttRow, edge: 'start' | 'finish'): void {
        if (event.button !== 0 || this.gestureState() || this.root.readOnly() || (!linkable(this.root.snapshotSignal().model, row.ref) && false)) return;
        event.stopPropagation();
        event.preventDefault();
        const fromKey = taskKey(row.ref);
        const origin = { x: event.clientX, y: event.clientY };
        const pointerId = event.pointerId;
        let dragging = false;
        const model = () => this.root.snapshotSignal().model;
        const move = (next: PointerEvent): void => {
            if (next.pointerId !== pointerId) return;
            if (!dragging) {
                if (Math.hypot(next.clientX - origin.x, next.clientY - origin.y) < DRAG_THRESHOLD) return;
                dragging = true;
                this.linkState.set({ dragging: true, edge, from: row.ref, fromKey, target: null });
            }
            next.preventDefault();
            this.linkPointer.set(this.contentPoint(next));
            const hit = this.hitTest(next);
            const verdict = hit ? this.linkVerdict(row.ref, edge, hit.row.ref, hit.edge) : null;
            const current = this.linkState();
            if (current) this.linkState.set({ ...current, target: hit && verdict ? { key: taskKey(hit.row.ref), valid: verdict.valid } : null });
            const message = verdict ? verdict.message : this.root.resolvedText().dependencyDropTarget;
            this.showFeedback(message, next);
        };
        const key = (next: KeyboardEvent): void => {
            if (next.key !== 'Escape') return;
            next.preventDefault();
            next.stopPropagation();
            end(null);
        };
        const up = (next: PointerEvent): void => {
            if (next.pointerId !== pointerId) return;
            end(next);
        };
        const end = (finish: PointerEvent | null): void => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', up);
            document.removeEventListener('keydown', key, true);
            this.teardown = null;
            if (!dragging) return;
            this.suppressClick = true;
            setTimeout(() => (this.suppressClick = false), 0);
            const state = this.linkState();
            this.linkState.set(null);
            this.linkPointer.set(null);
            this.feedbackState.set(null);
            if (!finish || !state) return;
            const hit = this.hitTest(finish);
            if (!hit) return;
            void this.completeLink({ ...state, dragging: false }, hit.row, hit.edge, finish);
            void model;
        };
        document.addEventListener('pointermove', move, { passive: false });
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
        document.addEventListener('keydown', key, true);
        this.teardown = () => end(null);
    }

    linkClick(event: MouseEvent, row: GanttRow, edge: 'start' | 'finish'): void {
        event.stopPropagation();
        if (this.suppressClick) return;
        const link = this.linkState();
        if (link && !link.dragging) {
            if (link.fromKey === taskKey(row.ref) && link.edge === edge) this.cancelLink();
            else void this.completeLink(link, row, edge, event);
            return;
        }
        this.linkState.set({ dragging: false, edge, from: row.ref, fromKey: taskKey(row.ref), target: null });
        this.root.announce(this.root.resolvedText().dependencyDropTarget);
    }

    linkKeydown(event: KeyboardEvent, row: GanttRow): void {
        if (event.key === 'Escape' && this.linkState()) {
            event.preventDefault();
            event.stopPropagation();
            this.cancelLink();
            const element = this.barElement(taskKey(row.ref));
            element?.focus({ preventScroll: true });
        }
    }

    private cancelLink(): void {
        this.linkState.set(null);
        this.linkPointer.set(null);
        this.feedbackState.set(null);
    }

    /** The task and the handle under a pointer. */
    private hitTest(event: PointerEvent): { edge: 'start' | 'finish' | null; row: GanttRow } | null {
        if (typeof document === 'undefined') return null;
        const element = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
        const holder = element?.closest('p-gantt-timeline-row') as HTMLElement | null;
        if (!holder || !this.content()?.nativeElement.contains(holder)) return null;
        const id = holder.getAttribute('data-task-id');
        const row = id === null ? undefined : this.root.rows().find((item) => item.ref.taskId === id);
        if (!row) return null;
        const handle = element?.closest('.p-gantt-link-create');
        const edge = handle?.classList.contains('p-gantt-link-create-start') ? 'start' : handle?.classList.contains('p-gantt-link-create-finish') ? 'finish' : null;
        if (!handle && !element?.closest('.p-gantt-taskbar')) return null;
        return { edge, row };
    }

    /** The dependency a drag from `edge` of `from` to `to` would create (`edge` of the target, or the facing one), or why not. */
    private linkVerdict(from: GanttTaskRef, edge: 'start' | 'finish', to: GanttTaskRef, toEdge: 'start' | 'finish' | null): { dependency: GanttDependencyRecord | null; message: string; valid: boolean } {
        const text = this.root.resolvedText();
        const model = this.root.snapshotSignal().model;
        if (sameTask(from, to)) return { dependency: null, message: text.dependencySelfLink, valid: false };
        if (!linkable(model, from) || !linkable(model, to)) return { dependency: null, message: text.dependencySummaryTarget, valid: false };
        // A handle on the finish side starts from the predecessor; on the start side, it ends at the successor.
        const facing = toEdge ?? (edge === 'finish' ? 'start' : 'finish');
        const [predecessor, successor] = edge === 'finish' ? [from, to] : [to, from];
        const predecessorEdge = edge === 'finish' ? 'finish' : facing;
        const successorEdge = edge === 'finish' ? facing : 'start';
        const type = (Object.keys(LINK_EDGES) as GanttLinkType[]).find((candidate) => LINK_EDGES[candidate][0] === predecessorEdge && LINK_EDGES[candidate][1] === successorEdge) ?? 'FS';
        if (linkBetween(model, predecessor, successor)) return { dependency: null, message: text.tasksAlreadyLinked, valid: false };
        const dependency = { ...finishToStart(predecessor, successor, newGanttId()), type } as GanttDependencyRecord;
        return { dependency, message: text.releaseToCreateDependency, valid: true };
    }

    private showFeedback(message: string, event: { clientX: number; clientY: number }): void {
        if (typeof window === 'undefined') return;
        const left = Math.min(event.clientX + 12, window.innerWidth - 120);
        const top = event.clientY + 16;
        this.feedbackState.set({ left, maxHeight: Math.max(32, window.innerHeight - top - 8), maxWidth: Math.max(96, window.innerWidth - left - 8), message, top });
        this.root.announce(message);
    }

    private async completeLink(link: GanttLinkState, row: GanttRow, edge: 'start' | 'finish' | null, event: MouseEvent | PointerEvent | KeyboardEvent): Promise<void> {
        this.cancelLink();
        const verdict = this.linkVerdict(link.from, link.edge, row.ref, edge);
        const text = this.root.resolvedText();
        if (!verdict.valid || !verdict.dependency) {
            this.root.announce(verdict.message);
            return;
        }
        this.root.announce(text.creatingDependency);
        const result = await this.root.actions.createDependency(verdict.dependency, event);
        if (result.status === 'committed' || result.status === 'pending') this.root.announce(text.formatLinksCreated(1, '1'));
    }
}
