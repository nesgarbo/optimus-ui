import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, type DataGridSortMeta } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-controlled-sort-demo',
    imports: [DataGridParts, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: `
        <div class="controls flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="sort.set([{ field: 'price', order: -1 }])">Most expensive first</button>
            <button
                pButton
                type="button"
                severity="secondary"
                [outlined]="true"
                (click)="
                    sort.set([
                        { field: 'category', order: 1 },
                        { field: 'name', order: 1 }
                    ])
                "
            >
                Category, then name
            </button>
            <button pButton type="button" severity="secondary" [text]="true" (click)="sort.set([])">Clear</button>
            <span>{{ summary() }}</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a sort controlled by the page" [(sort)]="sort">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSortingControlledSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 170, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined }
    ];
    readonly sort = signal<readonly DataGridSortMeta[]>([{ field: 'price', order: 1 }]);
    readonly summary = computed(() =>
        this.sort().length
            ? this.sort()
                  .map((meta) => `${this.columns.find((column) => column.field === meta.field)?.title ?? meta.field} ${meta.order === 1 ? 'ascending' : 'descending'}`)
                  .join(', then ')
            : 'Not sorted'
    );
}
