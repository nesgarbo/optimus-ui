import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, DataGridParts, DataGridSortIconsUI, serverPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';
import { type ODataPage, odataSource } from './odataSource';

const CONTAINS = /^contains\(tolower\((\w+)\),'(.*)'\)$/;
const AT_LEAST = /^(\w+) ge ([\d.]+)$/;

function productService(rows: readonly Product[]) {
    return (url: string): Promise<ODataPage<Product>> => {
        const query = new URLSearchParams(url.slice(url.indexOf('?') + 1));
        let found = [...rows];

        for (const part of (query.get('$filter') ?? '').split(' and ').filter(Boolean)) {
            const [, field, value] = CONTAINS.exec(part) ?? [];
            const [, least, bound] = AT_LEAST.exec(part) ?? [];

            if (least) found = found.filter((row) => Number(row[least as keyof Product]) >= Number(bound));

            if (field)
                found = found.filter((row) =>
                    String(row[field as keyof Product])
                        .toLowerCase()
                        .includes(value)
                );
        }

        for (const order of (query.get('$orderby') ?? '').split(',').filter(Boolean).reverse()) {
            const [field, direction] = order.split(' ') as [keyof Product, string];
            const sign = direction === 'desc' ? -1 : 1;

            found.sort((a, b) => (a[field] < b[field] ? -sign : a[field] > b[field] ? sign : 0));
        }

        const skip = Number(query.get('$skip'));
        const page = { value: found.slice(skip, skip + Number(query.get('$top'))), '@odata.count': found.length };

        return new Promise((resolve) => setTimeout(() => resolve(page), 120));
    };
}

@Component({
    selector: 'data-grid-o-data-source-demo',
    imports: [DataGridSortIconsUI, DataGridParts, FormsModule, InputNumber, InputText],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2">Name contains <input pInputText type="search" [ngModel]="name()" (ngModelChange)="name.set($event)" /></label>
            <label class="flex flex-wrap items-center gap-2">Price from <p-inputnumber [ngModel]="price()" (ngModelChange)="price.set($event)" [min]="0" inputId="odata-price" /></label>
        </div>
        <p class="request mt-0 mb-3 break-all" role="status">Last request: {{ request() }}</p>
        <p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products from an OData service" [filters]="filters()" [blockSize]="50">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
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
export class DgFeaturesServerSideODataSourceDemo {
    readonly plugins = [serverPlugin()];
    readonly name = signal('');
    readonly price = signal<number | null>(null);
    readonly request = signal('none yet');
    readonly filters = computed<DataGridFilterMeta>(() => ({ name: { value: this.name(), matchMode: 'contains' }, price: { value: this.price(), matchMode: 'gte' } }));
    private readonly service = productService(createProducts(20_000));
    readonly source = odataSource<Product>('/odata/Products', ['name', 'category', 'price'], (url) => {
        this.request.set(decodeURIComponent(url));

        return this.service(url);
    });
}
