import type { DataGridColumnReorderApi } from '@openng/optimus-ui/types/datagrid';
import type { DataGridRootContext } from './datagrid-context';
import { requestFrame } from './core/frame';

const GROUP = '[data-part="column-group-cell"]';
const HEAD = '[data-part="thead-cell"]';

/** The horizontal middle of an element, in viewport coordinates. */
function middle(element: HTMLElement): number {
    const box = element.getBoundingClientRect();
    return box.left + box.width / 2;
}

/** The rows of the header that hold group cells, from the top of the header down. */
function groupRows(table: HTMLElement): HTMLElement[] {
    return Array.from(table.querySelectorAll<HTMLElement>('[data-part="thead-row"]')).filter((row) => row.querySelector(GROUP));
}

/** The cell of a row that covers a horizontal position, or the nearest one when none does. */
function coveringAt(row: HTMLElement, selector: string, x: number): HTMLElement | null {
    let best: HTMLElement | null = null;
    let gap = Infinity;
    for (const cell of Array.from(row.querySelectorAll<HTMLElement>(selector))) {
        const box = cell.getBoundingClientRect();
        const distance = x < box.left ? box.left - x : x > box.right ? x - box.right : 0;
        if (distance < gap) {
            gap = distance;
            best = cell;
        }
    }
    return best;
}

function focusCell(cell: HTMLElement | null): boolean {
    if (!cell) return false;
    cell.focus({ preventScroll: false });
    return true;
}

/** The text of a group cell without the toggle button. */
function labelOf(cell: HTMLElement): string {
    const label = cell.querySelector('[data-part="column-group-label"]');
    return (label ?? cell).textContent?.trim() ?? '';
}

/** The fields of the header cells under a group cell, left to right. */
function fieldsUnder(table: HTMLElement, cell: HTMLElement): string[] {
    const box = cell.getBoundingClientRect();
    const found: Array<{ field: string; left: number }> = [];
    for (const head of Array.from(table.querySelectorAll<HTMLElement>(HEAD))) {
        const field = head.getAttribute('data-field');
        const x = middle(head);
        if (field && x >= box.left && x <= box.right) found.push({ field, left: head.getBoundingClientRect().left });
    }
    return found.sort((a, b) => a.left - b.left).map((item) => item.field);
}

/** The header cell the focus came from, to go back to it with the arrow down. */
const origins = new WeakMap<HTMLElement, HTMLElement>();

/** The place a move between group rows keeps: the header cell the focus came from while it is under the group, else the middle of the group. */
function anchorOf(group: HTMLElement): number {
    const origin = origins.get(group);
    if (origin?.isConnected) {
        const x = middle(origin);
        const box = group.getBoundingClientRect();
        if (x >= box.left && x <= box.right) return x;
    }
    return middle(group);
}

/**
 * Keyboard navigation of the group row of the column header, as in the original: arrow up from a column header goes to the group cell above it,
 * left and right arrows step over a whole group cell, arrow down goes back to the column header, Ctrl or Cmd with Home goes to the first group
 * cell, and Ctrl or Cmd with Shift and an arrow moves the focused group.
 *
 * @returns Whether the key was handled.
 * @internal
 */
export function handleGroupHeaderKey(event: KeyboardEvent, table: HTMLElement, grid: DataGridRootContext): boolean {
    const target = event.target as HTMLElement | null;
    if (!target?.closest) return false;
    const group = target === target.closest<HTMLElement>(GROUP) && table.contains(target) ? target : null;
    const rtl = grid.engine.options.rtl;
    const mod = event.ctrlKey || event.metaKey;
    if (!group) {
        if (event.key !== 'ArrowUp' || mod || event.altKey || event.shiftKey || target.getAttribute('data-part') !== 'thead-cell' || !table.contains(target)) return false;
        const rows = groupRows(table);
        const above = rows[rows.length - 1];
        if (!above) return false;
        const cell = coveringAt(above, GROUP, middle(target));
        if (!cell) return false;
        origins.set(cell, target);
        event.preventDefault();
        return focusCell(cell);
    }
    const row = group.closest<HTMLElement>('[data-part="thead-row"]');
    const rows = groupRows(table);
    const at = row ? rows.indexOf(row) : -1;
    if (!row || at < 0) return false;
    const siblings = Array.from(row.querySelectorAll<HTMLElement>(GROUP)).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const index = siblings.indexOf(group);
    const key = event.key;
    if ((key === 'ArrowLeft' || key === 'ArrowRight') && mod && event.shiftKey) {
        event.preventDefault();
        return moveGroup(grid, table, group, siblings, rows, at, (key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1));
    }
    if (mod || event.altKey || event.shiftKey) {
        if (key === 'Home' && mod && !event.altKey && !event.shiftKey) {
            const first = rows[0]?.querySelector<HTMLElement>(GROUP);
            if (first) {
                event.preventDefault();
                return focusCell(Array.from(rows[0]?.querySelectorAll<HTMLElement>(GROUP) ?? []).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0] ?? first);
            }
        }
        return false;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const step = (key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1);
        const next = siblings[index + step];
        event.preventDefault();
        return next ? focusCell(next) : true;
    }
    if (key === 'ArrowUp') {
        const above = rows[at - 1];
        event.preventDefault();
        if (above) {
            const cell = coveringAt(above, GROUP, anchorOf(group));
            if (cell) origins.set(cell, origins.get(group) ?? (null as unknown as HTMLElement));
            return focusCell(cell);
        }
        return true;
    }
    if (key === 'ArrowDown') {
        event.preventDefault();
        const below = rows[at + 1];
        if (below) {
            const cell = coveringAt(below, GROUP, anchorOf(group));
            if (cell) origins.set(cell, origins.get(group) ?? (null as unknown as HTMLElement));
            return focusCell(cell);
        }
        const box = group.getBoundingClientRect();
        const remembered = origins.get(group);
        if (remembered && remembered.isConnected) {
            const x = middle(remembered);
            if (x >= box.left && x <= box.right) return focusCell(remembered);
        }
        const heads = Array.from(table.querySelectorAll<HTMLElement>(HEAD)).filter((head) => {
            const x = middle(head);
            return x >= box.left && x <= box.right;
        });
        heads.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
        return focusCell(heads[rtl ? heads.length - 1 : 0] ?? null);
    }
    return false;
}

/** Moves a group over the neighbour it shares its parent with: the next place the move can take. */
function moveGroup(grid: DataGridRootContext, table: HTMLElement, group: HTMLElement, siblings: HTMLElement[], rows: HTMLElement[], at: number, step: number): boolean {
    const engine = grid.engine;
    const api = engine.use('columnReorder') as DataGridColumnReorderApi | undefined;
    if (!api || !grid.reorderableColumns()) return false;
    const label = labelOf(group);
    const fields = fieldsUnder(table, group);
    const first = fields[0];
    const index = siblings.indexOf(group);
    const neighbour = siblings[index + step];
    const parent = at > 0 ? coveringAt(rows[at - 1] as HTMLElement, GROUP, middle(group)) : null;
    const inside = (cell: HTMLElement): boolean => {
        if (!parent) return true;
        const box = parent.getBoundingClientRect();
        const x = middle(cell);
        return x >= box.left && x <= box.right;
    };
    const position = first === undefined ? null : engine.columns.position(first);
    if (first === undefined || !position || !neighbour || !inside(neighbour)) {
        engine.announce(engine.localeText().columnCannotMove.replace('{field}', label));
        return true;
    }
    const span = fieldsUnder(table, neighbour).length;
    const to = position.index + (step > 0 ? span : -span);
    const moved = api.moveGroup(fields, to, label);
    if (moved) requestFrame(() => group.isConnected && group.focus());
    return true;
}
