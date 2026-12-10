import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-selected-rows-demo',
    imports: [DataGridParts, DataGridSelectionCheckboxUI, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="selectCategory('Electronics')">Select Electronics</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.clearSelection()">Clear selection</button>
            <p class="m-0 ml-auto" role="status">{{ count() }} {{ count() === 1 ? 'row' : 'rows' }} selected</p>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products with a selection set from code" selectionMode="multiple" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="150">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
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
export class DgFeaturesSelectionSelectedRowsDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    });

    selectCategory(category: string) {
        this.selection.set({ all: false, keys: new Set(this.rows.filter((row) => row.category === category).map((row) => row.id)), ranges: [] });
    }
}
