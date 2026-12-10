import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, groupPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });

@Component({
    selector: 'data-grid-infinite-groups-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root dataMode="infinite" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped on a server that does not count them" [groupRowsBy]="['category', 'brand']" groupCountField="items" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [width]="260">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="140">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="140" aggregate="sum" [valueFormatter]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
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
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInfiniteInfiniteGroupsDemo {
    readonly plugins = [serverPlugin(), groupPlugin()];
    readonly money = (value: unknown) => dollars.format(Number(value));
    private readonly server = createMockServer<Product>(createProducts(50_000), { sum: ['price'], countRows: false });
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
