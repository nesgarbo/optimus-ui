import type { GanttSelectionMode, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import type { GanttRow } from './gantt-context';
import { sameTask, taskKey } from './gantt-rows';

/** What the picker reads and writes of the root. */
export interface GanttPickerHost {
    mode(): GanttSelectionMode;
    rows(): readonly GanttRow[];
    selection(): readonly GanttTaskRef[];
    set(tasks: readonly GanttTaskRef[]): void;
}

/** The modifier keys of a click. */
export interface GanttPickModifiers {
    readonly ctrl: boolean;
    readonly shift: boolean;
}

/**
 * The selection gestures of the Grid and the Timeline, by `selectionMode`:
 * - `single`: a click, Enter or Space selects one task and activates it;
 * - `multiple`: also Ctrl/Cmd+click (toggle), Shift+click (range from the anchor), Space (toggle, no activation), Shift+Up/Down, Ctrl/Cmd+A;
 * - `none`: the gestures only activate.
 * The anchor is the last task clicked, toggled or activated; when the application replaces the selection it is the last entry.
 */
export class GanttSelectionPicker {
    private anchor: GanttTaskRef | null = null;

    constructor(private readonly host: GanttPickerHost) {}

    private anchorRef(): GanttTaskRef | null {
        const selection = this.host.selection();
        if (this.anchor && selection.some((ref) => sameTask(ref, this.anchor))) return this.anchor;
        return selection.length ? selection[selection.length - 1] : this.anchor;
    }

    /** A pointer click on a task. Returns whether `taskClick` fires (always; the selection may stay as it was). */
    click(ref: GanttTaskRef, mods: GanttPickModifiers): void {
        const mode = this.host.mode();
        if (mode === 'none') return;
        const selection = this.host.selection();
        if (mode === 'multiple' && mods.shift) {
            const rows = this.host.rows();
            const from = this.anchorRef();
            const a = from ? rows.findIndex((row) => sameTask(row.ref, from)) : -1;
            const b = rows.findIndex((row) => sameTask(row.ref, ref));
            if (a >= 0 && b >= 0) {
                const [lo, hi] = a < b ? [a, b] : [b, a];
                this.anchor = from;
                this.host.set(rows.slice(lo, hi + 1).map((row) => row.ref));
                return;
            }
        }
        if (mode === 'multiple' && mods.ctrl) {
            const has = selection.some((item) => sameTask(item, ref));
            this.host.set(has ? selection.filter((item) => !sameTask(item, ref)) : [...selection, ref]);
            this.anchor = ref;
            return;
        }
        this.host.set([ref]);
        this.anchor = ref;
    }

    /** Enter: selects the task and activates it. */
    enter(ref: GanttTaskRef): void {
        if (this.host.mode() === 'none') return;
        this.host.set([ref]);
        this.anchor = ref;
    }

    /** Space. Returns `true` when it toggled (multiple: no `taskClick`), `false` when it selected and activates. */
    space(ref: GanttTaskRef): boolean {
        const mode = this.host.mode();
        if (mode === 'none') return false;
        if (mode === 'multiple') {
            const selection = this.host.selection();
            const has = selection.some((item) => sameTask(item, ref));
            this.host.set(has ? selection.filter((item) => !sameTask(item, ref)) : [...selection, ref]);
            this.anchor = ref;
            return true;
        }
        this.host.set([ref]);
        this.anchor = ref;
        return false;
    }

    /** Shift+Up / Shift+Down: extends the range from the anchor to `target` (the row focus moved to). */
    extendTo(target: GanttTaskRef): void {
        if (this.host.mode() !== 'multiple') return;
        const rows = this.host.rows();
        const from = this.anchorRef() ?? target;
        const a = rows.findIndex((row) => sameTask(row.ref, from));
        const b = rows.findIndex((row) => sameTask(row.ref, target));
        if (a < 0 || b < 0) return;
        const [lo, hi] = a < b ? [a, b] : [b, a];
        this.anchor = from;
        this.host.set(rows.slice(lo, hi + 1).map((row) => row.ref));
    }

    /** Ctrl/Cmd+A: every row of the current list. Returns whether it handled the key. */
    selectAll(): boolean {
        if (this.host.mode() !== 'multiple') return false;
        this.host.set(this.host.rows().map((row) => row.ref));
        return true;
    }

    /** Escape: clears the selection. Returns whether it did. */
    clear(): boolean {
        if (this.host.mode() === 'none' || this.host.selection().length === 0) return false;
        this.host.set([]);
        this.anchor = null;
        return true;
    }

    /** Whether a task is selected. */
    isSelected(ref: GanttTaskRef): boolean {
        return this.host.selection().some((item) => sameTask(item, ref));
    }

    /** A set of the selected task keys. */
    keys(): ReadonlySet<string> {
        return new Set(this.host.selection().map(taskKey));
    }
}
