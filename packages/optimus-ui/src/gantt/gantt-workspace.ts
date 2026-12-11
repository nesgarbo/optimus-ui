import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, computed, effect, inject, input, signal, untracked, viewChild, type Signal } from '@angular/core';
import { diagnostic, fail, ok } from './core/diagnostics';
import type { GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { GANTT_WORKSPACE, type GanttGridApi, type GanttTimelineApi, type GanttWorkspaceApi } from './gantt-context';
import { GanttRoot } from './gantt-root';
import { sameTask } from './gantt-rows';

/** The room the Timeline keeps beside an open Grid, splitter included. */
const TIMELINE_ROOM = 100;
/** The width of the Grid pane before the workspace is measured. */
const DEFAULT_PANE = 360;
/** The smallest width an open Grid pane takes. */
const MIN_OPEN = 120;
/** Pixels a key moves the splitter. */
const KEY_STEP = 16;

/**
 * The layout of a Gantt: one scroll box that holds the Grid, the splitter and the Timeline, so the two panes share their rows and the vertical scroll. It owns the width of
 * the Grid pane, which it fits to the columns unless `gridWidth` says otherwise.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-workspace',
    standalone: true,
    template: `<div #scroll [class]="root.cx('workspaceScroll')" tabindex="-1" [style.--p-gantt-rows-height]="root.rowsHeight() + 'px'" (scroll)="onScroll()"><ng-content /></div>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: GANTT_WORKSPACE, useExisting: GanttWorkspace }],
    host: {
        '[class]': 'root.cx("workspace")',
        tabindex: '-1',
        '[attr.hidden]': 'hidden() ? "" : null',
        '[style.--p-gantt-grid-width]': 'paneWidth() + "px"',
        '[style.cursor]': 'dragging() ? "col-resize" : null'
    }
})
export class GanttWorkspace implements GanttWorkspaceApi {
    protected readonly root = inject(GanttRoot);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);
    private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroll');

    /**
     * Grid pane width in pixels. A positive finite width is used exactly. Omit it or pass `undefined` to fit complete columns after layout.
     * @group Props
     */
    readonly gridWidth = input<number | undefined>(undefined);

    private readonly gridPart = signal<GanttGridApi | null>(null);
    private readonly timelinePart = signal<GanttTimelineApi | null>(null);
    readonly grid: Signal<GanttGridApi | null> = this.gridPart.asReadonly();
    readonly timeline: Signal<GanttTimelineApi | null> = this.timelinePart.asReadonly();
    readonly hasTimeline = computed(() => this.timelinePart() !== null);

    private readonly measured = signal(0);
    readonly width: Signal<number> = this.measured.asReadonly();
    private readonly viewportState = signal<{ height: number; scrollTop: number }>({ height: 640, scrollTop: 0 });
    readonly viewport: Signal<{ readonly height: number; readonly scrollTop: number }> = this.viewportState.asReadonly();

    private readonly userWidth = signal<number | null>(null);
    private readonly collapsedState = signal(false);
    private readonly draggingState = signal(false);
    private restore = 0;
    readonly gridCollapsed: Signal<boolean> = this.collapsedState.asReadonly();
    readonly dragging: Signal<boolean> = this.draggingState.asReadonly();

    protected readonly hidden = computed(() => this.root.view() !== 'tasks');

    readonly gridMax = computed(() => {
        const width = this.measured();
        if (width <= 0) return 9999;
        return Math.max(0, this.hasTimeline() ? width - TIMELINE_ROOM : width);
    });
    readonly gridMin = computed(() => Math.min(MIN_OPEN, this.gridMax()));

    /** The valid `gridWidth` input, or `undefined` for auto-fit. */
    private readonly explicitWidth = computed(() => {
        const value = this.gridWidth();
        return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
    });

    private readonly fitted = computed(() => {
        const width = this.measured();
        if (width <= 0) return DEFAULT_PANE;
        const limit = this.hasTimeline() ? width / 2 : width;
        const grid = this.gridPart();
        return grid ? grid.fitWidth(limit) : DEFAULT_PANE;
    });

    /** The width of the Grid pane in px: 0 when collapsed. */
    readonly paneWidth = computed(() => {
        if (this.collapsedState()) return 0;
        const wanted = this.userWidth() ?? this.explicitWidth() ?? this.fitted();
        return Math.round(Math.max(0, Math.min(wanted, this.gridMax())));
    });

    private cleanup: (() => void) | null = null;

    constructor() {
        // A new `gridWidth` replaces what the user dragged.
        effect(() => {
            this.gridWidth();
            this.userWidth.set(null);
            this.collapsedState.set(false);
        });
        effect(() => {
            const value = this.gridWidth();
            if (value !== undefined && !(typeof value === 'number' && Number.isFinite(value) && value > 0)) {
                this.root.report([diagnostic('invalid-grid-width', this.root.resolvedText().invalidGridWidth, { category: 'format', severity: 'warning' })]);
            }
        });
        // `actions.reveal` and a new row bring the row into view.
        effect(() => {
            const request = this.root.revealRequest();
            if (request) untracked(() => this.revealRow(request.ref));
        });
        afterNextRender(() => {
            if (!isPlatformBrowser(this.platformId)) return;
            const element = this.host.nativeElement;
            const measure = (): void => {
                const next = Math.round(element.clientWidth);
                if (next !== this.measured()) this.measured.set(next);
                this.onScroll();
            };
            measure();
            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(measure);
                observer.observe(element);
                this.cleanup = () => observer.disconnect();
            }
        });
        this.destroyRef.onDestroy(() => {
            this.cleanup?.();
            this.endDrag?.(true);
        });
    }

    register(part: 'grid' | 'timeline', api: GanttGridApi | GanttTimelineApi): () => void {
        const target = part === 'grid' ? this.gridPart : this.timelinePart;
        (target as ReturnType<typeof signal<GanttGridApi | GanttTimelineApi | null>>).set(api);
        return () => {
            if (target() === api) target.set(null);
        };
    }

    scrollElement(): HTMLElement | null {
        return this.scroller()?.nativeElement ?? null;
    }

    scrollTo(top: number): void {
        const element = this.scrollElement();
        if (!element) return;
        element.scrollTop = Math.max(0, top);
        this.onScroll();
    }

    revealRow(task: GanttTaskRef): void {
        const element = this.scrollElement();
        const row = this.root.rows().find((candidate) => sameTask(candidate.ref, task));
        if (!element || !row) return;
        const header = element.querySelector<HTMLElement>('.p-gantt-header-scroll')?.offsetHeight ?? 0;
        const bar = element.querySelector<HTMLElement>('.p-gantt-horizontal-scroll')?.offsetHeight ?? 0;
        const room = Math.max(row.height, element.clientHeight - header - bar);
        if (row.top < element.scrollTop) this.scrollTo(row.top);
        else if (row.top + row.height > element.scrollTop + room) this.scrollTo(row.top + row.height - room);
    }

    /** The scroll listener: publishes the vertical window. */
    protected onScroll(): void {
        const element = this.scrollElement();
        if (!element) return;
        const next = { height: element.clientHeight || this.viewportState().height, scrollTop: element.scrollTop };
        const current = this.viewportState();
        if (current.height !== next.height || current.scrollTop !== next.scrollTop) this.viewportState.set(next);
    }

    focus(): { ok: boolean } {
        const element = this.host.nativeElement;
        if (!element.isConnected || this.hidden()) return fail('invalid', [diagnostic('workspace-unavailable', this.root.resolvedText().timelineRequired, { category: 'capability' })]);
        element.focus();
        return ok(undefined);
    }

    // ---- the Grid width ---------------------------------------------------------------------------------------------------------

    /** Sets the width of the Grid pane as the user would; 0 collapses it. */
    setGridWidth(width: number): void {
        const next = Math.max(0, Math.min(Math.round(width), this.gridMax()));
        if (next <= 0) {
            this.collapse();
            return;
        }
        this.restore = next;
        this.collapsedState.set(false);
        this.userWidth.set(next);
    }

    private collapse(): void {
        if (this.collapsedState()) return;
        const current = this.paneWidth();
        if (current > 0) this.restore = current;
        this.collapsedState.set(true);
    }

    private reopen(width?: number): void {
        const target = width ?? (this.restore > 0 ? this.restore : this.fitted());
        this.collapsedState.set(false);
        this.userWidth.set(Math.max(this.gridMin(), Math.min(target, this.gridMax())));
    }

    private endDrag: ((cancel: boolean) => void) | null = null;

    splitterPointerDown(event: PointerEvent, splitter: HTMLElement): void {
        if (event.button !== 0 || this.endDrag) return;
        event.preventDefault();
        const rtl = this.root.direction() === 'rtl';
        const startX = event.clientX;
        const startWidth = this.paneWidth();
        const startCollapsed = this.collapsedState();
        splitter.setAttribute('data-p-gantt-resizer-pointer-focus', '');
        splitter.focus({ preventScroll: true });
        try {
            splitter.setPointerCapture(event.pointerId);
        } catch {
            // A synthetic pointer has nothing to capture.
        }
        this.draggingState.set(true);
        const move = (next: PointerEvent): void => {
            const delta = (rtl ? -1 : 1) * (next.clientX - startX);
            const wanted = startWidth + delta;
            if (wanted <= 0) {
                this.collapse();
                return;
            }
            this.collapsedState.set(false);
            this.userWidth.set(Math.max(0, Math.min(Math.round(wanted), this.gridMax())));
        };
        const key = (next: KeyboardEvent): void => {
            if (next.key !== 'Escape') return;
            next.preventDefault();
            end(true);
        };
        const up = (): void => end(false);
        const end = (cancel: boolean): void => {
            splitter.removeEventListener('pointermove', move);
            splitter.removeEventListener('pointerup', up);
            splitter.removeEventListener('pointercancel', up);
            document.removeEventListener('keydown', key, true);
            this.endDrag = null;
            this.draggingState.set(false);
            if (cancel) {
                if (startCollapsed) this.collapsedState.set(true);
                else {
                    this.collapsedState.set(false);
                    this.userWidth.set(startWidth);
                }
            } else {
                const final = this.paneWidth();
                if (final > 0) this.restore = final;
            }
        };
        this.endDrag = end;
        splitter.addEventListener('pointermove', move);
        splitter.addEventListener('pointerup', up);
        splitter.addEventListener('pointercancel', up);
        document.addEventListener('keydown', key, true);
    }

    splitterKeydown(event: KeyboardEvent): void {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const rtl = this.root.direction() === 'rtl';
        switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowRight': {
                event.preventDefault();
                const widen = (event.key === 'ArrowRight') !== rtl;
                if (this.collapsedState()) {
                    if (widen) this.reopen(this.gridMin());
                    return;
                }
                const next = this.paneWidth() + (widen ? KEY_STEP : -KEY_STEP);
                this.userWidth.set(Math.max(this.gridMin(), Math.min(next, this.gridMax())));
                this.restore = this.paneWidth();
                return;
            }
            case 'Enter':
                event.preventDefault();
                if (this.collapsedState()) this.reopen();
                else this.collapse();
                return;
            case 'Home':
                event.preventDefault();
                this.collapse();
                return;
            case 'End':
                event.preventDefault();
                this.reopen(this.gridMax());
                return;
        }
    }
}
