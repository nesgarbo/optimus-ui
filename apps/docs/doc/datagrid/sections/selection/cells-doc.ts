import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionCellSelectionDemo } from '../../demos/features-selection-cell-selection-demo';
import { DgFeaturesSelectionRangeSelectionDemo } from '../../demos/features-selection-range-selection-demo';

@Component({
    selector: 'dg-selection-cells-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionCellSelectionDemo, DgFeaturesSelectionRangeSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Cell selection answers "which values", for copying a block of numbers, adding up a few cells or filling a column. Set <i>selectionUnit</i> on the root: <i>cell</i> for single cells, <i>range</i> for rectangles.</p>
            <h3 id="cells-single-cells">Single cells</h3>
            <p>With <i>selectionUnit="cell"</i> a click selects one cell, Ctrl or Cmd with a click adds another, and Shift with a click extends a rectangle from the cell clicked last.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cell-selection-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>With <i>selectionMode="single"</i> a click replaces the selected cell.</p>
            <h3 id="cells-ranges">Ranges</h3>
            <p>With <i>selectionUnit="range"</i>, press on a cell and drag to the far corner. Shift with the arrow keys extends the range, and Ctrl or Cmd with A selects every cell. A drag with Ctrl or Cmd held starts another range.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-range-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="cells-what-a-range-holds">What a range holds</h3>
            <p>
                A range is <i>&#123; start, end &#125;</i>, each a row key and a field, in <i>selection().ranges</i>. It does not list its cells, so a range over a million rows is two keys. See
                <a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a>.
            </p>
            <h3 id="cells-several-ranges">Several ranges</h3>
            <p>What each action does with several ranges is fixed:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Ranges it uses</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Delete and Backspace, cut</td>
                            <td>Every range, as one change that one undo takes back</td>
                        </tr>
                        <tr>
                            <td>Copy, cut and export</td>
                            <td>Every range when they share their rows or their columns</td>
                        </tr>
                        <tr>
                            <td>Fill, and a paste that tiles</td>
                            <td>The range last selected</td>
                        </tr>
                        <tr>
                            <td>The status bar statistics</td>
                            <td>Every range, each cell once</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Ranges that cover the same rows are written side by side, and ranges that cover the same columns one below the other. Ranges that share neither cannot be written as one table: copy announces it and leaves the clipboard alone, and an
                export throws an error that says so.
            </p>
            <h3 id="cells-details">Details</h3>
            <ul>
                <li>In a pivot the same gestures select pivot cells, which are read-only.</li>
                <li>Moving a column changes which columns lie between the start and end. Hiding the start or end column clips the range to the visible columns, and a range whose columns are all hidden is let go.</li>
                <li>The statistics count data rows only: a group header inside a range is not a row or a cell.</li>
            </ul>
            <h3 id="cells-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="columns" class="doc-link">Column selection</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status bar</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionCellsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" selectionUnit="cell" [(selection)]="selection"> </p-data-grid-root>` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" selectionUnit="range" [(selection)]="selection"> </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-cell-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, cells are selected one at a time" selectionMode="multiple" selectionUnit="cell" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-cells="selectedCells">
                    <p class="m-0 mt-3">{{ cells }} {{ cells === 1 ? 'cell' : 'cells' }} selected. Ctrl or Cmd adds a cell.</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-range-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, a range of cells is selected by dragging" selectionMode="multiple" selectionUnit="range">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-cells="selectedCells" let-count="count" let-sum="sum" let-avg="avg">
                    <p class="m-0 mt-3">{{ summary(cells, count, sum, avg) }}</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RangeSelectionDemo {
    readonly rows = createProducts(5000);

    summary(cells: number, count: number, sum: number | null, avg: number | null): string {
        if (!cells) return 'Drag across cells, or hold Shift and use the arrow keys, to select a range.';

        return \`\${cells} \${cells === 1 ? 'cell' : 'cells'}, \${count} \${count === 1 ? 'number' : 'numbers'}, sum \${(sum ?? 0).toFixed(2)}, average \${avg === null ? '-' : avg.toFixed(2)}\`;
    }
}`
    };
}
