import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';
import type { DataGridRootContext } from './datagrid-context';
import { cancelFrame, requestFrame } from './core/frame';

/**
 * The drag of rows: a pointer drag from the handle of `p-data-grid-row-reorder` that moves a row inside its grid, and the HTML drag of
 * `p-data-grid-row-drag-source` with the drop a grid takes while `acceptDrop` is on. It writes the ghost, the indicator and the marks of the
 * original with plain DOM, as the original does.
 *
 * @module datagrid-row-drag
 */

/** The pixels a pointer moves before a press on a handle becomes a drag. */
const DRAG_THRESHOLD = 4;
/** The distance from an edge of the scroller where it scrolls while a drag runs. */
const EDGE = 32;

const DRAGS = new WeakMap<object, DataGridRowDrag>();

/** The grid a drag of rows that left a grid started in: a drop on the same grid is a move inside it. */
let sourceGrid: object | null = null;

/** Where a drop would land: a row and the side of it. */
interface DropTarget {
    readonly index: number;
    readonly key: DataGridKey;
    readonly position: 'before' | 'after' | 'inside';
    readonly row: HTMLElement;
}

interface Press {
    readonly handle: HTMLElement;
    readonly key: DataGridKey;
    readonly offset: number;
    readonly pointerId: number;
    readonly row: HTMLElement;
    readonly x: number;
    readonly y: number;
}

export class DataGridRowDrag {
    readonly #el: HTMLElement;
    readonly #grid: DataGridRootContext;
    #press: Press | null = null;
    #active = false;
    #ghost: HTMLElement | null = null;
    #indicator: HTMLElement | null = null;
    #marked: HTMLElement | null = null;
    #target: DropTarget | null = null;
    #pointer = { x: 0, y: 0 };
    #frame = 0;

    constructor(element: HTMLElement, grid: DataGridRootContext) {
        this.#el = element;
        this.#grid = grid;
        DRAGS.set(grid, this);
        element.addEventListener('dragover', this.#onDragOver);
        element.addEventListener('dragleave', this.#onDragLeave);
        element.addEventListener('drop', this.#onDrop);
    }

    /** The drag controller of the grid's table container. */
    static of(grid: object): DataGridRowDrag | undefined {
        return DRAGS.get(grid);
    }

    destroy(): void {
        this.#end();
        this.#el.removeEventListener('dragover', this.#onDragOver);
        this.#el.removeEventListener('dragleave', this.#onDragLeave);
        this.#el.removeEventListener('drop', this.#onDrop);
        DRAGS.delete(this.#grid);
    }

    // ------------------------------------------------------------------------------------------------------------------------------------
    // Pointer drag from the handle
    // ------------------------------------------------------------------------------------------------------------------------------------

    /** A press on a handle: it becomes a drag once the pointer moves. */
    press(event: PointerEvent, handle: HTMLElement, row: HTMLElement, key: DataGridKey): void {
        if (event.button !== 0 || this.#press) return;
        const rect = row.getBoundingClientRect();
        this.#press = { handle, key, offset: event.clientY - rect.top, pointerId: event.pointerId, row, x: event.clientX, y: event.clientY };
        this.#pointer = { x: event.clientX, y: event.clientY };
        const doc = this.#el.ownerDocument;
        doc.addEventListener('pointermove', this.#onMove, true);
        doc.addEventListener('pointerup', this.#onUp, true);
        doc.addEventListener('pointercancel', this.#onCancel, true);
        doc.addEventListener('keydown', this.#onKey, true);
    }

    readonly #onMove = (event: PointerEvent): void => {
        const press = this.#press;
        if (!press || event.pointerId !== press.pointerId) return;
        this.#pointer = { x: event.clientX, y: event.clientY };
        if (!this.#active) {
            if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_THRESHOLD) return;
            this.#activate(press);
        }
        this.#update();
        this.#scrollAtEdge();
    };

    readonly #onUp = (event: PointerEvent): void => {
        const press = this.#press;
        if (!press || event.pointerId !== press.pointerId) return;
        const target = this.#active ? this.#target : null;
        this.#end();
        if (!target) return;
        const engine = this.#grid.engine;
        if (engine.hasPlugin('tree')) engine.use('tree')?.drop([press.key], target.key, target.position, event);
        else if (target.position !== 'inside') engine.reorderRow(press.key, target.key, target.position, event);
    };

    readonly #onCancel = (event: PointerEvent): void => {
        if (this.#press && event.pointerId === this.#press.pointerId) this.#end();
    };

    readonly #onKey = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape' || !this.#press) return;
        event.preventDefault();
        event.stopPropagation();
        this.#end();
    };

    #activate(press: Press): void {
        this.#active = true;
        const doc = this.#el.ownerDocument;
        const grid = this.#grid;
        this.#el.setAttribute('data-row-reordering', '');
        press.row.setAttribute('data-drag-source', '');
        const rect = press.row.getBoundingClientRect();
        const ghost = doc.createElement('div');
        ghost.className = grid.partClassOf('row-drag-ghost');
        ghost.setAttribute('data-scope', 'datagrid');
        ghost.setAttribute('data-part', 'row-drag-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.textContent = Array.from(press.row.querySelectorAll<HTMLElement>('[data-part="cell"]'))
            .map((cell) => (cell.textContent ?? '').trim())
            .filter((text) => text !== '')
            .join('   ');
        ghost.style.left = `${rect.left}px`;
        ghost.style.width = `${rect.width}px`;
        ghost.style.height = `${rect.height}px`;
        this.#el.appendChild(ghost);
        this.#ghost = ghost;
        this.#indicator = this.#makeIndicator();
    }

    #makeIndicator(): HTMLElement | null {
        const zone = this.#zone();
        if (!zone) return null;
        const indicator = this.#el.ownerDocument.createElement('div');
        indicator.className = this.#grid.partClassOf('row-drop-indicator');
        indicator.setAttribute('data-scope', 'datagrid');
        indicator.setAttribute('data-part', 'row-drop-indicator');
        indicator.setAttribute('aria-hidden', 'true');
        zone.appendChild(indicator);
        return indicator;
    }

    #zone(): HTMLElement | null {
        return this.#el.querySelector<HTMLElement>('[data-part="render-zone"]');
    }

    #update(): void {
        const press = this.#press;
        if (!press || !this.#ghost) return;
        const { y } = this.#pointer;
        this.#ghost.style.transform = `translate3d(0px, ${y - press.offset}px, 0px)`;
        this.#show(this.#targetAt(y, press.key));
    }

    /** The row under a vertical position and the side of it: a tree also drops inside a node. */
    #targetAt(y: number, sourceKey: DataGridKey | null): DropTarget | null {
        const zone = this.#zone();
        if (!zone) return null;
        const engine = this.#grid.engine;
        const rows = Array.from(zone.querySelectorAll<HTMLElement>(':scope > [data-part="row"]'));
        if (rows.length === 0) return null;
        let row = rows.find((candidate) => {
            const rect = candidate.getBoundingClientRect();
            return y >= rect.top && y < rect.bottom;
        });
        row ??= y < (rows[0] as HTMLElement).getBoundingClientRect().top ? rows[0] : rows[rows.length - 1];
        if (!row) return null;
        const index = Number(row.getAttribute('data-index'));
        const key = engine.getKey(index);
        const rect = row.getBoundingClientRect();
        const share = (y - rect.top) / Math.max(1, rect.height);
        const tree = engine.hasPlugin('tree');
        const position: DropTarget['position'] = tree && share > 0.25 && share < 0.75 ? 'inside' : share < 0.5 ? 'before' : 'after';
        if (sourceKey !== null && key === sourceKey) return null;
        return { index, key, position, row };
    }

    #show(target: DropTarget | null): void {
        this.#target = target;
        this.#unmark();
        const indicator = this.#indicator;
        if (!target) {
            if (indicator) indicator.style.display = 'none';
            return;
        }
        if (this.#grid.engine.hasPlugin('tree')) {
            this.#marked = target.row;
            if (target.position === 'inside') target.row.setAttribute('data-drop-target', '');
            else target.row.setAttribute('data-drop-position', target.position);
            if (indicator) indicator.style.display = 'none';
            return;
        }
        if (!indicator) return;
        const zone = this.#zone();
        if (!zone) return;
        const rect = target.row.getBoundingClientRect();
        const top = (target.position === 'before' ? rect.top : rect.bottom - 1) - zone.getBoundingClientRect().top;
        indicator.style.display = '';
        indicator.style.transform = `translateY(${top}px)`;
    }

    #unmark(): void {
        this.#marked?.removeAttribute('data-drop-target');
        this.#marked?.removeAttribute('data-drop-position');
        this.#marked = null;
    }

    /** Scrolls the grid while the pointer sits within 32px of the top or the bottom edge. */
    #scrollAtEdge(): void {
        if (this.#frame) return;
        const step = () => {
            this.#frame = 0;
            if (!this.#active) return;
            const rect = this.#el.getBoundingClientRect();
            const { y } = this.#pointer;
            const header = this.#grid.headerHeight();
            let delta = 0;
            if (y < rect.top + header + EDGE) delta = -Math.min(24, rect.top + header + EDGE - y);
            else if (y > rect.bottom - EDGE) delta = Math.min(24, y - (rect.bottom - EDGE));
            if (delta === 0) return;
            this.#el.scrollTop += delta;
            this.#update();
            this.#frame = requestFrame(step);
        };
        this.#frame = requestFrame(step);
    }

    #end(): void {
        const doc = this.#el.ownerDocument;
        doc.removeEventListener('pointermove', this.#onMove, true);
        doc.removeEventListener('pointerup', this.#onUp, true);
        doc.removeEventListener('pointercancel', this.#onCancel, true);
        doc.removeEventListener('keydown', this.#onKey, true);
        cancelFrame(this.#frame);
        this.#frame = 0;
        this.#press?.row.removeAttribute('data-drag-source');
        this.#ghost?.remove();
        this.#indicator?.remove();
        this.#unmark();
        this.#el.removeAttribute('data-row-reordering');
        this.#ghost = null;
        this.#indicator = null;
        this.#target = null;
        this.#press = null;
        this.#active = false;
    }

    // ------------------------------------------------------------------------------------------------------------------------------------
    // HTML drag: the source of rows and the drop a grid takes
    // ------------------------------------------------------------------------------------------------------------------------------------

    /** A drag of rows starts on a drag source: it carries the rows as JSON and as text. */
    dragStart(event: DragEvent, key: DataGridKey): void {
        const engine = this.#grid.engine;
        const drop = engine.use('rowDrop');
        const transfer = event.dataTransfer;
        if (!drop || !transfer) return;
        const payload = drop.createPayload(key);
        transfer.setData('application/json', payload.json);
        transfer.setData('text/plain', payload.text);
        transfer.effectAllowed = 'copyMove';
        sourceGrid = this.#grid;
        for (const dragged of drop.dragKeys(key)) this.#rowOf(dragged)?.setAttribute('data-drag-source', '');
    }

    /** The drag of rows ended wherever it was dropped. */
    dragEnd(event: DragEvent, key: DataGridKey): void {
        const engine = this.#grid.engine;
        const drop = engine.use('rowDrop');
        const keys = drop?.dragKeys(key) ?? [key];
        for (const dragged of keys) this.#rowOf(dragged)?.removeAttribute('data-drag-source');
        this.#el.querySelectorAll('[data-drag-source]').forEach((row) => row.removeAttribute('data-drag-source'));
        sourceGrid = null;
        const effect = event.dataTransfer?.dropEffect;
        drop?.dragEnd(keys, effect === 'copy' || effect === 'move' ? effect : 'none', event);
    }

    #rowOf(key: DataGridKey): HTMLElement | null {
        const index = this.#grid.engine.getViewIndexOfKey(key);
        return index < 0 ? null : this.#el.querySelector<HTMLElement>(`[data-part="row"][data-index="${index}"]`);
    }

    /** Whether a drag over the grid carries rows or text the grid takes. */
    #accepts(event: DragEvent): boolean {
        if (!this.#grid.engine.use('rowDrop')?.getAcceptDrop()) return false;
        const types = Array.from(event.dataTransfer?.types ?? []);
        return types.includes('application/json') || types.includes('text/plain');
    }

    readonly #onDragOver = (event: DragEvent): void => {
        if (!this.#accepts(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = event.ctrlKey || event.altKey ? 'copy' : 'move';
        this.#el.setAttribute('data-row-drop', '');
        this.#indicator ??= this.#makeIndicator();
        this.#show(this.#targetAt(event.clientY, null));
    };

    readonly #onDragLeave = (event: DragEvent): void => {
        const next = event.relatedTarget as Node | null;
        if (next && this.#el.contains(next)) return;
        this.#clearDrop();
    };

    readonly #onDrop = (event: DragEvent): void => {
        if (!this.#accepts(event)) return;
        event.preventDefault();
        const target = this.#target;
        const transfer = event.dataTransfer;
        const engine = this.#grid.engine;
        this.#clearDrop();
        const position = target && target.position !== 'inside' ? target.position : undefined;
        engine.use('rowDrop')?.drop({
            dropEffect: event.ctrlKey || event.altKey || transfer?.dropEffect === 'copy' ? 'copy' : 'move',
            json: transfer?.getData('application/json') || undefined,
            originalEvent: event,
            position,
            self: sourceGrid === this.#grid,
            targetKey: target?.key ?? null,
            text: transfer?.getData('text/plain') || undefined
        });
    };

    #clearDrop(): void {
        this.#unmark();
        this.#indicator?.remove();
        this.#indicator = null;
        this.#target = null;
        this.#el.removeAttribute('data-row-drop');
    }
}
