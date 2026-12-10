import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridClassMap, DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-unstyled-tags-demo',
    imports: [DataGridParts, CurrencyPipe],
    standalone: true,
    template: `
        <p class="m-0 mb-3 text-sm text-muted-color tabular-nums" role="status">{{ count() }} of {{ rows.length }} rows selected</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, unstyled with utility classes" [unstyled]="true" [classes]="classes" selectionMode="multiple" [(selection)]="selection" [rowHeight]="40">
            <p-data-grid-table-container>
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [align]="column.align" [width]="column.width">
                                    <p-data-grid-sort #sort="pDataGridSort">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        @if (sort.order() === 1) {
                                            <i class="pi pi-sort-up size-3" aria-hidden="true"></i>
                                        } @else if (sort.order() === -1) {
                                            <i class="pi pi-sort-down size-3" aria-hidden="true"></i>
                                        }
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price">{{ item.price | currency: 'USD' }}</p-data-grid-cell>
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesUnstyledUnstyledTagsDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined },
        { field: 'name', title: 'Name', width: 240, dataType: 'string' as const, align: undefined },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const }
    ];
    readonly classes: DataGridClassMap = {
        root: 'overflow-hidden rounded-xl border border-surface-200 text-sm shadow-sm dark:border-surface-700',
        tableContainer: 'h-80',
        thead: 'bg-surface-100 dark:bg-surface-800',
        theadCell: 'px-4 leading-10 font-semibold text-surface-700 dark:text-surface-200 data-[align=end]:text-right',
        sort: 'flex w-full data-[align=end]:justify-end',
        sortButton: 'inline-flex items-center gap-1.5 cursor-pointer font-semibold hover:text-primary focus-visible:outline-2 focus-visible:outline-primary',
        row: 'border-t border-surface-100 bg-surface-0 hover:bg-surface-50 aria-selected:bg-primary-50 dark:border-surface-800 dark:bg-surface-900 dark:hover:bg-surface-800 dark:aria-selected:bg-primary-950',
        cell: 'px-4 leading-10 truncate data-[align=end]:text-right tabular-nums'
    };

    count(): number {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    }
}
