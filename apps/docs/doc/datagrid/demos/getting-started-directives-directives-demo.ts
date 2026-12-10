import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridPrimitive } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-directives-demo',
    imports: [DataGridPrimitive, CurrencyPipe],
    standalone: true,
    template: `
        <div pDataGridRoot [data]="rows" dataKey="id" ariaLabel="Products, written with directives" [rowHover]="true">
            <div pDataGridTableContainer [style.height.px]="420">
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            <div pDataGridTheadCell field="code" [width]="110"><span pDataGridTheadTitle>Code</span></div>
                            <div pDataGridTheadCell field="name" [flex]="2" [minWidth]="150"><span pDataGridTheadTitle>Name</span></div>
                            <div pDataGridTheadCell field="category" [width]="130"><span pDataGridTheadTitle>Category</span></div>
                            <div pDataGridTheadCell field="price" dataType="number" [flex]="1" [minWidth]="100"><span pDataGridTheadTitle>Price</span></div>
                        </div>
                    </div>
                    <div pDataGridTbody>
                        <div pDataGridSpacer></div>
                        <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                        <div pDataGridRow *pDataGridRowDef="let item of rows">
                            <div pDataGridCell field="code"></div>
                            <div pDataGridCell field="name">
                                <strong>{{ item.name }}</strong>
                            </div>
                            <div pDataGridCell field="category"></div>
                            <div pDataGridCell field="price">{{ item.price | currency: 'USD' }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedDirectivesDirectivesDemo {
    readonly rows: Product[] = createProducts(20);
}
