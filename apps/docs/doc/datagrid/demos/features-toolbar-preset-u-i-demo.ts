import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDensity, DataGridParts, DataGridSortIconsUI, DataGridUIModule, exportPlugin, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-preset-ui-demo',
    imports: [DataGridParts, DataGridUIModule, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with the preset parts"
            selectionMode="multiple"
            selectionUnit="range"
            [(density)]="density"
            [paginator]="true"
            [rows]="25"
            [rowsPerPageOptions]="[25, 50, 100]"
        >
            <p-data-grid-toolbar-ui fileName="products" />
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesToolbarPresetUIDemo {
    readonly plugins = [paginationPlugin(), exportPlugin()];
    readonly rows = createProducts(20_000);
    readonly density = signal<DataGridDensity>('standard');
    readonly columns: { field: keyof Product; title: string; width: number; dataType?: 'number' | 'date' }[] = [
        { field: 'code', title: 'Code', width: 140 },
        { field: 'name', title: 'Name', width: 200 },
        { field: 'category', title: 'Category', width: 160 },
        { field: 'brand', title: 'Brand', width: 140 },
        { field: 'price', title: 'Price', width: 130, dataType: 'number' },
        { field: 'quantity', title: 'Quantity', width: 160, dataType: 'number' },
        { field: 'rating', title: 'Rating', width: 110, dataType: 'number' },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' }
    ];
}
