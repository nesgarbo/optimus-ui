import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridCopyRequest, DataGridParts, type DataGridPasteEvent, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-clipboard-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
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
            <pre class="mt-2 text-sm">{{ paste.rows.join('\\n') }}</pre>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesClipboardClipboardDemo {
    readonly rows: Product[] = createProducts(2000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly request = signal<DataGridCopyRequest | null>(null);
    readonly pasted = signal<DataGridPasteEvent | null>(null);
}
