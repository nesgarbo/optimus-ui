import { ChangeDetectionStrategy, Component, InjectionToken, computed, inject, input, type Signal } from '@angular/core';
import type { GanttBaselineRecord, GanttReadonly, GanttTaskRef, GanttTaskbarShell } from '@openng/optimus-ui/types/gantt';
import type { GanttAxis } from './gantt-axis';
import { GANTT_TASKBAR_CONTEXT, type GanttRow } from './gantt-context';
import { ownCompletion, plainInstant, scheduleBounds, taskbarLabel } from './gantt-format';
import { isShortBar, layoutBar, layoutLabel, linkHandleOffsets, type GanttStroke, type GanttTextMeter } from './gantt-geometry';
import type { GanttSpan } from './gantt-gestures';
import { GanttDefOutlet } from './gantt-outlet';
import { GanttRoot } from './gantt-root';
import { GanttTooltipOutlet } from './gantt-tooltip';
import { taskKey } from './gantt-rows';

/** A move or resize in progress. */
export interface GanttGestureState {
    readonly before: GanttSpan;
    readonly candidate: GanttSpan;
    readonly edge: 'start' | 'finish' | null;
    readonly keyboard: boolean;
    readonly key: string;
    readonly mode: 'move' | 'resize';
    /** The pointer in timeline content coordinates (inline x, y), when a pointer drives the gesture. */
    readonly pointer: { readonly x: number; readonly y: number } | null;
    readonly ref: GanttTaskRef;
    readonly valid: boolean;
}

/** A dependency being created, by pointer drag or in the pressed (click) mode. */
export interface GanttLinkState {
    readonly dragging: boolean;
    readonly edge: 'start' | 'finish';
    readonly from: GanttTaskRef;
    readonly fromKey: string;
    /** The task under the pointer and whether a link to it is allowed. */
    readonly target: { readonly key: string; readonly valid: boolean } | null;
}

/** Where the default tooltip of a bar is shown. */
export interface GanttTooltipPlacement {
    readonly key: string;
    readonly left: number;
    readonly maxHeight: number;
    readonly maxWidth: number;
    readonly top: number;
}

/** The ghost of a gesture, in timeline content coordinates. */
export interface GanttGhostBox {
    readonly diamond: number;
    readonly height: number;
    readonly invalid: boolean;
    readonly milestone: boolean;
    readonly name: string;
    readonly rowHeight: number;
    /** The tooltip text parts: the moved edge (resize) or the whole range (move), then the length. */
    readonly tooltip: { readonly duration: string; readonly edge: string | null; readonly left: number; readonly maxWidth: number; readonly range: string; readonly top: number };
    readonly width: number;
    readonly x: number;
    readonly y: number;
}

/** What a taskbar row asks of its Timeline. */
export interface GanttTimelineHost {
    readonly axis: Signal<GanttAxis>;
    readonly baselines: Signal<readonly GanttReadonly<GanttBaselineRecord>[]>;
    readonly gesture: Signal<GanttGestureState | null>;
    readonly ghost: Signal<GanttGhostBox | null>;
    readonly link: Signal<GanttLinkState | null>;
    readonly meter: Signal<GanttTextMeter>;
    readonly rem: Signal<number>;
    readonly strokes: Signal<readonly GanttStroke[]>;
    readonly viewport: Signal<{ end: number; start: number } | null>;
    readonly rollups: Signal<ReadonlyMap<string, number | null>>;
    readonly tabStop: Signal<string | null>;
    readonly taskbarShell: Signal<GanttTaskbarShell>;
    readonly tooltip: Signal<GanttTooltipPlacement | null>;
    barBlur(row: GanttRow): void;
    barClick(event: MouseEvent, row: GanttRow): void;
    barDblclick(event: MouseEvent, row: GanttRow): void;
    barEnter(event: MouseEvent, row: GanttRow): void;
    barFocus(event: FocusEvent, row: GanttRow): void;
    barKeydown(event: KeyboardEvent, row: GanttRow): void;
    barKeyup(event: KeyboardEvent, row: GanttRow): void;
    barLeave(event: MouseEvent, row: GanttRow): void;
    barPointerDown(event: PointerEvent, row: GanttRow, mode: 'move' | 'resize', edge: 'start' | 'finish' | null): void;
    linkClick(event: MouseEvent, row: GanttRow, edge: 'start' | 'finish'): void;
    linkKeydown(event: KeyboardEvent, row: GanttRow): void;
    linkPointerDown(event: PointerEvent, row: GanttRow, edge: 'start' | 'finish'): void;
}

/** The Timeline a row belongs to. */
export const GANTT_TIMELINE = new InjectionToken<GanttTimelineHost>('GANTT_TIMELINE');

const percent = (progress: number, locale: string): string => {
    try {
        return new Intl.NumberFormat(locale, { maximumFractionDigits: 0, style: 'percent' }).format(progress / 100);
    } catch {
        return `${Math.round(progress)}%`;
    }
};

/**
 * The row of the Timeline of one task: its bar (with the segments, the progress, the label, the resize handles), the tooltip, the two dependency handles and the baselines.
 * A task with no schedule shows its name and status instead.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-timeline-row',
    standalone: true,
    imports: [GanttDefOutlet, GanttTooltipOutlet],
    template: `
        @if (bar(); as b) {
            <div
                [class]="taskbarClass()"
                role="button"
                [attr.data-kind]="row().task.kind"
                [attr.tabindex]="timeline.tabStop() === key() ? 0 : -1"
                [attr.data-start]="plainInstant(row().schedule?.start)"
                [attr.data-finish]="plainInstant(row().schedule?.finish)"
                [attr.aria-label]="label()"
                [attr.aria-pressed]="selected()"
                [attr.aria-describedby]="tooltipId()"
                [style.inset-inline-start.px]="b.layout.left"
                [style.width.px]="b.layout.width"
                [style.height.px]="b.layout.height"
                [style.top.px]="b.layout.top"
                [style.--_p-gantt-diamond-size]="b.layout.diamond + 'px'"
                (pointerdown)="timeline.barPointerDown($event, row(), 'move', null)"
                (click)="timeline.barClick($event, row())"
                (dblclick)="timeline.barDblclick($event, row())"
                (keydown)="timeline.barKeydown($event, row())"
                (keyup)="timeline.barKeyup($event, row())"
                (focus)="timeline.barFocus($event, row())"
                (blur)="timeline.barBlur(row())"
                (mouseenter)="timeline.barEnter($event, row())"
                (mouseleave)="timeline.barLeave($event, row())"
            >
                @if (shellNone()) {
                    <span [class]="root.cx('taskbarPaint')">
                        <span [class]="root.cx('taskbarArtwork')">
                            <ng-container [pGanttDefOutlet]="def()!.template" [pGanttDefOutletToken]="barToken" [pGanttDefOutletData]="barData()" />
                        </span>
                    </span>
                } @else {
                    @if (b.layout.segments.length > 0) {
                        @for (segment of b.layout.segments; track segment.segmentId) {
                            <span aria-hidden="true" [class]="root.cx('barShape', { segment: true })" [attr.data-segment-id]="segment.segmentId" [style.inset-inline-start.px]="segment.start" [style.width.px]="segment.width">
                                <span [class]="root.cx('progress')" [style.width.%]="segment.progress"></span>
                            </span>
                        }
                    } @else {
                        <span aria-hidden="true" [class]="root.cx('barShape')"><span [class]="root.cx('progress')" [style.width.%]="progress()"></span></span>
                    }
                    <span [class]="root.cx('taskbarContent')" [style.--_p-gantt-label-offset]="b.label.offset + 'px'" [style.--_p-gantt-label-width]="b.label.width + 'px'">
                        <span [class]="root.cx('taskbarLabel')">
                            @if (def(); as d) {
                                <ng-container [pGanttDefOutlet]="d.template" [pGanttDefOutletToken]="barToken" [pGanttDefOutletData]="barData()" />
                            } @else {
                                {{ ' ' + row().task.name + ' ' }}
                            }
                        </span>
                    </span>
                }
                @if (resizable()) {
                    <span data-edge="start" aria-hidden="true" [class]="root.cx('resizeStart')" style="inset-inline: 0px auto" (pointerdown)="resizeDown($event, 'start')"></span>
                    <span data-edge="finish" aria-hidden="true" [class]="root.cx('resizeFinish')" style="inset-inline: auto 0px" (pointerdown)="resizeDown($event, 'finish')"></span>
                }
            </div>
            <span
                [class]="root.cx('tooltip', { builtin: !tooltipDef() })"
                role="tooltip"
                data-slot="gantt-task-tooltip"
                [id]="tooltipId()"
                [style.max-width]="placement() ? 'min(28rem, ' + placement()!.maxWidth + 'px)' : null"
                [style.max-height.px]="placement()?.maxHeight"
                [style.left.px]="placement()?.left"
                [style.top.px]="placement()?.top"
            >
                @if (tooltipDef()) {
                    <gantt-tooltip-outlet [task]="row().ref" [text]="label()" />
                } @else {
                    {{ ' ' + label() + ' ' }}
                }
            </span>
            @if (linkable()) {
                <button
                    type="button"
                    tabindex="-1"
                    [class]="root.cx('linkCreate', { edge: 'finish', reverse: b.handles.reverse })"
                    [attr.aria-label]="handleLabel()"
                    [attr.aria-pressed]="pressed('finish')"
                    [style.inset-inline]="b.handles.finish + 'px auto'"
                    (pointerdown)="timeline.linkPointerDown($event, row(), 'finish')"
                    (click)="timeline.linkClick($event, row(), 'finish')"
                    (keydown)="timeline.linkKeydown($event, row())"
                >
                    <svg data-p-icon="plus" aria-hidden="true" [class]="root.cx('linkIcon') + ' p-icon p-icon-plus'" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10 4V16M4 10H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                    </svg>
                </button>
                <button
                    type="button"
                    tabindex="-1"
                    [class]="root.cx('linkCreate', { edge: 'start', reverse: b.handles.reverse })"
                    [attr.aria-label]="handleLabel()"
                    [attr.aria-pressed]="pressed('start')"
                    [style.inset-inline]="b.handles.start + 'px auto'"
                    (pointerdown)="timeline.linkPointerDown($event, row(), 'start')"
                    (click)="timeline.linkClick($event, row(), 'start')"
                    (keydown)="timeline.linkKeydown($event, row())"
                >
                    <svg data-p-icon="plus" aria-hidden="true" [class]="root.cx('linkIcon') + ' p-icon p-icon-plus'" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10 4V16M4 10H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                    </svg>
                </button>
            }
            @if (baselineMarks().length > 0) {
                <div [class]="root.cx('baselines')" [style.inset-block-start.px]="b.layout.top + b.layout.height">
                    @for (mark of baselineMarks(); track mark.id) {
                        <span role="img" [class]="root.cx('baseline')" [attr.data-baseline-id]="mark.id" [attr.aria-label]="mark.name" [style.margin-inline-start.px]="mark.start" [style.width.px]="mark.width"></span>
                    }
                </div>
            }
        } @else {
            <span [class]="root.cx('unscheduled')">{{ unscheduledText() }}</span>
        }
    `,
    host: {
        '[class]': 'root.cx("timelineRow", { selected: selected() })',
        '[attr.data-task-id]': 'row().ref.taskId',
        '[style.height.px]': 'row().height',
        '[style.top.px]': 'row().top',
        '[style.--_p-gantt-row-height]': 'row().height + "px"'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttTimelineRow {
    protected readonly root = inject(GanttRoot);
    protected readonly timeline = inject(GANTT_TIMELINE);
    protected readonly plainInstant = plainInstant;

    /**
     * The row this element draws.
     * @group Props
     */
    readonly row = input.required<GanttRow>();

    protected readonly barToken = GANTT_TASKBAR_CONTEXT;

    protected readonly key = computed(() => taskKey(this.row().ref));
    protected readonly selected = computed(() => this.root.selectedKeys().has(this.key()));

    protected readonly progress = computed(() => {
        const row = this.row();
        const own = ownCompletion(row.task);
        if (own !== null) return own;
        if (row.task.kind !== 'summary') return 0;
        const model = this.root.snapshotSignal().model;
        const project = model.projects.find((item) => item.id === row.ref.projectId);
        if (project?.settings.physicalRollup === 'none') return 0;
        return Math.min(100, Math.max(0, this.timeline.rollups().get(row.ref.taskId) ?? 0));
    });

    protected readonly bar = computed(() => {
        const row = this.row();
        const bounds = scheduleBounds(row.schedule);
        if (!bounds) return null;
        const axis = this.timeline.axis();
        const segments = (row.task.kind === 'task' ? (row.schedule?.segments ?? []) : []).map((segment) => ({ finish: Date.parse(segment.range.end), id: segment.segmentId, start: Date.parse(segment.range.start) }));
        const layout = layoutBar({ axis, finish: bounds.finish, kind: row.task.kind, progress: this.progress(), rowHeight: row.height, segments, start: bounds.start });
        const shellNone = this.shellNone();
        const label = layoutLabel({
            handles: this.linkable(),
            kind: row.task.kind,
            layout,
            meter: this.timeline.meter(),
            plain: !this.def(),
            rem: this.timeline.rem(),
            rowHeight: row.height,
            rowTop: row.top,
            strokes: this.timeline.strokes(),
            text: row.task.name,
            viewport: this.timeline.viewport()
        });
        return { handles: linkHandleOffsets(layout, row.height), label: shellNone ? { ...label, offset: 0, width: 0 } : label, layout, shellNone };
    });

    protected readonly def = computed(() => this.root.defs.resolve('taskbar', this.row().task.kind));
    protected readonly tooltipDef = computed(() => this.root.defs.resolve('tooltip', this.row().task.kind));
    protected readonly shellNone = computed(() => {
        const def = this.def();
        if (!def) return false;
        return (def.shell?.() ?? this.timeline.taskbarShell()) === 'none';
    });

    protected readonly label = computed(() => {
        const row = this.row();
        const env = this.root.formatEnv();
        const progress = this.progress();
        const rollup = this.timeline.rollups().get(row.ref.taskId) ?? null;
        if (this.root.text().formatTaskLabel) return env.text.formatTaskLabel(row.task, row.schedule, { formattedProgress: percent(progress, env.locale), progress, rollupProgress: row.task.kind === 'summary' ? rollup : null });
        return taskbarLabel(row.task, row.schedule, progress, this.root.snapshotSignal().model, env);
    });

    protected readonly unscheduledText = computed(() => {
        const env = this.root.formatEnv();
        return env.text.formatUnscheduledTask(this.row().task.name, env.text.formatTaskStatus(this.row().schedule?.status ?? 'pending'));
    });

    protected readonly tooltipId = computed(() => `${this.root.uid}-task-${encodeURIComponent(JSON.stringify(this.row().ref.taskId))}`);
    protected readonly placement = computed(() => {
        const placement = this.timeline.tooltip();
        return placement && placement.key === this.key() ? placement : null;
    });

    /** Whether the bar can be edited by pointer: tasks and milestones with dates, in an editable plan. */
    private readonly editable = computed(() => {
        const status = this.row().schedule?.status;
        return this.root.canAuthor && (status === 'scheduled' || status === 'manual') && this.row().task.kind !== 'summary';
    });
    protected readonly resizable = computed(() => this.editable() && this.row().task.kind !== 'milestone');
    protected readonly linkable = computed(() => this.root.canAuthor && this.row().task.kind !== 'summary' && scheduleBounds(this.row().schedule) !== null);

    protected readonly handleLabel = computed(() => this.root.resolvedText().formatDependencyHandleLabel(this.root.resolvedText().createDependency, this.row().task.name));

    protected readonly taskbarClass = computed(() => {
        const bar = this.bar();
        const gesture = this.timeline.gesture();
        const link = this.timeline.link();
        const target = link?.target?.key === this.key() ? link.target : null;
        return this.root.cx('taskbar', {
            kind: this.row().task.kind === 'summary' ? 'summary' : this.row().task.kind === 'milestone' ? 'milestone' : 'task',
            labelHidden: bar && !bar.shellNone ? bar.label.hidden : false,
            linkInvalidTarget: target ? !target.valid : false,
            linkTarget: target !== null,
            placement: bar && !bar.shellNone ? bar.label.placement : undefined,
            plain: !this.def(),
            recovered: bar && !bar.shellNone ? bar.label.recovered : false,
            shellNone: this.shellNone(),
            short: bar ? isShortBar(bar.layout, this.row().task.kind) : false,
            source: gesture?.key === this.key(),
            split: (bar?.layout.segments.length ?? 0) > 0
        });
    });

    protected readonly barData = computed<Record<string, unknown>>(() => {
        const row = this.row();
        const bar = this.bar();
        const rollup = row.task.kind === 'summary' ? (this.timeline.rollups().get(row.ref.taskId) ?? null) : null;
        return {
            accessibleLabel: this.label(),
            actions: this.root.actions,
            layout: bar ? { height: bar.layout.height, segments: bar.layout.segments, timeDirection: bar.layout.timeDirection, width: bar.layout.width } : { height: 0, segments: [], timeDirection: 'forward', width: 0 },
            progress: this.progress(),
            readOnly: this.root.readOnly(),
            rollupProgress: rollup,
            schedule: row.schedule,
            selected: this.selected(),
            snapshot: this.root.snapshotSignal(),
            task: row.task
        };
    });

    protected readonly baselineMarks = computed(() => {
        const ids = this.root.baselineIds();
        if (ids.length === 0) return [];
        const axis = this.timeline.axis();
        const task = this.row().ref;
        const marks: { id: string; name: string; start: number; width: number }[] = [];
        for (const baseline of this.timeline.baselines()) {
            if (!ids.includes(baseline.id)) continue;
            const entry = baseline.tasks.find((item) => item.task.projectId === task.projectId && item.task.taskId === task.taskId);
            if (!entry || entry.start === undefined || entry.finish === undefined) continue;
            const a = axis.toX(Date.parse(entry.start));
            const b = axis.toX(Date.parse(entry.finish));
            marks.push({ id: baseline.id, name: baseline.name, start: Math.min(a, b), width: Math.abs(b - a) });
        }
        return marks;
    });

    protected pressed(edge: 'start' | 'finish'): boolean {
        const link = this.timeline.link();
        return !!link && !link.dragging && link.fromKey === this.key() && link.edge === edge;
    }

    protected resizeDown(event: PointerEvent, edge: 'start' | 'finish'): void {
        event.stopPropagation();
        this.timeline.barPointerDown(event, this.row(), 'resize', edge);
    }
}

/**
 * The layer of the Timeline that draws the ghost of a task being moved or resized, and its tooltip.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-task-ghost',
    standalone: true,
    template: `
        @if (timeline.ghost(); as ghost) {
            <div
                [class]="root.cx('ghost', { milestone: ghost.milestone, invalid: ghost.invalid })"
                [style.width.px]="ghost.width"
                [style.height.px]="ghost.height"
                [style.transform]="'translate3d(' + ghost.x + 'px, ' + ghost.y + 'px, 0)'"
                [style.--_p-gantt-row-height]="ghost.rowHeight + 'px'"
                [style.--_p-gantt-diamond-size]="ghost.diamond + 'px'"
            >
                <span [class]="root.cx('ghostShape')"></span><span [class]="root.cx('ghostName')">{{ ghost.name }}</span>
            </div>
            <div aria-hidden="true" [class]="root.cx('ghostTooltip')" [style.max-width]="'min(28rem, ' + ghost.tooltip.maxWidth + 'px)'" [style.left.px]="ghost.tooltip.left" [style.top.px]="ghost.tooltip.top">
                @if (ghost.tooltip.edge !== null) {
                    <strong>{{ ghost.tooltip.edge }}</strong> &middot; {{ ghost.tooltip.duration }}
                } @else {
                    {{ ' ' + ghost.tooltip.range + ' · ' + ghost.tooltip.duration + ' ' }}
                }
            </div>
        }
    `,
    host: {
        '[class]': 'root.cx("ghostLayer")',
        'aria-hidden': 'true'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttTaskGhost {
    protected readonly root = inject(GanttRoot);
    protected readonly timeline = inject(GANTT_TIMELINE);
}
