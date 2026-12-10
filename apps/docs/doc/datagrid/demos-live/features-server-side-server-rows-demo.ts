import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDataSource, DataGridParts, DataGridSortIconsUI, serverPlugin } from '@openng/optimus-ui/datagrid';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-rows-demo',
    imports: [DataGridParts, FormsModule, Button, Checkbox, InputText, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root
            dataMode="server"
            [dataSource]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="One hundred thousand products on a server"
            [blockSize]="100"
            [maxBlocks]="20"
            [requestDelay]="100"
            (requestError)="failed.set(failed() + 1)"
        >
            <p-data-grid-toolbar ariaLabel="Requests">
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="failing()" (ngModelChange)="failing.set($event)" /> Make requests fail</label>
                <p-data-grid-filter field="name">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                        <label class="flex items-center gap-2">
                            Name contains
                            <input pInputText type="search" [ngModel]="value" (ngModelChange)="set($event)" />
                        </label>
                    </ng-template>
                </p-data-grid-filter>
                <span class="stats" role="status"
                    >{{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }}, {{ stats().answered }} answered, {{ stats().cancelled }} cancelled, {{ failed() }} failed; last asked for {{ stats().last }}</span
                >
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
                <p-data-grid-error>
                    <ng-template pDataGridErrorDef let-error="error" let-retry="retry">
                        <strong>{{ messageOf(error) }}</strong>
                        <span>Clear "Make requests fail", then ask again.</span>
                        <p-button label="Try again" size="small" severity="secondary" (onClick)="retry()" />
                    </ng-template>
                </p-data-grid-error>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesServerSideServerRowsDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<Product>(createProducts(100_000));
    readonly stats = this.server.stats;
    readonly failing = signal(false);
    readonly failed = signal(0);
    readonly source: DataGridDataSource<Product> = {
        getRows: (request) => (this.failing() ? Promise.reject(new Error('The server could not be reached')) : this.server.dataSource.getRows(request))
    };
    readonly columns = [
        { field: 'id', title: 'Id', dataType: 'number' as const },
        { field: 'name', title: 'Name', dataType: undefined },
        { field: 'category', title: 'Category', dataType: undefined },
        { field: 'brand', title: 'Brand', dataType: undefined },
        { field: 'price', title: 'Price', dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', dataType: 'number' as const }
    ];

    messageOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
