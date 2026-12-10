import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, type DataGridRowToggleEvent, detailPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, describeProduct, type Product } from '../data/products';

@Component({
    selector: 'data-grid-expanded-rows-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ expandedRows().length === 0 ? 'No row is expanded.' : 'Expanded rows: ' + expandedRows().join(', ') }}</p>
            <p class="last m-0">{{ last() }}</p>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with a detail panel"
            [(expandedRows)]="expandedRows"
            (rowExpand)="last.set(nameOf($event) + ' opened.')"
            (rowCollapse)="last.set(nameOf($event) + ' closed.')"
            [detailHeight]="88"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="toggle" [width]="56">
                                <p-data-grid-thead-title><span class="sr-only">Details</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="toggle">
                                <p-data-grid-row-toggle>
                                    <ng-template pDataGridRowToggleDef let-expanded="expanded" let-toggle="toggle">
                                        <button
                                            pButton
                                            type="button"
                                            severity="secondary"
                                            [text]="true"
                                            [rounded]="true"
                                            size="small"
                                            [iconOnly]="true"
                                            tabindex="-1"
                                            class="chevron"
                                            [attr.aria-expanded]="expanded"
                                            [attr.aria-label]="expanded ? 'Collapse ' + item.name : 'Expand ' + item.name"
                                            (click)="toggle()"
                                        >
                                            <p-data-grid-row-toggle-indicator match="expanded">
                                                <i class="pi pi-chevron-down" aria-hidden="true"></i>
                                            </p-data-grid-row-toggle-indicator>
                                            <p-data-grid-row-toggle-indicator match="collapsed">
                                                <i class="pi pi-chevron-right" aria-hidden="true"></i>
                                            </p-data-grid-row-toggle-indicator>
                                        </button>
                                    </ng-template>
                                </p-data-grid-row-toggle>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridDetailRowDef let-item>
                            <p class="m-0 p-3">{{ describe(item) }}</p>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowDetailExpandedRowsDemo {
    readonly plugins = [detailPlugin()];
    readonly rows = createProducts(6);
    readonly describe = describeProduct;
    readonly expandedRows = signal<readonly DataGridKey[]>([]);
    readonly last = signal('');
    readonly nameOf = (event: DataGridRowToggleEvent) => (event.data as Product).name;
}
