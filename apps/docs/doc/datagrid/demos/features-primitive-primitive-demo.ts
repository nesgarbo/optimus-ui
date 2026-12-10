import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridPrimitive } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-primitive-demo',
    imports: [DataGridPrimitive],
    standalone: true,
    template: `
        <div pDataGridRoot #grid="pDataGrid" [data]="products" dataKey="id" ariaLabel="Products, written with directives">
            <div pDataGridTableContainer [style.height.px]="360">
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            @for (column of columns; track column.field) {
                                <div pDataGridTheadCell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [align]="column.align">
                                    <button pDataGridSort #sort="pDataGridSort" type="button" class="inline-flex items-center gap-2 p-0 border-0 bg-transparent cursor-pointer">
                                        <span pDataGridTheadTitle>{{ column.title }}</span>
                                        @switch (sort.order()) {
                                            @case (1) {
                                                <i class="pi pi-sort-amount-up-alt" aria-hidden="true"></i>
                                            }
                                            @case (-1) {
                                                <i class="pi pi-sort-amount-down" aria-hidden="true"></i>
                                            }
                                            @default {
                                                <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                            }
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
                    <div pDataGridEmptyTbody>
                        <div pDataGridEmptyCell>No products</div>
                    </div>
                </div>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPrimitivePrimitiveDemo {
    readonly products: Product[] = createProducts(10_000);
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined },
        { field: 'name', title: 'Name', width: 220, dataType: 'string' as const, align: undefined },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const }
    ];
}
