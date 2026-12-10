import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingPasteEditingDemo } from '../../demos/features-editing-paste-editing-demo';

@Component({
    selector: 'dg-editing-paste-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingPasteEditingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Users who work in a spreadsheet expect to paste a block of cells and see it land. With editable columns, the grid turns a paste into one <i>(cellEdit)</i> change list, starting at the active cell and running down and to the right.
                Reading the clipboard and copying are under <a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Clipboard</a>.
            </p>
            <h3 id="paste-paste">Paste</h3>
            <p>
                Copy cells from a spreadsheet, or from this grid with <i>Ctrl</i> or <i>Cmd</i> with <i>C</i>. Select a cell and press <i>Ctrl</i> or <i>Cmd</i> with <i>V</i>. The block lands in the editable columns, and Code keeps its values because
                it is not editable. Tick the checkbox to handle pastes in the application: the grid then writes nothing.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-paste-editing-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The grid parses the clipboard text as tab separated rows and emits <i>(cellsPaste)</i>. Unless the handler calls <i>event.preventDefault()</i>, it then emits <i>(cellEdit)</i> with the origin <i>paste</i> for the block. Apply it like
                any other change, see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>event.target</i> is <i>&#123; rowKey, field &#125;</i> of the active cell, or <i>null</i> when no cell is active. <i>preventDefault()</i> stops the grid's own write, so the handler can take the rows from <i>event.rows</i> and use
                them another way.
            </p>
            <h3 id="paste-what-a-paste-does-with-the-edges-of-the-block">What a paste does with the edges of the block</h3>
            <ul>
                <li>Cells that are not editable, do not parse or are refused are skipped, and the rest goes through. The announcement counts them.</li>
                <li>A paste ends at the last row of the zone its first cell is in and at the last visible column. <i>rowsBeyond</i> in the event holds the rows that did not fit, so a handler can add them to the data.</li>
                <li>An HTML table on the clipboard is read when there is no text.</li>
                <li>A block smaller than the selected range repeats to fill it when the range is a whole multiple of the block.</li>
                <li>Numbers, currency, percent (12% is 0.12 only in a <i>style: 'percent'</i> column) and dates follow the grid's locale.</li>
            </ul>
            <h3 id="paste-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Clipboard paste</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingPasteDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" (cellEdit)="onCellEdit($event)" (cellsPaste)="onPaste($event)">...</p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `export class Products {
    onPaste(event: DataGridPasteEvent): void {
        if (event.target === null) event.preventDefault();
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridPasteEvent, editingPlugin } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-paste-editing-demo',
    imports: [DataGridParts, FormsModule, Checkbox],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products that accept a paste" selectionMode="multiple" selectionUnit="range" (cellEdit)="onCellEdit($event)" (cellsPaste)="onPaste($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width" [editable]="column.editable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="flex items-center gap-3 mt-3">
            <div class="flex items-center gap-2">
                <p-checkbox inputId="paste-blocked" [binary]="true" [ngModel]="blocked()" (ngModelChange)="blocked.set($event)" />
                <label for="paste-blocked">Handle pastes in custom code (the grid then writes nothing)</label>
            </div>
            @if (last(); as edit) {
                <p>{{ edit.origin === 'paste' ? 'Pasted' : 'Edited' }} {{ edit.changes.length }} {{ edit.changes.length === 1 ? 'cell' : 'cells' }}.</p>
            }
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PasteEditingDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly last = signal<DataGridCellEditEvent | null>(null);
    readonly blocked = signal(false);
    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 140, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 100, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true },
        { field: 'rating', title: 'Rating', width: 110, flex: undefined, dataType: 'number' as const, editable: true }
    ];

    onPaste(event: DataGridPasteEvent): void {
        if (this.blocked()) event.preventDefault();
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.last.set(event);
    }
}`
    };
}
