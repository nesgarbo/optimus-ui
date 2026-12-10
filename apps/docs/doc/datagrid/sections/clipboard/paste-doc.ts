import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesClipboardClipboardDemo } from '../../demos/features-clipboard-clipboard-demo';

@Component({
    selector: 'dg-clipboard-paste-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesClipboardClipboardDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>Ctrl</i> or <i>Cmd</i> with <i>V</i> reads the clipboard and hands the rows to the application. With editable columns, the grid also writes them into the cells.</p>
            <h3 id="paste-usage">Usage</h3>
            <p>Copy a few cells in a spreadsheet, select a cell in the grid and paste. The box under the grid shows the rows and the cell where the paste started.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-clipboard-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="paste-cellspaste">cellsPaste</h3>
            <p><i>(cellsPaste)</i> carries <i>&#123; rows, target &#125;</i>: the parsed rows and the active cell, or <i>null</i>. Use the output alone when pasted rows should do something else, such as import new records.</p>
            <p>
                Unless the handler calls <i>event.preventDefault()</i>, the grid then sends the editable cells to <i>(cellEdit)</i> with the origin <i>paste</i>, as one change that one undo takes back. Apply it like any edit; see
                <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>.
            </p>
            <h3 id="paste-between-grids">Between grids</h3>
            <p>
                A copy from a grid on the same page keeps the cell values. When that text is pasted into a grid on the page, dates keep their time, numbers their precision and objects stay objects. <i>(cellsPaste)</i> carries them in <i>values</i>.
            </p>
            <h3 id="paste-a-small-block-over-a-larger-range">A small block over a larger range</h3>
            <p>
                When the selected range is a whole multiple of the pasted block and the active cell is inside it, the block repeats until the range is full. One copied cell pasted over ten selected cells fills all ten. In any other case the block is
                pasted once, from the active cell.
            </p>
            <h3 id="paste-details">Details</h3>
            <ul>
                <li>Locked cells, cells past the end and values that do not parse are covered on the <a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">editing paste page</a>.</li>
                <li>A <i>(paste)</i> binding on the root gets the DOM paste event, not the grid's rows; with <i>strictTemplates</i>, a handler typed for <i>DataGridPasteEvent</i> does not compile there.</li>
                <li>A paste from another grid is still validated cell by cell and is one undo step.</li>
                <li>Under Trusted Types, list the policy <i>primeui-datagrid-paste</i> in <i>trusted-types</i> to paste HTML tables.</li>
                <li>Pinned rows, repeated blocks and HTML tables follow the <a [routerLink]="'/datagrid/reference'" fragment="clipboard" class="doc-link">paste details</a>.</li>
            </ul>
            <h3 id="paste-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Editing paste</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgClipboardPasteDoc {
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
