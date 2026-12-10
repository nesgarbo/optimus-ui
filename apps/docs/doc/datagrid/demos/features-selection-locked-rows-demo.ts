import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridRowSelectable, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-locked-rows-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: `
        <p class="m-0 mb-3">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, out of stock ones locked" selectionMode="multiple" [rowSelectable]="inStock" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionLockedRowsDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly inStock: DataGridRowSelectable<Product> = ({ data }) => data.status !== 'Out of Stock';
    readonly status = computed(() => {
        const { all, keys } = this.selection();

        return all ? `All ${this.rows.length - keys.size} rows in stock selected` : `${keys.size} ${keys.size === 1 ? 'row' : 'rows'} selected`;
    });
}
