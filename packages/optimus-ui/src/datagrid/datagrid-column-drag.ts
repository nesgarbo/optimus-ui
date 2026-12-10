import { signal } from '@angular/core';
import type { DataGridColumnReorderApi } from '@openng/optimus-ui/types/datagrid';
import type { DataGridRootContext } from './datagrid-context';
import { cancelFrame, requestFrame } from './core/frame';

/** The frozen zone a column sits in or is dropped into: `start` and `end` are the frozen edges. */
export type DataGridColumnZone = 'start' | 'center' | 'end';

/** The header a dragged column would land next to, and the side of that header it lands on. */
export interface DataGridColumnDropTarget {
    field: string;
    side: 'start' | 'end';
    zone: DataGridColumnZone;
}

/**
 * What a column drag shares with the parts that show it: whether a reorder or a resize runs, the header the column would land next to,
 * and the elements of the indicator parts, which the drag places itself.
 *
 * @internal
 */
export class DataGridColumnDragState {
    readonly reordering = signal(false);
    readonly resizing = signal(false);
    readonly dropTarget = signal<DataGridColumnDropTarget | null>(null);
    readonly up = new Set<HTMLElement>();
    readonly down = new Set<HTMLElement>();
    readonly resize = new Set<HTMLElement>();
    /** Whether a drag just ended: the click that follows it must do nothing. */
    justDragged = false;
}

/** The pointer moves this far before a press becomes a drag. */
const DRAG_THRESHOLD = 4;
/** A touch press becomes a drag after this long, and a finger that moves before is a scroll. */
const LONG_PRESS = 500;
const TOUCH_SLOP = 10;
/** The width of the strip at each edge of the grid that is a frozen zone while the zone holds no column. */
const EDGE_BAND = 24;
/** The width of the strip at each edge of the grid that scrolls it while a column is dragged there. */
const SCROLL_BAND = 32;
/** The columns a group header cell spans now, read by the drag when the press lands on it. Group cells register themselves. @internal */
export const DATA_GRID_GROUP_CELL_FIELDS = new WeakMap<HTMLElement, () => readonly string[]>();
const INTERACTIVE = 'input, select, textarea, a[href], [contenteditable="true"], [data-part="column-resizer"]';

function cumulative(widths: readonly number[]): number[] {
    const result = new Array<number>(widths.length + 1);
    result[0] = 0;
    for (let i = 0; i < widths.length; i++) result[i + 1] = (result[i] as number) + (widths[i] as number);
    return result;
}

/** The index of the slot a position falls in: slots are the gaps between columns, and a column splits at its middle. */
function slotAt(edges: readonly number[], position: number): number {
    let low = 0;
    let high = edges.length - 1;
    while (low < high) {
        const mid = (low + high) >> 1;
        if (position < ((edges[mid] as number) + (edges[mid + 1] as number)) / 2) high = mid;
        else low = mid + 1;
    }
    return low;
}

function scrollSpeed(distance: number): number {
    return Math.round((Math.min(SCROLL_BAND, Math.abs(distance)) / SCROLL_BAND) * 24) * Math.sign(distance);
}

/**
 * Drags a column by its header: a ghost follows the pointer, a line (or the indicator parts) shows the gap the column would drop into,
 * the grid scrolls at its edges, and the column moves on release. With `dragToPin` the drag crosses the frozen boundary.
 *
 * @internal
 */
export class DataGridColumnDrag {
    dragging = false;
    touch = false;

    #pressing = false;
    #cancelled = false;
    #captured = false;
    #pointerId = -1;
    #startX = 0;
    #startY = 0;
    #x = 0;
    #grabX = 0;
    #top = 0;
    #width = 0;
    #height = 0;
    #field = '';
    /** The columns of the group header that is dragged, in place; null for one column. */
    #group: readonly string[] | null = null;
    /** The slots (in the list of the zone) a dragged group can take: the edges of the groups beside it under the same parent group. */
    #allowed: readonly number[] | null = null;
    #title = '';
    #source: HTMLElement | null = null;
    #from = 0;
    #sourceZone: DataGridColumnZone = 'center';
    #zone: DataGridColumnZone = 'center';
    #to = 0;
    #pin = false;
    #armed = { start: true, end: true };
    #lists: Record<DataGridColumnZone, readonly string[]> = { start: [], center: [], end: [] };
    #sourceEdges: number[] = [0];
    #edges: Partial<Record<DataGridColumnZone, number[]>> = {};
    #box = { left: 0, right: 0, width: 0 };
    #ghost: HTMLElement | null = null;
    #line: HTMLElement | null = null;
    #origin = { x: 0, y: 0 };
    #head: { left: number; right: number; top: number; bottom: number } | null = null;
    #headScroll = 0;
    #shownEdge = Number.NaN;
    #shownZone: DataGridColumnZone | null = null;
    #frame = 0;
    #timer: ReturnType<typeof setTimeout> | undefined;
    #settle: ReturnType<typeof setTimeout> | undefined;
    #event: PointerEvent | undefined;

    constructor(
        private readonly host: HTMLElement,
        private readonly grid: DataGridRootContext
    ) {}

    /** Reads a press on a header cell and arms the drag when the column may move. Returns whether it armed. */
    onPointerDown(event: PointerEvent): boolean {
        const grid = this.grid;
        if (event.button !== 0 || !grid.reorderableColumns()) return false;
        const target = event.target as HTMLElement | null;
        const cell = target?.closest?.<HTMLElement>('[data-part="thead-cell"], [data-part="column-group-cell"]');
        if (!cell || !this.host.contains(cell) || target?.closest(INTERACTIVE)) return false;
        const columns = grid.engine.columns;
        if (cell.getAttribute('data-part') === 'column-group-cell') return this.#pressGroup(event, cell);
        this.#group = null;
        this.#allowed = null;
        const field = cell.getAttribute('data-field') ?? '';
        const column = columns.get(field);
        const position = columns.position(field);
        if (!column || !position) return false;
        const pin = grid.dragToPin() && columns.visible().length >= 2;
        if (column.def.reorderable === false || (position.size < 2 && !pin)) return false;
        const list = position.group === 'start' ? columns.frozenStart() : position.group === 'end' ? columns.frozenEnd() : columns.center();
        this.#lists = { start: columns.frozenStart(), center: columns.center(), end: columns.frozenEnd() };
        this.#edges = {};
        this.#sourceEdges = this.#edgesOf(list);
        this.#pin = pin;
        this.#from = this.#to = position.index;
        this.#sourceZone = this.#zone = position.group;
        this.#field = field;
        this.#title = grid.titleOf(field);
        this.#press(event, cell);
        return true;
    }

    /** A press on a group header: the columns it spans move as one block, when they are next to each other in one zone and may move. */
    #pressGroup(event: PointerEvent, cell: HTMLElement): boolean {
        const columns = this.grid.engine.columns;
        const fields = DATA_GRID_GROUP_CELL_FIELDS.get(cell)?.() ?? [];
        const position = fields[0] === undefined ? undefined : columns.position(fields[0]);
        if (!position) return false;
        const list = position.group === 'start' ? columns.frozenStart() : position.group === 'end' ? columns.frozenEnd() : columns.center();
        const at = list.indexOf(fields[0] as string);
        const whole = fields.every((name, i) => list[at + i] === name);
        if (!whole || list.length === fields.length || fields.some((name) => columns.def(name)?.reorderable === false)) return false;
        this.#lists = { start: columns.frozenStart(), center: columns.center(), end: columns.frozenEnd() };
        this.#edges = {};
        this.#sourceEdges = this.#edgesOf(list);
        this.#pin = false;
        this.#group = fields;
        this.#allowed = this.#groupSlots(cell, list, fields);
        this.#from = this.#to = at;
        this.#sourceZone = this.#zone = position.group;
        this.#field = fields[0] as string;
        this.#title = cell.querySelector('[data-part="column-group-label"]')?.textContent?.trim() || this.grid.titleOf(this.#field);
        this.#press(event, cell);
        return true;
    }

    /**
     * The places a group header can be dropped, as the original has them: the edges between the groups of its own row that sit under the same
     * group of the row above, so a group never lands inside another group and never leaves its parent.
     */
    #groupSlots(cell: HTMLElement, list: readonly string[], fields: readonly string[]): readonly number[] | null {
        const row = cell.closest<HTMLElement>('[data-part="thead-row"]');
        const table = row?.parentElement;
        if (!row || !table) return null;
        const rows = Array.from(table.querySelectorAll<HTMLElement>('[data-part="thead-row"]')).filter((candidate) => candidate.querySelector('[data-part="column-group-cell"]'));
        const at = rows.indexOf(row);
        if (at < 0) return null;
        const fieldsOf = (element: HTMLElement): readonly string[] => DATA_GRID_GROUP_CELL_FIELDS.get(element)?.() ?? [];
        const parent =
            at > 0
                ? Array.from((rows[at - 1] as HTMLElement).querySelectorAll<HTMLElement>('[data-part="column-group-cell"]'))
                      .map(fieldsOf)
                      .find((names) => names.includes(fields[0] as string))
                : undefined;
        const slots = new Set<number>();
        for (const sibling of Array.from(row.querySelectorAll<HTMLElement>('[data-part="column-group-cell"]'))) {
            const names = fieldsOf(sibling);
            if (names.length === 0 || (parent && !names.every((name) => parent.includes(name)))) continue;
            const first = list.indexOf(names[0] as string);
            const last = list.indexOf(names[names.length - 1] as string);
            if (first < 0 || last < 0) continue;
            slots.add(first);
            slots.add(last + 1);
        }
        return slots.size > 1 ? [...slots].sort((a, b) => a - b) : null;
    }

    /** Ends the press when the pointer is released: a drag drops, a press that never moved does nothing. */
    onPointerUp(event: PointerEvent): void {
        if (!this.#pressing) return;
        if (event.type === 'pointercancel') {
            this.cancel();
            return;
        }
        this.#endPress();
        if (!this.dragging) return;
        this.#event = event;
        this.#x = event.clientX;
        this.grid.columnDrag.justDragged = true;
        clearTimeout(this.#settle);
        this.#settle = setTimeout(() => (this.grid.columnDrag.justDragged = false));
        this.#commit();
    }

    /** Cancels a drag that runs. Returns whether there was one. */
    cancel(): boolean {
        if (!this.dragging) {
            this.#endPress();
            return false;
        }
        this.#cancelled = true;
        this.#endPress();
        this.#commit();
        return true;
    }

    /** A finger that drags a header must not scroll the page. */
    onTouchMove = (event: Event): void => {
        if (this.dragging && this.touch) event.preventDefault();
    };

    destroy(): void {
        this.#endPress();
        cancelFrame(this.#frame);
        clearTimeout(this.#settle);
        this.#ghost?.remove();
        this.#line?.remove();
        this.#ghost = this.#line = null;
        this.#source?.removeAttribute('data-reorder-source');
        this.#source = null;
        this.dragging = false;
        this.#finish();
    }

    #edgesOf(fields: readonly string[]): number[] {
        const engine = this.grid.engine;
        return cumulative(fields.map((name) => engine.getColumnWidth(name)));
    }

    #zoneEdges(zone: DataGridColumnZone): number[] {
        return zone === this.#sourceZone ? this.#sourceEdges : (this.#edges[zone] ??= this.#edgesOf(this.#lists[zone]));
    }

    #zoneWidth(zone: DataGridColumnZone): number {
        const edges = this.#zoneEdges(zone);
        return edges[edges.length - 1] as number;
    }

    #inline(x: number): number {
        return this.grid.engine.options.rtl ? this.#box.right - x : x - this.#box.left;
    }

    #press(event: PointerEvent, cell: HTMLElement): void {
        const rect = cell.getBoundingClientRect();
        const box = this.host.getBoundingClientRect();
        this.#source = cell;
        this.#box = { left: box.left, right: box.right, width: box.width };
        this.#grabX = event.clientX - rect.left;
        this.#top = rect.top;
        this.#width = rect.width;
        this.#height = rect.height;
        this.#startX = this.#x = event.clientX;
        this.#startY = event.clientY;
        this.#pointerId = event.pointerId;
        this.#zone = this.#sourceZone;
        this.#shownZone = null;
        const inline = this.#inline(event.clientX);
        this.#armed = { start: inline >= EDGE_BAND, end: this.host.clientWidth - inline > EDGE_BAND };
        this.#pressing = true;
        this.dragging = false;
        this.#cancelled = false;
        this.#event = event;
        this.touch = event.pointerType === 'touch';
        this.host.addEventListener('pointermove', this.#onMove, { passive: true });
        this.host.ownerDocument.addEventListener('keydown', this.#onKey, true);
        if (this.touch) this.#timer = setTimeout(this.#longPress, LONG_PRESS);
    }

    #longPress = (): void => {
        this.#timer = undefined;
        if (!this.#pressing) return;
        this.host.addEventListener('contextmenu', preventDefault);
        this.#capture();
        this.dragging = true;
        this.#schedule();
    };

    #onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && this.#pressing && this.dragging) {
            event.preventDefault();
            event.stopPropagation();
            this.cancel();
        }
    };

    #onMove = (event: PointerEvent): void => {
        if (!this.#pressing) return;
        this.#x = event.clientX;
        const moved = Math.hypot(event.clientX - this.#startX, event.clientY - this.#startY);
        if (this.touch && !this.dragging) {
            if (moved >= TOUCH_SLOP) this.#endPress();
            return;
        }
        if (!this.dragging && moved < DRAG_THRESHOLD) return;
        if (!this.dragging) {
            this.#capture();
            this.dragging = true;
        }
        this.#schedule();
    };

    #capture(): void {
        if (this.#captured) return;
        this.#captured = true;
        try {
            this.host.setPointerCapture?.(this.#pointerId);
        } catch {
            // A synthetic pointer has nothing to capture.
        }
    }

    #endPress(): void {
        this.#pressing = false;
        this.host.removeEventListener('pointermove', this.#onMove);
        this.host.removeEventListener('contextmenu', preventDefault);
        this.host.ownerDocument.removeEventListener('keydown', this.#onKey, true);
        clearTimeout(this.#timer);
        this.#timer = undefined;
        if (this.#captured) {
            try {
                this.host.releasePointerCapture?.(this.#pointerId);
            } catch {
                // The pointer is already gone.
            }
        }
        this.#captured = false;
    }

    #schedule(): void {
        if (this.#frame) return;
        this.#frame = requestFrame(() => {
            this.#frame = 0;
            this.#step();
        });
    }

    #create(): void {
        const doc = this.host.ownerDocument;
        const ghost = doc.createElement('div');
        const line = doc.createElement('div');
        ghost.className = this.grid.partClassOf('column-drag-ghost');
        ghost.setAttribute('data-scope', 'datagrid');
        ghost.setAttribute('data-part', 'column-drag-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.textContent = this.#title;
        ghost.style.width = `${this.#width}px`;
        ghost.style.height = `${this.#height}px`;
        line.className = this.grid.partClassOf('column-drop-indicator');
        line.setAttribute('data-scope', 'datagrid');
        line.setAttribute('data-part', 'column-drop-indicator');
        line.setAttribute('aria-hidden', 'true');
        this.host.appendChild(ghost);
        // The ghost is fixed to the viewport at 0,0; a probe says where a transformed ancestor moved that point.
        const probe = doc.createElement('div');
        probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
        this.host.appendChild(probe);
        const at = probe.getBoundingClientRect();
        probe.remove();
        this.#origin = { x: at.left, y: at.top };
        const state = this.grid.columnDrag;
        const parts = state.up.size > 0 || state.down.size > 0;
        const head = this.host.querySelector<HTMLElement>('[data-part="thead"]');
        if (!parts) (head ?? this.host).appendChild(line);
        if (parts && head) {
            const rect = head.getBoundingClientRect();
            this.#head = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
            this.#headScroll = Math.abs(this.host.scrollLeft);
        }
        state.reordering.set(true);
        this.grid.dragging.set('reorder');
        this.#source?.toggleAttribute('data-reorder-source', true);
        this.#ghost = ghost;
        this.#line = line;
        this.#shownEdge = Number.NaN;
    }

    /** Where the pointer is: the zone it is over, the slot of that zone and the edge of the slot in the coordinates of the header. */
    #locate(): { zone: DataGridColumnZone; to: number; insertAt: number; edge: number } {
        const scrollLeft = Math.abs(this.host.scrollLeft);
        const viewWidth = this.host.clientWidth;
        const inline = this.#inline(this.#x);
        if (this.#pin) {
            if (!this.#armed.start && inline >= EDGE_BAND) this.#armed.start = true;
            if (!this.#armed.end && viewWidth - inline > EDGE_BAND) this.#armed.end = true;
        }
        const startWidth = this.#zoneWidth('start');
        const endWidth = this.#zoneWidth('end');
        const zone: DataGridColumnZone = !this.#pin
            ? this.#sourceZone
            : inline < (startWidth > 0 ? startWidth : this.#armed.start ? EDGE_BAND : 0)
              ? 'start'
              : inline > viewWidth - (endWidth > 0 ? endWidth : this.#armed.end ? EDGE_BAND : 0)
                ? 'end'
                : 'center';
        const offset = zone === 'start' ? 0 : zone === 'center' ? startWidth - scrollLeft : viewWidth - endWidth;
        const edges = this.#zoneEdges(zone);
        const size = this.#group?.length ?? 1;
        let insertAt = slotAt(edges, inline - offset);
        if (this.#allowed && zone === this.#sourceZone) {
            const x = inline - offset;
            let best = this.#allowed[0] as number;
            for (const slot of this.#allowed) if (Math.abs((edges[slot] as number) - x) < Math.abs((edges[best] as number) - x)) best = slot;
            insertAt = best;
        }
        // The slots inside the block that is dragged are the place it already stands in.
        if (this.#group && zone === this.#sourceZone && insertAt > this.#from && insertAt < this.#from + size) insertAt = this.#from;
        const to = zone !== this.#sourceZone || insertAt <= this.#from ? insertAt : insertAt - size;
        const at = edges[insertAt] as number;
        const edge = zone === 'center' ? startWidth + at : zone === 'start' ? scrollLeft + at : scrollLeft + viewWidth - endWidth + at;
        return { zone, to, insertAt, edge };
    }

    #step(): void {
        if (!this.dragging) return;
        if (!this.#ghost) this.#create();
        const rtl = this.grid.engine.options.rtl;
        const edgeDistance = this.#x - this.#box.left;
        const speed = edgeDistance < SCROLL_BAND ? scrollSpeed(edgeDistance - SCROLL_BAND) : edgeDistance > this.#box.width - SCROLL_BAND ? scrollSpeed(edgeDistance - this.#box.width + SCROLL_BAND) : 0;
        if (speed !== 0) {
            this.host.scrollBy(rtl ? -speed : speed, 0);
            this.#schedule();
        }
        const at = this.#locate();
        this.#to = at.to;
        this.#zone = at.zone;
        if (at.edge !== this.#shownEdge && this.#line) {
            this.#shownEdge = at.edge;
            this.#line.style.transform = `translateX(${(rtl ? -1 : 1) * at.edge}px)`;
        }
        this.#target(at);
        const ghost = this.#ghost as HTMLElement;
        ghost.style.translate = `${this.#x - this.#grabX - this.#origin.x}px ${this.#top - this.#origin.y}px`;
    }

    #target(at: { zone: DataGridColumnZone; to: number; insertAt: number; edge: number }): void {
        const state = this.grid.columnDrag;
        const moved = at.zone !== this.#sourceZone;
        const list = moved ? this.#lists[at.zone] : [...this.#lists[this.#sourceZone]];
        const after = moved ? at.insertAt >= list.length : at.insertAt > this.#from;
        const neighbour = this.#group ? null : moved ? (list.length === 0 ? null : (list[after ? list.length - 1 : at.insertAt] as string)) : at.to === this.#from ? null : after ? (list[at.insertAt - 1] as string) : (list[at.insertAt] as string);
        const side = after ? 'end' : 'start';
        const current = state.dropTarget();
        if (neighbour) {
            if (current?.field !== neighbour || current.side !== side || current.zone !== at.zone) state.dropTarget.set({ field: neighbour, side, zone: at.zone });
        } else if (current) {
            state.dropTarget.set(null);
        }
        if (at.zone !== this.#shownZone) {
            this.#shownZone = at.zone;
            this.#line?.setAttribute('data-zone', at.zone);
            for (const part of state.up) part.setAttribute('data-zone', at.zone);
            for (const part of state.down) part.setAttribute('data-zone', at.zone);
        }
        if (state.up.size === 0 && state.down.size === 0) return;
        const head = this.#head;
        if (!head) return;
        const rtl = this.grid.engine.options.rtl;
        const scrolled = Math.abs(this.host.scrollLeft) - this.#headScroll;
        const x = rtl ? head.right + scrolled - at.edge : head.left - scrolled + at.edge;
        for (const part of state.up) part.style.transform = `translate(${x - this.#origin.x}px, ${head.top - this.#origin.y}px)`;
        for (const part of state.down) part.style.transform = `translate(${x - this.#origin.x}px, ${head.bottom - this.#origin.y}px)`;
    }

    #commit(): void {
        cancelFrame(this.#frame);
        this.#frame = 0;
        const columns = this.grid.engine.columns;
        const cancelled = this.#cancelled;
        // A release that comes before the first frame of the drag has no ghost yet: build it now so the drop reads the pointer.
        if (!cancelled && this.dragging && !this.#ghost) this.#step();
        if (!cancelled && this.#ghost) {
            const at = this.#locate();
            this.#to = at.to;
            this.#zone = at.zone;
        }
        const created = this.#ghost !== null;
        this.#ghost?.remove();
        this.#line?.remove();
        this.#ghost = this.#line = null;
        this.#source?.removeAttribute('data-reorder-source');
        this.#source = null;
        this.dragging = false;
        this.#finish();
        const event = this.#event;
        this.#event = undefined;
        if (cancelled || !created) return;
        const same = (zone: DataGridColumnZone): boolean => {
            const now = zone === 'start' ? columns.frozenStart() : zone === 'end' ? columns.frozenEnd() : columns.center();
            const before = this.#lists[zone];
            return now.length === before.length && now.every((name, i) => name === before[i]);
        };
        const changed = !same(this.#sourceZone) || (this.#zone !== this.#sourceZone && !same(this.#zone));
        if (changed) {
            this.grid.engine.announce(this.grid.engine.localeText().dragDiscarded ?? 'Move cancelled');
            return;
        }
        const api = this.grid.engine.use('columnReorder') as DataGridColumnReorderApi | undefined;
        if (!api) return;
        if (this.#group) {
            if (this.#to !== this.#from) api.moveGroup(this.#group, this.#to, this.#title);
            return;
        }
        if (this.#zone !== this.#sourceZone) api.dropColumn(this.#field, { index: this.#to, zone: this.#zone }, event);
        else if (this.#to !== this.#from) api.dropColumn(this.#field, { index: this.#to, zone: this.#zone }, event);
    }

    #finish(): void {
        const state = this.grid.columnDrag;
        this.host.removeEventListener('contextmenu', preventDefault);
        state.reordering.set(false);
        state.dropTarget.set(null);
        if (this.grid.dragging() === 'reorder') this.grid.dragging.set(null);
    }
}

function preventDefault(event: Event): void {
    event.preventDefault();
}
