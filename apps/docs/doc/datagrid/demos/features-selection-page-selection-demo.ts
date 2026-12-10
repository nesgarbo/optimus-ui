import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridPaginatorUI, DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-page-selection-demo',
    imports: [DataGridPaginatorUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, ToggleSwitch],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <p-toggleswitch inputId="page-only" [(ngModel)]="pageOnly" />
            <label for="page-only">The header checkbox takes this page only</label>
            <p class="m-0 ml-auto">{{ count() }} of {{ rows.length }} rows selected</p>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products, ten to a page"
            selectionMode="multiple"
            [selectionPageOnly]="pageOnly()"
            [(selection)]="selection"
            [paginator]="true"
            [rows]="10"
            [rowHeight]="44"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="484">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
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
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionPageSelectionDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(60);
    readonly pageOnly = signal(true);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    });
}
