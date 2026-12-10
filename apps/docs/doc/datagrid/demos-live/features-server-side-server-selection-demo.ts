import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-selection-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: `
        <p class="stats mt-0 mb-3" role="status">{{ selection().all ? 'All rows are selected except ' + selection().keys.size + '.' : selection().keys.size + (selection().keys.size === 1 ? ' row' : ' rows') + ' selected.' }}</p>
        <p-data-grid-root dataMode="server" [dataSource]="server.dataSource" dataKey="id" [plugins]="plugins" ariaLabel="Products on a server with a checkbox per row" selectionMode="multiple" [(selection)]="selection" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="160"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="130" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of server.dataSource">
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesServerSideServerSelectionDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<Product>(createProducts(20_000));
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}
