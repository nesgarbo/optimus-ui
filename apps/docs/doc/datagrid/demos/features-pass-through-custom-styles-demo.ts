import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-custom-styles-demo',
    imports: [DataGridParts, DataGridSelectionCheckboxUI, FormsModule, Checkbox],
    standalone: true,
    template: `
        <div class="mb-3">
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="styled()" (ngModelChange)="styled.set($event)" /> Apply the ledger styles</label>
        </div>
        <div [class.ledger]="styled()">
            <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products styled with CSS" selectionMode="multiple" [(selection)]="selection">
                <p-data-grid-table-container [style.height.px]="320">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="48"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="code" [width]="130"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="price" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    `,
    styles: `
        .ledger [data-part='thead-cell'] {
            font-size: 0.75rem;
            letter-spacing: 0.06em;
            text-transform: uppercase;
        }

        .ledger [data-part='cell'][data-field='code'] {
            font-family: ui-monospace, monospace;
            font-size: 0.8125rem;
        }

        .ledger [data-part='cell'][data-align='end'] {
            font-variant-numeric: tabular-nums;
        }

        .ledger [data-part='row'][data-selected] {
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
            font-weight: 600;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DgFeaturesPassThroughCustomStylesDemo {
    readonly rows: Product[] = createProducts(200);
    readonly styled = signal(true);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}
