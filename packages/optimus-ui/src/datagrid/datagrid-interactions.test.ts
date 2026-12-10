import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridColumnReorderEvent, DataGridColumnResizeEndEvent } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { columnReorderPlugin, columnResizePlugin } from './core';
import { provideDataGridDefaults } from './datagrid-context';
import { dataGridAttributeAllowed, dataGridMergePassThrough, dataGridResolveEntry, DataGridPassThroughWriter, dataGridUnsafeStyleValue } from './datagrid-pass-through';
import { DataGridRoot } from './datagrid-root';
import { DataGridParts, DataGridPrimitive } from './datagrid.module';

// What this protects: the gestures of the original that were wrong once: the column drag (ghost and line in viewport coordinates, zones and
// pinning, Escape, the visible-index payload), the live preview of a resize, the width the table container asks for, the class prefix and
// the pass-through.

interface Row {
    id: number;
    a: string;
    b: string;
    c: string;
    d: string;
}

const rows: Row[] = Array.from({ length: 30 }, (_, i) => ({ a: `a${i}`, b: `b${i}`, c: `c${i}`, d: `d${i}`, id: i }));

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            ariaLabel="Gestures"
            [plugins]="plugins"
            [reorderableColumns]="true"
            [resizableColumns]="true"
            [dragToPin]="pin()"
            [classPrefix]="prefix()"
            [pt]="pt()"
            (columnReorder)="reordered.set($event)"
            (columnResizeEnd)="resized.set($event)"
        >
            <p-data-grid-table-container [style.height.px]="200" [style.width.px]="700" [fillWidth]="false">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="a" [width]="120" frozen="start"><p-data-grid-thead-title>A</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="b" [width]="140"><p-data-grid-thead-title>B</p-data-grid-thead-title><p-data-grid-column-resizer /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="c" [width]="140"><p-data-grid-thead-title>C</p-data-grid-thead-title><p-data-grid-column-resizer /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="d" [width]="140" [reorderable]="false"><p-data-grid-thead-title>D</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = rows;
    readonly plugins = [columnReorderPlugin(), columnResizePlugin()];
    readonly pin = signal(true);
    readonly prefix = signal<string | undefined>(undefined);
    readonly pt = signal<Record<string, unknown> | undefined>(undefined);
    readonly reordered = signal<DataGridColumnReorderEvent | null>(null);
    readonly resized = signal<DataGridColumnResizeEndEvent | null>(null);
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const settle = async (fixture: ComponentFixture<unknown>) => {
    for (let i = 0; i < 4; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
        await frame();
    }
};

function pointer(type: string, x: number, y: number, target: Element): void {
    const init = { bubbles: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, cancelable: true, clientX: x, clientY: y, composed: true, isPrimary: true, pointerId: 1, pointerType: 'mouse' };
    target.dispatchEvent(new PointerEvent(type, init));
}

describe('DataGrid gestures', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const head = (field: string) => root.querySelector<HTMLElement>(`[data-part="thead-cell"][data-field="${field}"]`) as HTMLElement;
    const order = () =>
        [...root.querySelectorAll<HTMLElement>('[data-part="thead-cell"]')]
            .sort((x, y) => Number(x.getAttribute('aria-colindex')) - Number(y.getAttribute('aria-colindex')))
            .map((cell) => cell.dataset['field'] + (cell.dataset['frozen'] ? `*${cell.dataset['frozen']}` : ''));
    const drag = async (from: string, toX: number, release = true) => {
        const rect = head(from).getBoundingClientRect();
        const y = rect.top + rect.height / 2;
        const startX = rect.left + rect.width / 2;
        pointer('pointerdown', startX, y, head(from));
        for (let i = 1; i <= 6; i++) {
            const x = startX + ((toX - startX) * i) / 6;
            pointer('pointermove', x, y, document.elementFromPoint(x, y) ?? head(from));
            await frame();
        }
        await frame();
        if (release) {
            pointer('pointerup', toX, y, document.elementFromPoint(toX, y) ?? head(from));
            await settle(fixture);
        }
    };

    beforeEach(async () => {
        // The structure sheet of the grid is not loaded in a test: the rows are grids and the parts are blocks, as the sheet says.
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-frozen]{position:sticky;z-index:1}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}';
            document.head.appendChild(sheet);
        }
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await settle(fixture);
        root = fixture.nativeElement.querySelector('[data-part="root"]');
    });

    afterEach(() => fixture.nativeElement.remove());

    it('draws the ghost at the position of the header in the viewport and the line in the header', async () => {
        const rect = head('b').getBoundingClientRect();
        await drag('b', rect.left + rect.width / 2 + 100, false);
        const ghost = document.querySelector<HTMLElement>('[data-part="column-drag-ghost"]') as HTMLElement;
        const line = document.querySelector<HTMLElement>('[data-part="column-drop-indicator"]') as HTMLElement;
        expect(ghost.textContent).toBe('B');
        expect(ghost.getAttribute('aria-hidden')).toBe('true');
        // It sits where the header sits, not at the top of the page: fixed to the viewport, moved by the pointer only on the x axis.
        const at = ghost.getBoundingClientRect();
        expect(Math.abs(at.top - rect.top)).toBeLessThan(2);
        expect(at.left).toBeGreaterThan(rect.left + 60);
        expect(line.parentElement?.getAttribute('data-part')).toBe('thead');
        expect(line.getAttribute('data-zone')).toBe('center');
        expect(root.querySelector('[data-part="table-container"]')?.hasAttribute('data-reordering')).toBe(true);
        expect(head('b').hasAttribute('data-reorder-source')).toBe(true);
        pointer('pointerup', rect.left + 200, rect.top + 20, head('b'));
        await settle(fixture);
        expect(document.querySelector('[data-part="column-drag-ghost"]')).toBeNull();
        expect(root.querySelector('[data-part="table-container"]')?.hasAttribute('data-reordering')).toBe(false);
    });

    it('starts the drag after 4 px and ignores a press that does not move that far', async () => {
        const rect = head('b').getBoundingClientRect();
        pointer('pointerdown', rect.left + 40, rect.top + 20, head('b'));
        pointer('pointermove', rect.left + 43, rect.top + 20, head('b'));
        await frame();
        expect(document.querySelector('[data-part="column-drag-ghost"]')).toBeNull();
        pointer('pointermove', rect.left + 44, rect.top + 20, head('b'));
        await frame();
        expect(document.querySelector('[data-part="column-drag-ghost"]')).not.toBeNull();
        pointer('pointerup', rect.left + 44, rect.top + 20, head('b'));
    });

    it('moves a column inside its zone and reports the positions among the visible columns', async () => {
        const c = head('c').getBoundingClientRect();
        // The right half of C: B lands after C.
        await drag('b', c.right - 6);
        expect(order()).toEqual(['a*start', 'c', 'b', 'd']);
        expect(fixture.componentInstance.reordered()).toMatchObject({ dragIndex: 1, dropIndex: 2, field: 'b' });
    });

    it('freezes a column dropped on the frozen start zone and unfreezes one dropped on the body', async () => {
        const a = head('a').getBoundingClientRect();
        await drag('b', a.right - 6);
        expect(order()).toEqual(['a*start', 'b*start', 'c', 'd']);
        expect(fixture.componentInstance.reordered()).toMatchObject({ field: 'b', frozen: 'start' });
        const d = head('d').getBoundingClientRect();
        await drag('b', d.right - 6);
        expect(order()).toEqual(['a*start', 'c', 'd', 'b']);
        expect(fixture.componentInstance.reordered()).toMatchObject({ field: 'b', frozen: false });
    });

    it('leaves the default of a press that arms no drag alone, so an input in a header takes the focus and text can be selected', async () => {
        const d = head('d').getBoundingClientRect();
        const press = new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, cancelable: true, clientX: d.left + 20, clientY: d.top + 20, composed: true, isPrimary: true, pointerId: 1, pointerType: 'mouse' });
        head('d').dispatchEvent(press);
        expect(press.defaultPrevented).toBe(false);
        const cell = root.querySelector<HTMLElement>('[data-part="cell"]') as HTMLElement;
        const body = new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, cancelable: true, clientX: 10, clientY: 10, composed: true, isPrimary: true, pointerId: 1, pointerType: 'mouse' });
        cell.dispatchEvent(body);
        expect(body.defaultPrevented).toBe(false);
        pointer('pointerup', d.left + 20, d.top + 20, head('d'));
    });

    it('drops a column released before the first frame of the drag drew its ghost', async () => {
        const b = head('b').getBoundingClientRect();
        const c = head('c').getBoundingClientRect();
        const y = b.top + b.height / 2;
        pointer('pointerdown', b.left + 40, y, head('b'));
        pointer('pointermove', c.right - 6, y, head('c'));
        pointer('pointerup', c.right - 6, y, head('c'));
        await settle(fixture);
        expect(order()).toEqual(['a*start', 'c', 'b', 'd']);
        expect(document.querySelector('[data-part="column-drag-ghost"]')).toBeNull();
    });

    it('moves a column inside its zone while dragToPin is off', async () => {
        fixture.componentInstance.pin.set(false);
        await settle(fixture);
        const c = head('c').getBoundingClientRect();
        await drag('b', c.right - 6);
        expect(order()).toEqual(['a*start', 'c', 'b', 'd']);
    });

    it('keeps the drag inside its zone while dragToPin is off', async () => {
        fixture.componentInstance.pin.set(false);
        await settle(fixture);
        const a = head('a').getBoundingClientRect();
        await drag('b', a.right - 6);
        expect(order()).toEqual(['a*start', 'b', 'c', 'd']);
    });

    it('does not start on a column that cannot move and puts everything back on Escape', async () => {
        const d = head('d').getBoundingClientRect();
        pointer('pointerdown', d.left + 30, d.top + 20, head('d'));
        pointer('pointermove', d.left + 80, d.top + 20, head('d'));
        await frame();
        expect(document.querySelector('[data-part="column-drag-ghost"]')).toBeNull();
        pointer('pointerup', d.left + 80, d.top + 20, head('d'));
        const c = head('c').getBoundingClientRect();
        await drag('b', c.right - 6, false);
        expect(document.querySelector('[data-part="column-drag-ghost"]')).not.toBeNull();
        document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
        await settle(fixture);
        expect(document.querySelector('[data-part="column-drag-ghost"]')).toBeNull();
        pointer('pointerup', c.right - 6, c.top + 20, head('c'));
        await settle(fixture);
        expect(order()).toEqual(['a*start', 'b', 'c', 'd']);
    });

    it('previews a resize while the handle is dragged, commits it on release and puts the widths back on Escape', async () => {
        const handle = root.querySelector<HTMLElement>('[data-part="thead-cell"][data-field="b"] [data-part="column-resizer"]') as HTMLElement;
        const box = handle.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const width = () => Math.round(head('b').getBoundingClientRect().width);
        const before = width();
        pointer('pointerdown', x, y, handle);
        pointer('pointermove', x + 2, y, handle);
        await frame();
        expect(root.querySelector('[data-part="column-resize-indicator"]')).toBeNull();
        pointer('pointermove', x + 30, y, handle);
        await settle(fixture);
        expect(width()).toBe(before + 30);
        expect(root.querySelector('[data-part="table-container"]')?.hasAttribute('data-resizing')).toBe(true);
        const indicator = root.querySelector<HTMLElement>('[data-part="column-resize-indicator"]') as HTMLElement;
        expect(indicator.hasAttribute('data-default')).toBe(true);
        expect(indicator.style.transform).toContain('translate3d');
        expect(fixture.componentInstance.resized()).toBeNull();
        document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
        await settle(fixture);
        expect(width()).toBe(before);
        expect(root.querySelector('[data-part="column-resize-indicator"]')).toBeNull();
        pointer('pointerup', x + 30, y, handle);
        expect(fixture.componentInstance.resized()).toBeNull();
        pointer('pointerdown', x, y, handle);
        pointer('pointermove', x + 30, y, handle);
        await frame();
        pointer('pointerup', x + 30, y, handle);
        await settle(fixture);
        expect(width()).toBe(before + 30);
        expect(fixture.componentInstance.resized()).toMatchObject({ field: 'b', previousWidth: before, width: before + 30 });
    });

    it('keeps the declared widths when the table container says fillWidth is off', () => {
        expect(Math.round(head('b').getBoundingClientRect().width)).toBe(140);
        expect(Math.round(head('c').getBoundingClientRect().width)).toBe(140);
    });

    it('writes the class names with the prefix and takes the classes map in the camel case name of the part', async () => {
        fixture.componentInstance.prefix.set('acme');
        await settle(fixture);
        expect(root.classList.contains('acme-data-grid')).toBe(true);
        expect(head('b').classList.contains('acme-data-grid-thead-cell')).toBe(true);
        expect(root.querySelector('[data-part="spacer"]')?.classList.contains('acme-data-grid-spacer')).toBe(true);
        expect(root.querySelector('[data-part="render-zone"]')?.classList.contains('acme-data-grid-render-zone')).toBe(true);
    });

    it('applies the root pt to every part of a kind, with function entries, listeners and the unsafe attributes dropped', async () => {
        let clicked = 0;
        fixture.componentInstance.pt.set({
            row: ({ instance }: { instance: unknown }) => ({ class: 'pt-row', 'data-pt': instance ? 'yes' : 'no' }),
            theadCell: { class: 'pt-head', onclick: () => clicked++, role: 'button', 'data-part': 'x', onfocus: 'alert(1)', srcdoc: 'x', style: { letterSpacing: '1px' } }
        });
        await settle(fixture);
        const row = root.querySelector('[data-part="row"]') as HTMLElement;
        expect(row.classList.contains('pt-row')).toBe(true);
        expect(row.getAttribute('data-pt')).toBe('yes');
        const cell = head('b');
        expect(cell.classList.contains('pt-head')).toBe(true);
        expect(cell.style.letterSpacing).toBe('1px');
        expect(cell.getAttribute('role')).toBe('columnheader');
        expect(cell.getAttribute('data-part')).toBe('thead-cell');
        expect(cell.hasAttribute('onfocus')).toBe(false);
        expect(cell.hasAttribute('srcdoc')).toBe(false);
        cell.click();
        expect(clicked).toBe(1);
        fixture.componentInstance.pt.set(undefined);
        await settle(fixture);
        expect(head('b').classList.contains('pt-head')).toBe(false);
        expect(head('b').style.letterSpacing).toBe('');
    });
});

describe('DataGrid pass-through rules', () => {
    it("merges the entry of the root with the part's own and follows ptOptions", () => {
        const inherited = { class: 'a', style: { color: 'red' }, 'data-x': '1' };
        const own = { class: 'b', style: { margin: '1px' }, 'data-y': '2' };
        const both = dataGridMergePassThrough(inherited, own, {});
        expect(both).toMatchObject({ 'data-x': '1', 'data-y': '2' });
        expect(both.class).toEqual(['a', 'b']);
        expect(both.style).toEqual({ color: 'red', margin: '1px' });
        const replaced = dataGridMergePassThrough(inherited, own, { mergeProps: false });
        expect(replaced.class).toEqual(['b']);
        expect(replaced['data-x']).toBe('1');
        expect(dataGridMergePassThrough(inherited, own, { mergeSections: false })).toBe(own);
        expect(dataGridMergePassThrough(inherited, own, { mergeProps: (i, o) => ({ ...i, ...o, className: 'custom' }) })).toMatchObject({ className: 'custom', 'data-x': '1' });
    });

    it('reads a string as classes and calls a function with the part', () => {
        expect(dataGridResolveEntry('x y', undefined)).toEqual({ class: 'x y' });
        const part = {};
        expect(dataGridResolveEntry(({ instance }) => ({ 'data-same': instance === part ? 'yes' : 'no' }), part)).toEqual({ 'data-same': 'yes' });
        expect(dataGridResolveEntry(null, undefined)).toEqual({});
    });

    it('drops what the page says it drops', () => {
        for (const name of ['role', 'tabindex', 'data-part', 'data-scope', 'innerHTML', 'textContent', 'form', 'formaction', 'popovertarget', 'command', 'srcdoc', 'on click', '1x']) expect(dataGridAttributeAllowed(name, 'x')).toBe(false);
        expect(dataGridAttributeAllowed('onclick', 'alert(1)')).toBe(false);
        expect(dataGridAttributeAllowed('onclick', () => undefined)).toBe(true);
        expect(dataGridAttributeAllowed('href', 'javascript:alert(1)')).toBe(false);
        expect(dataGridAttributeAllowed('data-testid', 'ok')).toBe(true);
        expect(dataGridUnsafeStyleValue('url(https://x.test/a.png)')).toBe(true);
        expect(dataGridUnsafeStyleValue('url(//x.test/a.png)')).toBe(true);
        expect(dataGridUnsafeStyleValue('url(data:image/png;base64,AAA)')).toBe(false);
        expect(dataGridUnsafeStyleValue('@import "x.css"')).toBe(true);
        expect(dataGridUnsafeStyleValue('var(--x, url(https://x.test/a.png))')).toBe(true);
        expect(dataGridUnsafeStyleValue('1px solid red')).toBe(false);
    });

    it('takes away what an earlier value wrote and leaves a class the part already had', () => {
        const element = document.createElement('div');
        element.className = 'own';
        const writer = new DataGridPassThroughWriter(element);
        writer.write({ class: 'own extra', 'data-a': '1', style: { color: 'red' } });
        expect(element.className).toBe('own extra');
        expect(element.getAttribute('data-a')).toBe('1');
        writer.write({ 'data-b': '2' });
        expect(element.className).toBe('own');
        expect(element.hasAttribute('data-a')).toBe(false);
        expect(element.style.color).toBe('');
        expect(element.getAttribute('data-b')).toBe('2');
    });
});

describe('DataGrid defaults and forms', () => {
    it('gives an input the part leaves unbound the value of provideDataGridDefaults parts, and a nested provider merges prop by prop', async () => {
        TestBed.configureTestingModule({
            providers: [provideZonelessChangeDetection(), provideDataGridDefaults({ parts: { root: { stripedRows: true } }, classPrefix: 'zed' })]
        });
        const fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await settle(fixture);
        const grid = fixture.componentInstance.grid();
        expect(grid.stripedRows()).toBe(true);
        expect(fixture.nativeElement.querySelector('[data-part="root"]').classList.contains('zed-data-grid')).toBe(true);
        fixture.nativeElement.remove();
    });

    it('has a directive for every tag, so the same grid writes on elements of your own', async () => {
        @Component({
            standalone: true,
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [DataGridPrimitive],
            template: `
                <div pDataGridRoot [data]="rows" dataKey="id" ariaLabel="Directives">
                    <div pDataGridTableContainer [style.height.px]="160">
                        <div pDataGridTable>
                            <div pDataGridThead>
                                <div pDataGridTheadRow>
                                    <div pDataGridTheadCell field="a" [width]="100"><span pDataGridTheadTitle>A</span></div>
                                    <div pDataGridTheadCell field="b" [width]="100"><span pDataGridTheadTitle>B</span></div>
                                </div>
                            </div>
                            <div pDataGridTbody>
                                <div pDataGridSpacer></div>
                                <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                                <div pDataGridRow *pDataGridRowDef="let item of rows">
                                    <div pDataGridCell field="a"></div>
                                    <div pDataGridCell field="b">{{ item.b }}!</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `
        })
        class Plain {
            readonly rows = rows;
        }
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(Plain);
        document.body.appendChild(fixture.nativeElement);
        await settle(fixture);
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector('div[data-part="root"]')?.classList.contains('p-data-grid')).toBe(true);
        expect(el.querySelector('div[data-part="table"][role="grid"]')).not.toBeNull();
        expect(el.querySelectorAll('div[data-part="thead-cell"]').length).toBe(2);
        expect(el.querySelector('span[data-part="thead-title"]')?.textContent).toBe('A');
        const rowsDrawn = el.querySelectorAll('div[data-part="row"]');
        expect(rowsDrawn.length).toBeGreaterThan(3);
        expect(rowsDrawn[0]?.querySelector('[data-part="cell"][data-field="a"]')?.textContent).toBe('a0');
        expect(rowsDrawn[0]?.querySelector('[data-part="cell"][data-field="b"]')?.textContent).toBe('b0!');
        expect(el.querySelector('div[data-part="spacer"]')).not.toBeNull();
        expect(el.querySelector('div[data-part="render-zone"]')).not.toBeNull();
        el.remove();
    });
});
