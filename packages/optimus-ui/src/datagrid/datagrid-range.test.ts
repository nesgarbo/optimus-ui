import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridCellEditEvent, DataGridPasteEvent, DataGridSelection } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EMPTY_SELECTION, applyCellChanges, editingPlugin, fillHandlePlugin, frozenPlugin, historyPlugin } from './core';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule, DataGridParts } from './datagrid.module';

// Ranges, the fill handle, the clipboard and the context menu with the trusted-shaped events the parts read: a press and a move across cells select a
// range that is drawn in the render zone; the handle fills; copy and paste go through the clipboard events; a right click opens the menu.

interface Row {
    id: number;
    name: string;
    price: number;
    qty: number;
}

const makeRows = (): Row[] => Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}`, price: (i + 1) * 10, qty: (i * 7) % 13 }));

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            ariaLabel="Items"
            [plugins]="plugins"
            editMode="cell"
            selectionMode="multiple"
            selectionUnit="range"
            [fillHandle]="true"
            [(selection)]="selection"
            (cellEdit)="onEdit($event)"
            (cellsPaste)="pastes.push($event)"
        >
            <p-data-grid-table-container [style.height.px]="400" [style.width.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="qty" dataType="number" [width]="120" [editable]="true"><p-data-grid-thead-title>Qty</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="qty" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Item actions" [defaultItems]="true">
                <ng-template pDataGridContextMenuDef let-menu>
                    <button type="button" role="menuitem" class="mine">Copy {{ menu.text }}</button>
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = signal<Row[]>(makeRows());
    readonly plugins = [editingPlugin(), historyPlugin(), fillHandlePlugin(), frozenPlugin()];
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly edits: DataGridCellEditEvent[] = [];
    readonly pastes: DataGridPasteEvent[] = [];
    onEdit(event: DataGridCellEditEvent): void {
        this.edits.push(event);
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}

describe('DataGrid ranges, clipboard and context menu', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 60));
        await fixture.whenStable();
    };
    const cell = (index: number, field: string) => root.querySelector<HTMLElement>(`[data-part="row"][data-index="${index}"] [data-part="cell"][data-field="${field}"]`) as HTMLElement;
    const centre = (element: HTMLElement) => {
        const box = element.getBoundingClientRect();
        return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
    };
    const pointer = async (target: EventTarget, type: string, at: { clientX: number; clientY: number }, init: PointerEventInit = {}) => {
        target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, cancelable: true, isPrimary: true, pointerId: 1, ...at, ...init }));
        await settle();
    };
    const dragCells = async (from: HTMLElement, to: HTMLElement) => {
        await pointer(from, 'pointerdown', centre(from));
        await pointer(to, 'pointermove', centre(to));
        await pointer(to, 'pointerup', centre(to));
    };
    const ranges = () => Array.from(root.querySelectorAll<HTMLElement>('[data-part="range"]'));

    beforeEach(async () => {
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}[hidden]{display:none!important}[data-scope="datagrid"][data-part="range"],[data-scope="datagrid"][data-part="fill-preview"]{position:absolute;top:0;left:0;pointer-events:none}[data-scope="datagrid"][data-part="fill-handle"]{position:absolute;width:8px;height:8px;inset-block-end:-5px;inset-inline-end:-5px;pointer-events:auto}';
            document.head.appendChild(sheet);
        }
        await TestBed.configureTestingModule({ imports: [Host, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await settle();
        root = fixture.nativeElement.querySelector('p-data-grid-root');
    });

    afterEach(() => fixture.destroy());

    it('selects a range by dragging across cells and draws it in the render zone', async () => {
        await dragCells(cell(0, 'name'), cell(1, 'price'));
        expect(host.selection().ranges).toHaveLength(1);
        const zone = root.querySelector('[data-part="render-zone"]') as HTMLElement;
        expect(zone.hasAttribute('data-range')).toBe(true);
        const [range] = ranges();
        expect(range?.parentElement).toBe(zone);
        expect(range?.getAttribute('data-zone')).toBe('center');
        expect(range?.getAttribute('aria-hidden')).toBe('true');
        expect(range?.className).toContain('p-data-grid-range');
        expect(range?.style.transform).toBe('translate(0px, 0px)');
        expect(parseFloat(range?.style.width ?? '0')).toBeCloseTo(cell(0, 'name').getBoundingClientRect().width + cell(0, 'price').getBoundingClientRect().width, 0);
        expect(range?.style.height).toBe('80px');
        const selected = Array.from(root.querySelectorAll('[data-part="cell"][aria-selected="true"]')).map((c) => `${c.closest('[data-part="row"]')?.getAttribute('data-index')}:${c.getAttribute('data-field')}`);
        expect(selected.sort()).toEqual(['0:name', '0:price', '1:name', '1:price']);
    });

    it('draws a fill handle on the last range and fills a series down with one change', async () => {
        await dragCells(cell(0, 'qty'), cell(1, 'qty'));
        const handle = root.querySelector<HTMLElement>('[data-part="fill-handle"]') as HTMLElement;
        expect(handle.parentElement?.getAttribute('data-part')).toBe('range');
        await pointer(handle, 'pointerdown', centre(handle));
        await pointer(document, 'pointermove', centre(cell(4, 'qty')));
        expect(root.querySelector('[data-part="table-container"]')?.hasAttribute('data-filling')).toBe(true);
        const preview = root.querySelector<HTMLElement>('[data-part="fill-preview"]') as HTMLElement;
        expect(preview.style.height).toBe('120px');
        await pointer(document, 'pointerup', centre(cell(4, 'qty')));
        expect(root.querySelector('[data-part="table-container"]')?.hasAttribute('data-filling')).toBe(false);
        expect(root.querySelector('[data-part="fill-preview"]')).toBeNull();
        expect(host.edits).toHaveLength(1);
        expect(host.edits[0]?.origin).toBe('fill');
        // 0, 7 continue as 14, 21, 28.
        expect(host.edits[0]?.changes.map((c) => c.value)).toEqual([14, 21, 28]);
    });

    it('copies the range as tab separated text and an HTML table', async () => {
        await dragCells(cell(0, 'name'), cell(1, 'price'));
        cell(0, 'name').focus();
        const data = new DataTransfer();
        cell(0, 'name').dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: data }));
        expect(data.getData('text/plain')).toBe('Item 1\t10\nItem 2\t20');
        expect(data.getData('text/html')).toContain('<td>Item 1</td>');
    });

    it('copies when the browser sends the copy of a key press to the body, as it does with no text selected', async () => {
        await dragCells(cell(0, 'name'), cell(1, 'price'));
        await host.grid().focusCell(1, 'name');
        await settle();
        expect(root.contains(document.activeElement)).toBe(true);
        const data = new DataTransfer();
        document.body.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: data }));
        expect(data.getData('text/plain')).toBe('Item 1\t10\nItem 2\t20');
        // A copy while the focus is outside the grid is not the grid's.
        (document.activeElement as HTMLElement).blur();
        const other = new DataTransfer();
        document.body.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: other }));
        expect(other.getData('text/plain')).toBe('');
    });

    it('cuts with Ctrl+X, which fires no cut event on a cell: the key runs the copy and the grid clears the cells', async () => {
        await dragCells(cell(0, 'name'), cell(0, 'price'));
        await host.grid().focusCell(1, 'name');
        await settle();
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ctrlKey: true, key: 'x' }));
        await settle();
        expect(host.edits.at(-1)?.origin).toBe('fill');
        expect(host.edits.at(-1)?.changes[0]).toMatchObject({ field: 'name', value: null });
    });

    it('pastes a block into the cells as one change and reports it in cellsPaste', async () => {
        await host.grid().focusCell(3, 'price');
        await settle();
        const data = new DataTransfer();
        data.setData('text/plain', '7\t8\n9\t10');
        cell(2, 'price').dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
        await settle();
        expect(host.pastes[0]?.rows).toEqual([
            ['7', '8'],
            ['9', '10']
        ]);
        expect(host.pastes[0]?.target).toEqual({ field: 'price', rowKey: 3 });
        expect(host.edits.at(-1)?.origin).toBe('paste');
        expect(host.edits.at(-1)?.changes).toHaveLength(4);
        expect(cell(2, 'price').textContent?.trim()).toBe('7');
        expect(cell(3, 'qty').textContent?.trim()).toBe('10');
    });

    it('opens the context menu on a right click, marks the row and closes on Escape', async () => {
        const menu = root.querySelector<HTMLElement>('[data-part="context-menu"]') as HTMLElement;
        expect(menu.getAttribute('role')).toBe('menu');
        expect(menu.getAttribute('popover')).toBe('manual');
        expect(menu.getAttribute('aria-label')).toBe('Item actions');
        expect(menu.hasAttribute('hidden')).toBe(true);
        const target = cell(2, 'name');
        target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 120 }));
        await settle();
        expect(menu.hasAttribute('data-open')).toBe(true);
        expect(menu.hasAttribute('hidden')).toBe(false);
        expect(root.querySelector('[data-part="row"][data-index="2"]')?.hasAttribute('data-context-menu')).toBe(true);
        expect(menu.querySelector('.mine')?.textContent?.trim()).toBe('Copy Item 3');
        const labels = Array.from(menu.querySelectorAll('[role="menuitem"]')).map((item) => item.textContent?.trim());
        expect(labels).toContain('Copy');
        expect(labels).toContain('Insert row above');
        expect(labels).toContain('Pin row to top');
        expect(labels).toContain('Hide column');
        expect((menu.querySelector('[role="menuitem"]:nth-child(1)') as HTMLElement).getAttribute('role')).toBe('menuitem');
        menu.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
        await settle();
        expect(menu.hasAttribute('data-open')).toBe(false);
        expect(root.querySelector('[data-part="row"][data-index="2"]')?.hasAttribute('data-context-menu')).toBe(false);
    });

    it('leaves the browser menu to a right click with Shift held', async () => {
        const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, shiftKey: true });
        cell(0, 'name').dispatchEvent(event);
        await settle();
        expect(event.defaultPrevented).toBe(false);
        expect(root.querySelector('[data-part="context-menu"]')?.hasAttribute('data-open')).toBe(false);
    });
});
