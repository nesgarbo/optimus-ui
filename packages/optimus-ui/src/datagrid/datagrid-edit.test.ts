import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridCellEditEvent, DataGridEditMode, DataGridRowEditEvent } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyCellChanges, changesPlugin, editingPlugin, historyPlugin } from './core';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule, DataGridParts } from './datagrid.module';

// Editing the way a consumer writes it: the plugins, `editMode`, an editable header cell, a body that draws a cell for each column and the
// editor parts. What this protects: the DOM of an open editor, the keys that open and end an edit, validation messages, row editing, the
// unsaved-change marks and undo, all with the trusted DOM events the grid reads.

interface Row {
    id: number;
    name: string;
    price: number;
    locked: boolean;
}

const makeRows = (): Row[] => Array.from({ length: 12 }, (_, i) => ({ id: i + 1, locked: i === 1, name: `Item ${i + 1}`, price: (i + 1) * 10 }));

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Items" [plugins]="plugins" [editMode]="mode()" [validate]="validate" [cellEditable]="canEdit" (cellEdit)="onEdit($event)" (rowEditSave)="onRowSave($event)">
            <p-data-grid-table-container [style.height.px]="320" [style.width.px]="640">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="60"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="200"><p-data-grid-thead-title>Actions</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #content="pDataGridCellEditorContent">
                                        <input class="custom" type="text" [value]="content.value()" (input)="content.set($any($event.target).value)" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="actions"><p-data-grid-row-editor /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = signal<Row[]>(makeRows());
    readonly mode = signal<DataGridEditMode>('cell');
    readonly plugins = [editingPlugin(), historyPlugin(), changesPlugin()];
    readonly edits: DataGridCellEditEvent[] = [];
    readonly saves: DataGridRowEditEvent[] = [];
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'name' && String(value ?? '').trim() === '' ? 'A name is required' : null);
    readonly canEdit = (row: Row): boolean => !row.locked;
    onEdit(event: DataGridCellEditEvent): void {
        this.edits.push(event);
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
    onRowSave(event: DataGridRowEditEvent): void {
        this.saves.push(event);
    }
}

describe('DataGrid editing', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const cell = (index: number, field: string) => root.querySelector<HTMLElement>(`[data-part="row"][data-index="${index}"] [data-part="cell"][data-field="${field}"]`) as HTMLElement;
    const key = async (target: Element, init: KeyboardEventInit) => {
        target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
        await settle();
    };
    const click = async (target: Element) => {
        target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await settle();
    };
    const editor = () => root.querySelector<HTMLInputElement>('[data-part="cell-editor-input"]');

    beforeEach(async () => {
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}[hidden]{display:none!important}';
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

    it('marks the cells read only or editable and draws an editor in an editable cell', () => {
        expect(root.querySelector('[data-part="table"]')?.getAttribute('aria-readonly')).toBe('false');
        expect(cell(0, 'id').getAttribute('aria-readonly')).toBe('true');
        expect(cell(0, 'name').getAttribute('aria-readonly')).toBe('false');
        expect(cell(0, 'name').hasAttribute('data-editable')).toBe(true);
        // The original draws plain text in an editable cell of its own and builds the editor when the edit starts.
        expect(cell(0, 'name').querySelector('[data-part="cell-editor"]')).toBeNull();
        expect(cell(0, 'name').textContent).toBe('Item 1');
        expect(cell(0, 'name').hasAttribute('data-fast')).toBe(true);
        // A locked row is read only for every column.
        expect(cell(1, 'name').getAttribute('aria-readonly')).toBe('true');
    });

    it('opens a cell on a click with the built-in text field, text selected, and marks the cell and the editor', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        expect(input).not.toBeNull();
        expect(input.value).toBe('Item 1');
        expect(input.getAttribute('aria-label')).toBe('Name');
        expect(cell(0, 'name').hasAttribute('data-editing')).toBe(true);
        expect(cell(0, 'name').querySelector('[data-part="cell-editor"]')?.hasAttribute('data-editing')).toBe(true);
        expect(document.activeElement).toBe(input);
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 6]);
    });

    it('keeps the focus in the editor when the grid focuses the active cell after a click opened it', async () => {
        await click(cell(0, 'name'));
        expect(document.activeElement).toBe(editor());
        // The pointer path queues a focus of the active cell next to the click; it must not take the focus from the open editor.
        host.grid().focusActive();
        await settle();
        expect(document.activeElement).toBe(editor());
        await key(editor() as Element, { key: 'Escape' });
        expect(editor()).toBeNull();
        expect(document.activeElement).toBe(cell(0, 'name'));
    });

    it('announces the edit with the row number of aria-rowindex, the header row counting', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        input.value = 'Other';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Tab' });
        expect(root.querySelector('[data-part="live-region"]')?.textContent).toContain('Edited Name, row 2');
    });

    it('does not open a locked cell', async () => {
        await click(cell(1, 'name'));
        expect(editor()).toBeNull();
    });

    it('commits with Enter as one cellEdit, moves down and closes the editor', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        input.value = 'Renamed';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Enter' });
        expect(host.edits).toHaveLength(1);
        expect(host.edits[0]?.origin).toBe('edit');
        expect(host.edits[0]?.changes).toEqual([{ field: 'name', key: 1, oldValue: 'Item 1', value: 'Renamed' }]);
        expect(editor()).toBeNull();
        expect(cell(0, 'name').textContent?.trim()).toBe('Renamed');
        expect(host.grid().getActiveCell()?.key).toBe(2);
    });

    it('cancels with Escape and writes nothing', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        input.value = 'Nope';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Escape' });
        expect(editor()).toBeNull();
        expect(host.edits).toHaveLength(0);
        expect(cell(0, 'name').textContent?.trim()).toBe('Item 1');
    });

    it('opens a cell with a printable key, which replaces the value', async () => {
        const target = cell(0, 'name');
        target.focus();
        await key(target, { key: 'z' });
        const input = editor() as HTMLInputElement;
        expect(input.value).toBe('z');
        expect(input.selectionStart).toBe(1);
    });

    it('opens a cell with Enter, F2 and tab commits and moves right', async () => {
        const target = cell(0, 'name');
        target.focus();
        await click(target);
        await key(editor() as HTMLInputElement, { key: 'Escape' });
        target.focus();
        await key(target, { key: 'F2' });
        expect(editor()).not.toBeNull();
        await key(editor() as HTMLInputElement, { key: 'Tab' });
        expect(editor()).toBeNull();
        expect(host.grid().getActiveCell()?.field).toBe('price');
    });

    it('refuses a value with a message, aria-invalid and aria-describedby, and keeps the editor open', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        input.value = '  ';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Enter' });
        const message = root.querySelector('[data-part="cell-editor-error"]') as HTMLElement;
        expect(message.textContent?.trim()).toBe('A name is required');
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(input.getAttribute('aria-describedby')).toBe(message.id);
        // The original marks the field only; the cell carries no invalid attribute of its own.
        expect(cell(0, 'name').hasAttribute('data-invalid')).toBe(false);
        expect(cell(0, 'name').hasAttribute('aria-invalid')).toBe(false);
        expect(host.edits).toHaveLength(0);
        expect(root.querySelector('[data-part="alert-region"]')?.textContent).toContain('A name is required');
    });

    it('reads typed text by the data type and refuses text in a number column', async () => {
        await click(cell(2, 'price'));
        const input = cell(2, 'price').querySelector<HTMLInputElement>('.custom') as HTMLInputElement;
        expect(input.closest('[data-part="cell-editor-content"]')?.hasAttribute('hidden')).toBe(false);
        input.value = 'abc';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
        expect(root.querySelector('[data-part="cell-editor-error"]')).not.toBeNull();
        input.value = '77';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Enter' });
        expect(host.edits[0]?.changes[0]?.value).toBe(77);
    });

    it('shows the content part only while its cell is edited and keeps the display text out of it', async () => {
        const content = cell(2, 'price').querySelector('[data-part="cell-editor-content"]') as HTMLElement;
        expect(content.hasAttribute('hidden')).toBe(true);
        expect(cell(2, 'price').querySelector('[data-part="cell-editor"]')?.textContent?.trim()).toBe('30');
        await click(cell(2, 'price'));
        expect(content.hasAttribute('hidden')).toBe(false);
        expect(content.hasAttribute('data-editing')).toBe(true);
    });

    it('marks changed cells and rows, tracks them and takes a change back with undo', async () => {
        await click(cell(0, 'name'));
        const input = editor() as HTMLInputElement;
        input.value = 'Changed';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await key(input, { key: 'Enter' });
        expect(cell(0, 'name').hasAttribute('data-modified')).toBe(true);
        expect(root.querySelector('[data-part="row"][data-index="0"]')?.hasAttribute('data-modified')).toBe(true);
        expect(host.grid().pendingChanges()).toEqual({ cells: 1, rows: 1 });
        expect(host.grid().canUndo()).toBe(true);
        host.grid().undo();
        await settle();
        expect(host.edits.at(-1)?.origin).toBe('undo');
        expect(cell(0, 'name').textContent?.trim()).toBe('Item 1');
        expect(cell(0, 'name').hasAttribute('data-modified')).toBe(false);
        expect(host.grid().canRedo()).toBe(true);
    });

    describe('row mode', () => {
        beforeEach(async () => {
            host.mode.set('row');
            await settle();
        });

        it('draws the edit button and opens every editable cell of the row', async () => {
            const init = cell(0, 'actions').querySelector<HTMLElement>('[data-part="row-editor-init"]') as HTMLElement;
            expect(init.tagName).toBe('BUTTON');
            expect(init.textContent?.trim()).toBe('Edit row');
            await click(init);
            const row = root.querySelector('[data-part="row"][data-index="0"]') as HTMLElement;
            expect(row.hasAttribute('data-editing')).toBe(true);
            expect(cell(0, 'name').hasAttribute('data-editing')).toBe(true);
            expect(cell(0, 'price').hasAttribute('data-editing')).toBe(true);
            expect(cell(0, 'actions').querySelector('[data-part="row-editor"]')?.hasAttribute('data-editing')).toBe(true);
            expect(cell(0, 'actions').querySelector('[data-part="row-editor-init"]')).toBeNull();
            expect(cell(0, 'actions').querySelector('[data-part="row-editor-save"]')?.textContent?.trim()).toBe('Save row');
            expect(cell(0, 'actions').querySelector('[data-part="row-editor-cancel"]')?.textContent?.trim()).toBe('Cancel editing');
            expect(document.activeElement).toBe(cell(0, 'name').querySelector('[data-part="cell-editor-input"]'));
        });

        it('saves the row as one change with rowEditSave and cellEdit', async () => {
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-init"]') as HTMLElement);
            const name = cell(0, 'name').querySelector<HTMLInputElement>('[data-part="cell-editor-input"]') as HTMLInputElement;
            name.value = 'Row saved';
            name.dispatchEvent(new Event('input', { bubbles: true }));
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-save"]') as HTMLElement);
            expect(host.saves).toHaveLength(1);
            expect((host.saves[0]?.newData as Row).name).toBe('Row saved');
            expect(host.edits[0]?.changes.map((c) => c.field)).toEqual(['name']);
            expect(root.querySelector('[data-part="row"][data-index="0"]')?.hasAttribute('data-editing')).toBe(false);
        });

        it('makes the cell the edit opened on the active one, so Escape gives the focus back to it', async () => {
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-init"]') as HTMLElement);
            expect(host.grid().getActiveCell()?.field).toBe('name');
            await key(cell(0, 'name').querySelector('[data-part="cell-editor-input"]') as Element, { key: 'Escape' });
            expect(document.activeElement).toBe(cell(0, 'name'));
        });

        it('saves with Enter and moves down a row, and announces the row of aria-rowindex', async () => {
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-init"]') as HTMLElement);
            const name = cell(0, 'name').querySelector<HTMLInputElement>('[data-part="cell-editor-input"]') as HTMLInputElement;
            name.value = 'Entered';
            name.dispatchEvent(new Event('input', { bubbles: true }));
            await key(name, { key: 'Enter' });
            expect(host.saves).toHaveLength(1);
            expect(host.grid().getActiveCell()).toMatchObject({ field: 'name', key: 2 });
            expect(root.querySelector('[data-part="live-region"]')?.textContent).toContain('Edited Name, row 2');
        });

        it('cancels the row and drops the drafts', async () => {
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-init"]') as HTMLElement);
            await click(cell(0, 'actions').querySelector('[data-part="row-editor-cancel"]') as HTMLElement);
            // A press on a button inside a cell makes that cell the active one, as in the original; the edit button is the exception (see above).
            expect(host.grid().getActiveCell()?.field).toBe('actions');
            expect(host.saves).toHaveLength(0);
            expect(root.querySelector('[data-part="row"][data-index="0"]')?.hasAttribute('data-editing')).toBe(false);
        });
    });
});
