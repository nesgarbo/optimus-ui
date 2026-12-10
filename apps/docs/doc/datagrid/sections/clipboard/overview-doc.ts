import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesClipboardClipboardDemo } from '../../demos/features-clipboard-clipboard-demo';

@Component({
    selector: 'dg-clipboard-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesClipboardClipboardDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Copy cells into a spreadsheet and paste a block from a spreadsheet back, with the keys people already know.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>Select a few cells and press <i>Ctrl</i> or <i>Cmd</i> with <i>C</i>. Select a cell and press <i>Ctrl</i> or <i>Cmd</i> with <i>V</i> to paste; the box under the grid shows what the grid received.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-clipboard-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Copy works once the grid has a selection. To write pasted values into cells, add <i>editingPlugin()</i> and mark the columns <i>editable</i>; see <a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a>.
            </p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgClipboardOverviewDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" selectionMode="multiple" selectionUnit="range" (cellsPaste)="pasted.set($event)" (copyRequest)="tooMany.set($event)">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridCopyRequest, DataGridParts, type DataGridPasteEvent, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-clipboard-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products that can be copied and pasted" selectionMode="multiple" selectionUnit="range" [(selection)]="selection" (cellsPaste)="pasted.set($event)" (copyRequest)="request.set($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        @if (request(); as copy) {
            <p class="mt-3">{{ copy.cells }} cells are too many to copy at once. Narrow the selection.</p>
        }
        @if (pasted(); as paste) {
            <p class="mt-3">Pasted {{ paste.rows.length }} {{ paste.rows.length === 1 ? 'row' : 'rows' }} at {{ paste.target ? paste.target.field + ' of row ' + paste.target.rowKey : 'no cell' }}:</p>
            <pre class="mt-2 text-sm">{{ paste.rows.join('\\\\n') }}</pre>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClipboardDemo {
    readonly rows: Product[] = createProducts(2000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly request = signal<DataGridCopyRequest | null>(null);
    readonly pasted = signal<DataGridPasteEvent | null>(null);
}`
    };
}
