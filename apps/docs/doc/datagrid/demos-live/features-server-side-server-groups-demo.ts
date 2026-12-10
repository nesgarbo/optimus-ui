import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, groupPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-groups-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: `
        <p class="stats mt-0 mb-3" role="status">
            {{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }}, {{ stats().answered }} answered, {{ stats().cancelled }} cancelled; last asked for {{ stats().last }}. Open groups: {{ expanded().length }}.
        </p>
        <p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped on a server" [groupRowsBy]="['category', 'brand']" groupCountField="items" [(expandedGroups)]="expanded" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [width]="260"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="140"><p-data-grid-thead-title>Brand</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="140" aggregate="sum" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesServerSideServerGroupsDemo {
    readonly plugins = [serverPlugin(), groupPlugin()];
    readonly server = createMockServer<Product>(createProducts(50_000), { sum: ['price'] });
    readonly stats = this.server.stats;
    readonly expanded = signal<readonly string[]>([]);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    readonly source: DataGridDataSource<Product> = {
        getRows: async (request) => {
            const answer = await this.server.dataSource.getRows(request);
            const grouped = (request.groupBy?.length ?? 0) > (request.groupKeys?.length ?? 0);

            if (!grouped) return answer;

            return {
                ...answer,
                rows: answer.rows.map((row) => {
                    const { count, ...rest } = row as unknown as Record<string, unknown>;

                    return { ...rest, items: count } as unknown as Product;
                })
            };
        }
    };
}
