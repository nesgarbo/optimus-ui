import { InjectionToken, signal, type Signal, type TemplateRef } from '@angular/core';
import type {
    GanttActions,
    GanttCellContext,
    GanttContext,
    GanttDiagnostic,
    GanttDiagnosticsContext,
    GanttEditorContext,
    GanttHeaderContext,
    GanttReadonly,
    GanttResourceContext,
    GanttResourceInteractionEvent,
    GanttSnapshot,
    GanttTaskbarContext,
    GanttTaskbarShell,
    GanttTaskRecord,
    GanttTaskRef,
    GanttTaskSchedule,
    GanttTooltipContext,
    GanttView,
    GanttZone
} from '@openng/optimus-ui/types/gantt';

/**
 * Nearest root context; injection outside a root throws.
 *
 * @group Tokens
 */
export const GANTT_CONTEXT = new InjectionToken<GanttContext>('GANTT_CONTEXT');
/**
 * Nearest custom cell context.
 *
 * @group Tokens
 */
export const GANTT_CELL_CONTEXT = new InjectionToken<GanttCellContext>('GANTT_CELL_CONTEXT');
/**
 * Nearest custom header context.
 *
 * @group Tokens
 */
export const GANTT_HEADER_CONTEXT = new InjectionToken<GanttHeaderContext>('GANTT_HEADER_CONTEXT');
/**
 * Nearest custom taskbar context.
 *
 * @group Tokens
 */
export const GANTT_TASKBAR_CONTEXT = new InjectionToken<GanttTaskbarContext>('GANTT_TASKBAR_CONTEXT');
/**
 * Nearest custom tooltip context.
 *
 * @group Tokens
 */
export const GANTT_TOOLTIP_CONTEXT = new InjectionToken<GanttTooltipContext>('GANTT_TOOLTIP_CONTEXT');
/**
 * Nearest editor context.
 *
 * @group Tokens
 */
export const GANTT_EDITOR_CONTEXT = new InjectionToken<GanttEditorContext>('GANTT_EDITOR_CONTEXT');
/**
 * Nearest diagnostics context.
 *
 * @group Tokens
 */
export const GANTT_DIAGNOSTICS_CONTEXT = new InjectionToken<GanttDiagnosticsContext>('GANTT_DIAGNOSTICS_CONTEXT');
/**
 * Nearest resource definition context.
 *
 * @group Tokens
 */
export const GANTT_RESOURCE_CONTEXT = new InjectionToken<GanttResourceContext>('GANTT_RESOURCE_CONTEXT');

// ------------------------------------------------------------------------------------------------------------------------------------------
// Definitions: how `pGanttXDef` directives hand their template to the part that renders it
// ------------------------------------------------------------------------------------------------------------------------------------------

/** The slots a structural definition fills. */
export type GanttDefinitionSlot = 'toolbar' | 'cell' | 'header' | 'taskbar' | 'tooltip' | 'editor' | 'diagnostics' | 'resource';

/** What a definition directive tells the part that renders it. */
export interface GanttDefinition {
    /** The template to stamp. */
    readonly template: TemplateRef<any>;
    /** The selector key now (a column ID, task kind, resource kind, editor field or header region); `null`, `undefined` or `''` is the fallback. */
    key(): string | null | undefined;
    /** The shell override of a taskbar definition. */
    shell?(): GanttTaskbarShell | undefined;
}

/**
 * The definitions declared under one root, by slot, in declaration order.
 *
 * A `pGanttXDef` directive injects `GANTT_ROOT` and calls `root.defs.register(slot, this)` in its constructor; the returned function removes it (call it
 * from `DestroyRef.onDestroy`). A part asks `resolve(slot, key)`: an exact key wins over the fallback, and the LAST declaration wins among equals.
 *
 * @group Services
 */
export class GanttDefinitions {
    private readonly slots = new Map<GanttDefinitionSlot, ReturnType<typeof signal<readonly GanttDefinition[]>>>();

    /** The definitions of a slot, in the order they were declared (a signal: parts re-resolve when one comes or goes). */
    list(slot: GanttDefinitionSlot): Signal<readonly GanttDefinition[]> {
        return this.slotSignal(slot).asReadonly();
    }

    /** Adds a definition; returns the function that removes it. */
    register(slot: GanttDefinitionSlot, definition: GanttDefinition): () => void {
        const state = this.slotSignal(slot);
        state.update((list) => [...list, definition]);
        return () => state.update((list) => list.filter((item) => item !== definition));
    }

    /** The definition to render for `key`: the last exact match, else the last fallback, else `null`. */
    resolve(slot: GanttDefinitionSlot, key: string | null | undefined): GanttDefinition | null {
        return resolveDefinition(this.slotSignal(slot)(), key);
    }

    private slotSignal(slot: GanttDefinitionSlot) {
        let state = this.slots.get(slot);
        if (!state) {
            state = signal<readonly GanttDefinition[]>([]);
            this.slots.set(slot, state);
        }
        return state;
    }
}

/** Exact match first, then the fallback (a definition with no key); the last declaration wins in both cases. */
export function resolveDefinition<T extends GanttDefinition>(list: readonly T[], key: string | null | undefined): T | null {
    let fallback: T | null = null;
    let exact: T | null = null;
    for (const definition of list) {
        const own = definition.key();
        if (own === null || own === undefined || own === '') fallback = definition;
        else if (key !== null && key !== undefined && own === key) exact = definition;
    }
    return exact ?? fallback;
}

// ------------------------------------------------------------------------------------------------------------------------------------------
// The root as the parts and the copied widgets see it
// ------------------------------------------------------------------------------------------------------------------------------------------

/** One task row of the current row list (the tree after projection and expansion, in display order). */
export interface GanttRow {
    readonly ref: GanttTaskRef;
    readonly task: GanttReadonly<GanttTaskRecord>;
    readonly schedule: GanttReadonly<GanttTaskSchedule> | null;
    /** Zero-based position in the row list. */
    readonly index: number;
    /** 1 for a project root task. */
    readonly level: number;
    readonly setSize: number;
    readonly posInSet: number;
    /** `true`/`false` for a row that can open (a summary or a task with children), `undefined` for a leaf. */
    readonly expanded: boolean | undefined;
    readonly top: number;
    readonly height: number;
}

/** The editor session: which task the editor is open for. */
export interface GanttEditorSession {
    /** The task the editor edits, or `null` when it is closed. */
    readonly task: Signal<GanttTaskRef | null>;
    /** Opens the editor for a task (the root's `actions.edit`). */
    open(task: GanttTaskRef): void;
    /** Closes the editor and returns focus to the cell or toolbar button that opened it. */
    close(): void;
}

/**
 * What the parts of the compound (the Angular layer's own and the copied widgets') use of the root. Injected with `GANTT_ROOT`.
 *
 * @group Services
 */
export interface GanttRootApi {
    /** The public reactive state: `snapshot`, `store`, `selection`, `projection`, `view`, `text`, `locale`, `displayZone`, `actions`. */
    readonly context: GanttContext;
    /** The definitions declared under the root. */
    readonly defs: GanttDefinitions;
    /** The editor session. */
    readonly editor: GanttEditorSession;
    /** The root element. */
    readonly hostElement: HTMLElement;
    /** Whether the plan is read-only. */
    readonly readOnly: Signal<boolean>;
    readonly direction: Signal<'ltr' | 'rtl'>;
    readonly timeDirection: Signal<'forward' | 'reverse'>;
    /** The active project's ID. */
    readonly projectId: Signal<string>;
    /** The rows of the current row list. */
    readonly rows: Signal<readonly GanttRow[]>;
    /** Class names of the part `key` of the style class map (`cx('gridRow', { selected })`). */
    cx(key: string, params?: Record<string, unknown>): string | undefined;
    /** Writes a message to the polite live region of the root. */
    announce(message: string): void;
    /** The diagnostics reported through `operationError` since the last accepted commit, for the Conflict UI and the diagnostics part. */
    readonly operationDiagnostics?: Signal<readonly GanttDiagnostic[]>;
    /** Reports diagnostics through `operationError` (and the live region). */
    report(diagnostics: readonly GanttDiagnostic[]): void;
    /** Emits `resourceClick`. */
    emitResourceClick(event: GanttResourceInteractionEvent): void;
    /** Moves focus to the cell or bar of a task and reveals it. */
    focusTask(task: GanttTaskRef): void;
    /** The accepted snapshot, readonly. */
    snapshot(): GanttReadonly<GanttSnapshot>;
    /** The unique prefix of the DOM ids of this root. */
    readonly uid: string;
}

/**
 * The root of the compound a part is under. Injected by the parts; the copied widgets use it for the editor session and announcements.
 *
 * @group Tokens
 */
export const GANTT_ROOT = new InjectionToken<GanttRootApi>('GANTT_ROOT');

/** What a part needs to know of its workspace. */
export interface GanttWorkspaceApi {
    /** Whether the Grid pane is collapsed to zero width. */
    readonly gridCollapsed: Signal<boolean>;
    /** Vertical scroll position of the shared scroll box, and its visible height. */
    readonly viewport: Signal<{ readonly height: number; readonly scrollTop: number }>;
    /** Width in px of the Grid pane (0 when collapsed). */
    readonly paneWidth: Signal<number>;
    /** The smallest and largest open width of the Grid pane. */
    readonly gridMin: Signal<number>;
    readonly gridMax: Signal<number>;
    /** Whether the splitter is being dragged. */
    readonly dragging: Signal<boolean>;
    /** Whether a Timeline sits beside the Grid. */
    readonly hasTimeline: Signal<boolean>;
    /** Width in px of the workspace, once measured. */
    readonly width: Signal<number>;
    /** Registers the Grid or the Timeline of the workspace; the returned function removes it. */
    register(part: 'grid' | 'timeline', api: GanttGridApi | GanttTimelineApi): () => void;
    /** The Grid / Timeline, once mounted. */
    readonly grid: Signal<GanttGridApi | null>;
    readonly timeline: Signal<GanttTimelineApi | null>;
    /** Sets the width of the Grid pane as the user would (drag or key); the pane then keeps it until `gridWidth` changes. */
    setGridWidth(width: number): void;
    /** The pointer and key handlers of the splitter, which the Grid renders. */
    splitterPointerDown(event: PointerEvent, splitter: HTMLElement): void;
    splitterKeydown(event: KeyboardEvent): void;
    /** Scrolls the shared scroll box vertically (clamped by the browser). */
    scrollTo(top: number): void;
    /** Scrolls the shared scroll box until the row of a task is in view; does nothing when it is. */
    revealRow(task: GanttTaskRef): void;
    /** The shared scroll box. */
    scrollElement(): HTMLElement | null;
    /** Focuses the workspace. */
    focus(): { ok: boolean };
}

/** What other parts call on the Grid. */
export interface GanttGridApi {
    focus(): { ok: boolean };
    /** Focuses the cell of a row (the roving cell) and scrolls the row into view. */
    focusRow(task: GanttTaskRef, column?: number): void;
    /** The natural width of the columns (for auto-fit). */
    readonly naturalWidth: Signal<number>;
    /** The widest run of complete columns, from the first, that fits in `limit` px (at least the first column, capped to `limit`). */
    fitWidth(limit: number): number;
}

/** What other parts call on the Timeline. */
export interface GanttTimelineApi {
    focus(): { ok: boolean };
    reveal(task: GanttTaskRef): { ok: boolean };
    focusTask(task: GanttTaskRef): void;
}

/** Nearest workspace. */
export const GANTT_WORKSPACE = new InjectionToken<GanttWorkspaceApi>('GANTT_WORKSPACE');

/** The view and zone helper type kept here so the formatters and the parts agree. */
export interface GanttDisplay {
    readonly locale: string;
    readonly zone: GanttZone;
}

/** Re-exported to the widgets: the view union. */
export type GanttRootView = GanttView;
/** Re-exported to the widgets: the actions. */
export type GanttRootActions = GanttActions;
