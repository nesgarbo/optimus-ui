import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface ColumnSpec {
    field: string;
    title: string;
    source: keyof Product;
    dataType?: 'number' | 'date' | 'boolean';
    valueGetter?: (row: unknown) => unknown;
}

const SOURCES: ReadonlyArray<readonly [keyof Product, ColumnSpec['dataType']?]> = [
    ['code'],
    ['name'],
    ['category'],
    ['brand'],
    ['price', 'number'],
    ['cost', 'number'],
    ['quantity', 'number'],
    ['rating', 'number'],
    ['status'],
    ['warehouse'],
    ['country'],
    ['city'],
    ['weight', 'number'],
    ['created', 'date'],
    ['updated', 'date'],
    ['discount', 'number'],
    ['supplier'],
    ['sku'],
    ['active', 'boolean']
];

function manyColumns(count: number): ColumnSpec[] {
    return Array.from({ length: count }, (_, i) => {
        const [source, dataType] = SOURCES[i % SOURCES.length];
        const copy = Math.floor(i / SOURCES.length);

        return { field: `${source}_${copy}`, title: `${source} ${copy + 1}`, source, dataType, valueGetter: (row: unknown) => (row as Product)[source] };
    });
}

@Component({
    selector: 'data-grid-many-columns-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="1,000 columns">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="120" [valueGetter]="column.valueGetter">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsManyColumnsDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly columns: ColumnSpec[] = manyColumns(1000);
}
