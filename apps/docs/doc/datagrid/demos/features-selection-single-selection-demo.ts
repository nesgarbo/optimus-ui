import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-single-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p class="m-0 mb-3">{{ selected() ? 'Selected: ' + selected()!.name + ', ' + selected()!.category : 'Click a row, or move with the arrow keys and press Space' }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, one row can be selected" selectionMode="single" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionSingleSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly selected = computed(() => {
        const [key] = this.selection().keys;

        return this.rows.find((row) => row.id === key);
    });
}
