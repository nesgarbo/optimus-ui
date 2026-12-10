import { afterEach, describe, expect, it } from 'vitest';
import { handleGroupHeaderKey } from './datagrid-group-keys';

/** A table with two group rows over four header cells, each 50px wide: [a b | c d] over [a b c d]. */
function build() {
    const table = document.createElement('div');
    table.setAttribute('data-part', 'table');
    table.style.cssText = 'position:fixed;left:0;top:0;width:400px';
    const row = (part: string, kind: string, cells: Array<[string, number, number]>) => {
        const element = document.createElement('div');
        element.setAttribute('data-part', 'thead-row');
        element.style.cssText = 'position:relative;height:20px';
        for (const [text, start, span] of cells) {
            const cell = document.createElement('div');
            cell.setAttribute('data-part', part);
            cell.setAttribute('tabindex', '-1');
            if (kind === 'head') cell.setAttribute('data-field', text);
            cell.textContent = text;
            cell.style.cssText = `position:absolute;top:0;height:20px;left:${start * 50}px;width:${span * 50}px`;
            element.appendChild(cell);
        }
        table.appendChild(element);
        return element;
    };
    row('column-group-cell', 'group', [['Top', 0, 4]]);
    row('column-group-cell', 'group', [
        ['Left', 0, 2],
        ['Right', 2, 2]
    ]);
    row('thead-cell', 'head', [
        ['a', 0, 1],
        ['b', 1, 1],
        ['c', 2, 1],
        ['d', 3, 1]
    ]);
    document.body.appendChild(table);
    const grid = { engine: { options: { rtl: false }, use: () => undefined, announce: () => undefined, localeText: () => ({ columnCannotMove: '{field} cannot move that way' }) }, reorderableColumns: () => false };
    const cell = (text: string) => Array.from(table.querySelectorAll<HTMLElement>('[data-part="thead-cell"], [data-part="column-group-cell"]')).find((c) => c.textContent === text) as HTMLElement;
    const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
        target.focus();
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
        Object.defineProperty(event, 'target', { value: target });
        return handleGroupHeaderKey(event, table, grid as never);
    };
    return { table, cell, press };
}

describe('group header keyboard navigation', () => {
    afterEach(() => document.querySelectorAll('[data-part="table"]').forEach((t) => t.remove()));

    it('arrow up from a column header goes to the group cell above it', () => {
        const { cell, press } = build();
        expect(press(cell('c'), 'ArrowUp')).toBe(true);
        expect(document.activeElement).toBe(cell('Right'));
    });

    it('arrow up from a group cell goes to the group row above, and arrow down goes back to the header cell it came from', () => {
        const { cell, press } = build();
        press(cell('d'), 'ArrowUp');
        press(cell('Right'), 'ArrowUp');
        expect(document.activeElement).toBe(cell('Top'));
        press(cell('Top'), 'ArrowDown');
        expect(document.activeElement).toBe(cell('Right'));
        press(cell('Right'), 'ArrowDown');
        expect(document.activeElement).toBe(cell('d'));
    });

    it('arrow keys step over a whole group cell and stop at the ends', () => {
        const { cell, press } = build();
        press(cell('Left'), 'ArrowRight');
        expect(document.activeElement).toBe(cell('Right'));
        press(cell('Right'), 'ArrowRight');
        expect(document.activeElement).toBe(cell('Right'));
        press(cell('Right'), 'ArrowLeft');
        expect(document.activeElement).toBe(cell('Left'));
    });

    it('Ctrl+Home goes to the first group cell', () => {
        const { cell, press } = build();
        expect(press(cell('Right'), 'Home', { ctrlKey: true })).toBe(true);
        expect(document.activeElement).toBe(cell('Top'));
    });

    it('leaves other keys and header cells without a group row to the grid', () => {
        const { cell, press } = build();
        expect(press(cell('a'), 'ArrowDown')).toBe(false);
        expect(press(cell('Left'), 'Enter')).toBe(false);
    });

    it('Ctrl+Shift+Arrow with no reorder plugin moves nothing', () => {
        const { cell, press } = build();
        expect(press(cell('Left'), 'ArrowRight', { ctrlKey: true, shiftKey: true })).toBe(false);
        expect(document.activeElement).toBe(cell('Left'));
    });
});
