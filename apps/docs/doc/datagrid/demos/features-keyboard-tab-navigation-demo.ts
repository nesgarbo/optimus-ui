import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridActiveCell, DataGridParts } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-tab-navigation-demo',
    imports: [DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="tab-navigation-label">Tab</span>
            <p-selectbutton [options]="modes" optionLabel="label" optionValue="value" [allowEmpty]="false" [(ngModel)]="mode" ariaLabelledBy="tab-navigation-label" />
            <span role="status">{{ active() ? 'Active: row ' + active()!.key + ', ' + active()!.field : 'Tab into the grid' }}</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, Tab through the cells" [tabNavigation]="mode()" (activeCellChange)="active.set($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Id</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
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
export class DgFeaturesKeyboardTabNavigationDemo {
    readonly rows: Product[] = createProducts(200);
    readonly modes = [
        { label: 'Through the cells', value: 'cell' as const },
        { label: 'One tab stop', value: 'grid' as const }
    ];
    readonly mode = signal<'grid' | 'cell'>('cell');
    readonly active = signal<DataGridActiveCell | null>(null);
}
