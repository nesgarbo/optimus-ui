import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridClassMap, DataGridPrimitive, editingPlugin, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-primitive-unstyled-demo',
    imports: [DataGridPrimitive],
    standalone: true,
    template: `
        <div
            pDataGridRoot
            #grid="pDataGrid"
            [data]="products()"
            dataKey="id"
            [rowHeight]="36"
            [unstyled]="true"
            [classes]="classes"
            [plugins]="plugins"
            selectionMode="multiple"
            editMode="cell"
            editTrigger="dblclick"
            [paginator]="true"
            [rows]="100"
            (cellEdit)="edit($event)"
            ariaLabel="Products, styled with utility classes"
        >
            <div pDataGridFilter field="name" #filter="pDataGridFilter" class="flex items-center gap-2 px-3 py-2 border-b border-surface-200 dark:border-surface-700">
                <label for="unstyled-name-filter" class="text-sm text-muted-color">Name</label>
                <input
                    #filterInput
                    id="unstyled-name-filter"
                    type="search"
                    class="h-8 px-2 rounded-md border border-surface-300 dark:border-surface-600 bg-transparent text-sm"
                    placeholder="Contains"
                    [value]="filter.value() ?? ''"
                    (input)="filter.set(filterInput.value)"
                />
            </div>
            <div pDataGridTableContainer>
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            @for (column of columns; track column.field) {
                                <div pDataGridTheadCell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [align]="column.align" [editable]="column.editable">
                                    <button pDataGridSort #sort="pDataGridSort" type="button" class="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <span pDataGridTheadTitle>{{ column.title }}</span>
                                        @if (sort.order() === 1) {
                                            <i class="pi pi-sort-up" aria-hidden="true"></i>
                                        } @else if (sort.order() === -1) {
                                            <i class="pi pi-sort-down" aria-hidden="true"></i>
                                        }
                                    </button>
                                </div>
                            }
                        </div>
                    </div>
                    <div pDataGridTbody>
                        <div pDataGridSpacer></div>
                        <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                        <div pDataGridRow *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                <div pDataGridCell [field]="field"></div>
                            }
                        </div>
                    </div>
                </div>
            </div>
            <div pDataGridPagination #pager="pDataGridPagination">
                <button type="button" class="px-2 py-1 rounded-md hover:bg-emphasis disabled:opacity-50" [disabled]="pager.page() === 0" (click)="pager.prev()">Previous</button>
                <span class="tabular-nums">Page {{ pager.page() + 1 }} of {{ pager.pageCount() }}</span>
                <button type="button" class="px-2 py-1 rounded-md hover:bg-emphasis disabled:opacity-50" [disabled]="pager.page() + 1 >= pager.pageCount()" (click)="pager.next()">Next</button>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPrimitivePrimitiveUnstyledDemo {
    readonly products = signal<Product[]>(createProducts(10_000));
    readonly classes: DataGridClassMap = {
        root: 'rounded-lg border border-surface-200 dark:border-surface-700 overflow-hidden text-sm',
        tableContainer: 'h-80',
        thead: 'bg-surface-50 dark:bg-surface-800',
        theadCell: 'px-3 leading-9 border-b border-surface-200 dark:border-surface-700',
        row: 'bg-surface-0 dark:bg-surface-900 hover:bg-surface-50 dark:hover:bg-surface-800 aria-selected:bg-highlight',
        cell: 'px-3 leading-9 text-ellipsis border-b border-surface-200 dark:border-surface-700 data-[align=end]:text-right tabular-nums',
        pagination: 'flex items-center justify-end gap-3 px-3 py-2 border-t border-surface-200 dark:border-surface-700'
    };
    readonly plugins = [editingPlugin(), paginationPlugin()];
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined, editable: false },
        { field: 'name', title: 'Name', width: 220, dataType: 'string' as const, align: undefined, editable: true },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined, editable: false },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const, editable: false }
    ];

    edit(event: DataGridCellEditEvent): void {
        this.products.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}
