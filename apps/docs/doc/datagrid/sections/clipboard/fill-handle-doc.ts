import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesClipboardFillHandleDemo } from '../../demos/features-clipboard-fill-handle-demo';

@Component({
    selector: 'dg-clipboard-fill-handle-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesClipboardFillHandleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="fill-handle-usage">Usage</h3>
            <p>Select cells and drag the square down, up or sideways. Hold <i>Ctrl</i> or <i>Cmd</i> on release to switch between copy and series.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-fill-handle-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Add <i>fillHandlePlugin()</i> after <i>editingPlugin()</i> and turn it on with <i>fillHandle</i>. The columns must be <i>editable</i>, and the selection needs <i>selectionUnit="range"</i>.</p>
            <h3 id="fill-handle-what-a-drag-writes">What a drag writes</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Selected</th>
                            <th>Written</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>One cell</td>
                            <td>Its value in every cell</td>
                        </tr>
                        <tr>
                            <td>Two or more numbers or dates</td>
                            <td>The series continued: 1, 3 gives 5, 7</td>
                        </tr>
                        <tr>
                            <td>Text with a number, such as Q1 and Q2</td>
                            <td>The number continued with the text kept: Q3, Q4</td>
                        </tr>
                        <tr>
                            <td>Text, or values of mixed kinds</td>
                            <td>The values again, in order</td>
                        </tr>
                        <tr>
                            <td>Any of these with <i>Ctrl</i> or <i>Cmd</i> held</td>
                            <td>Copy instead of series, or series instead of copy</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="fill-handle-double-click">Double click</h3>
            <p>A double click on the handle fills down to the end of the filled block in the column next to the range, as in a spreadsheet.</p>
            <h3 id="fill-handle-keys">Keys</h3>
            <p><i>Ctrl</i> or <i>Cmd</i> with <i>D</i> fills down and with <i>R</i> fills right. These keys copy and do not continue a series.</p>
            <h3 id="fill-handle-applying-the-fill">Applying the fill</h3>
            <p>
                The fill reaches <i>(cellEdit)</i> as one change with the origin <i>fill</i>. Apply it like any edit; see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>. With <i>historyPlugin()</i>, one
                undo takes it back.
            </p>
            <h3 id="fill-handle-details">Details</h3>
            <ul>
                <li>Drag with a mouse, a pen or a finger; <i>Escape</i> cancels.</li>
                <li>Only editable cells are written, each checked by its column type and <i>validate</i>.</li>
                <li>While <i>fillHandle</i> is on, <i>Ctrl</i> or <i>Cmd</i> with <i>D</i> and <i>R</i> no longer bookmark or reload the page.</li>
                <li>A fill is dropped if rows or columns change before it is written, and the grid announces it.</li>
                <li>Series of dates and text, double click and the drop rule follow the <a [routerLink]="'/datagrid/reference'" fragment="clipboard" class="doc-link">fill details</a>.</li>
            </ul>
            <h3 id="fill-handle-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="locked-cells" class="doc-link">Locked cells</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgClipboardFillHandleDoc {
    readonly code1: Code = { typescript: `readonly plugins = [editingPlugin(), fillHandlePlugin()];` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="onCellEdit($event)">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin, fillHandlePlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-fill-handle-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with a fill handle" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rating" dataType="number" [width]="110" [editable]="true" frozen="end" [format]="oneDecimal">
                                <p-data-grid-thead-title>Rating</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="rating" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        @if (last(); as edit) {
            <p class="mt-3 mb-0" data-testid="fill-status">{{ edit.origin === 'fill' ? 'Filled' : edit.origin === 'undo' ? 'Undid' : 'Changed' }} {{ edit.changes.length }} {{ edit.changes.length === 1 ? 'cell' : 'cells' }}.</p>
        } @else {
            <p class="mt-3 mb-0">Select cells, then drag the square at the corner of the selection.</p>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FillHandleDemo {
    readonly plugins = [editingPlugin(), fillHandlePlugin(), historyPlugin()];
    readonly oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly last = signal<DataGridCellEditEvent | null>(null);

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.last.set(event);
    }
}`
    };
}
