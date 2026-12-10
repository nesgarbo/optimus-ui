import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionSelectedRowsDemo } from '../../demos/features-selection-selected-rows-demo';

@Component({
    selector: 'dg-selection-value-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionSelectedRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid hands out one value that says which rows are selected. Bind it with <i>[(selection)]</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With <i>[(selection)]</i>, or <i>[selection]</i> with a <i>(selectionChange)</i> handler, the grid shows the given value and reports each change of the user through <i>selectionChange</i>. With <i>[selection]</i> alone, the grid keeps
                the selection itself, starting from that value.
            </p>
            <h3 id="value-the-value">The value</h3>
            <p>The value is <i>&#123; all, keys, ranges &#125;</i>. Replace it to change the selection, and leave the set alone.</p>
            <ul>
                <li><i>keys</i> holds the <i>dataKey</i> of every selected row. While <i>all</i> is true it holds the rows that are not selected.</li>
                <li><i>ranges</i> holds cell ranges as a start and an end. See <a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and ranges</a>.</li>
                <li><i>EMPTY_SELECTION</i> is the value with nothing selected.</li>
            </ul>
            <p>A row is selected when <i>all</i> is false and its key is in <i>keys</i>, or <i>all</i> is true and its key is not in <i>keys</i>. Count them the same way:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="value-setting-the-selection-from-code">Setting the selection from code</h3>
            <p>Pass a new value. In the demo the first button selects every Electronics product by writing their keys, and the second clears the selection with <i>clearSelection()</i> on the root.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-selected-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A value written into <i>[(selection)]</i> fires no <i>selectionEvent</i>. <i>clearSelection()</i> emits the empty selection through <i>selectionChange</i>, so a two-way binding follows, and fires <i>selectionEvent</i>.</p>
            <h3 id="value-reading-the-selected-rows">Reading the selected rows</h3>
            <p><i>getSelectedRows()</i> on the root is a generator that reads one row at a time.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Each entry has a <i>key</i> and an <i>item</i>, and after select all the result holds every row except those deselected later.</p>
            <h3 id="value-reacting-to-the-user">Reacting to the user</h3>
            <p><i>(selectionEvent)</i> fires when the user changes the selection. The event has these fields:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>value</i></td>
                            <td>The new <i>&#123; all, keys, ranges &#125;</i>, the same as the first argument</td>
                        </tr>
                        <tr>
                            <td><i>type</i></td>
                            <td><i>row</i> for a click, a key or a range, <i>checkbox</i> or <i>radio</i> for a control, <i>all</i> for select all</td>
                        </tr>
                        <tr>
                            <td><i>originalEvent</i></td>
                            <td>The DOM event behind the change, when there is one</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Rows that went in and out</h4>
            <p>
                <i>selectionDelta(before, after)</i> returns <i>&#123; selected, unselected, all &#125;</i>: the keys the change selected and cleared. <i>all</i> is <i>'selected'</i> or <i>'cleared'</i> when the change took every row at once, and
                <i>false</i> otherwise. Keep the previous selection to compare with:
            </p>
        </app-docsectiontext>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="value-details">Details</h3>
            <ul>
                <li>A handler that does not write the value back refuses the change, and the grid goes back to the bound value by the next frame.</li>
                <li>The grid writes <i>aria-selected</i> and <i>data-selected</i> on rows. <i>highlightOnSelect</i> (true) draws the selected look; set it to <i>false</i> to draw a custom look from those attributes.</li>
                <li>A selected row that the filter hides is still returned by <i>getSelectedRows()</i>. <i>item</i> is <i>undefined</i> for a columnar source and for a server row that is not loaded; the key is present.</li>
            </ul>
            <h3 id="value-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="with-features" class="doc-link">Selection with other features</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionValueDoc {
    readonly code1: Code = { typescript: `readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" [(selection)]="selection"> </p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `readonly rows: Product[] = [];
readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
readonly count = computed(() => {
    const { all, keys } = this.selection();

    return all ? this.rows.length - keys.size : keys.size;
});`
    };
    readonly code4: Code = {
        typescript: `readonly rows: Product[] = [];
readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);

selectCategory(category: string): void {
    const keys = new Set(this.rows.filter((row) => row.category === category).map((row) => row.id));

    this.selection.set({ all: false, keys, ranges: [] });
}`
    };
    readonly code5: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders">...</p-data-grid-root>\`
})
export class Orders {
    readonly orders: Array<Record<string, unknown>> = [];
    private readonly grid = viewChild.required(DataGridRoot);

    selectedOrders() {
        return Array.from(this.grid().getSelectedRows(), (row) => row.item);
    }
}`
    };
    readonly code6: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders" selectionMode="multiple" (selectionEvent)="onSelect($event)"> </p-data-grid-root>` };
    readonly code7: Code = {
        typescript: `export class OrdersPage {
    onSelect(event: DataGridSelectionChangeEvent) {
        console.log(event.type, event.value.keys.size);
    }
}`
    };
    readonly code8: Code = {
        typescript: `import { selectionDelta, type DataGridSelection, type DataGridSelectionChangeEvent, EMPTY_SELECTION } from '@primeui/angular-datagrid';

export class OrdersPage {
    private selection: DataGridSelection = EMPTY_SELECTION;

    onSelect(event: DataGridSelectionChangeEvent) {
        const { selected, unselected, all } = selectionDelta(this.selection, event.value);

        if (all) console.log(all === 'selected' ? 'selected every row' : 'cleared every row');

        selected.forEach((key) => console.log('selected', key));
        unselected.forEach((key) => console.log('unselected', key));
        this.selection = event.value;
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-selected-rows-demo',
    imports: [DataGridParts, DataGridSelectionCheckboxUI, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="selectCategory('Electronics')">Select Electronics</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.clearSelection()">Clear selection</button>
            <p class="m-0 ml-auto" role="status">{{ count() }} {{ count() === 1 ? 'row' : 'rows' }} selected</p>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products with a selection set from code" selectionMode="multiple" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="150">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectedRowsDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    });

    selectCategory(category: string) {
        this.selection.set({ all: false, keys: new Set(this.rows.filter((row) => row.category === category).map((row) => row.id)), ranges: [] });
    }
}`
    };
}
