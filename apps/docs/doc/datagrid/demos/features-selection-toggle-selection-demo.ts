import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-toggle-selection-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ count() }} {{ count() === 1 ? 'row' : 'rows' }} selected</p>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!count()" (click)="clear()">Clear selection</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, a click toggles a row" selectionMode="multiple" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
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
export class DgFeaturesSelectionToggleSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => (this.selection().all ? this.rows.length - this.selection().keys.size : this.selection().keys.size));

    clear() {
        this.selection.set(EMPTY_SELECTION);
    }
}
