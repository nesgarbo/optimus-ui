import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts, DataGridSortIconsUI, type DataGridStateSection, type DataGridStateSnapshot, statePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-state-persistence-demo',
    imports: [DataGridParts, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-2 mb-3">
            <span class="basis-full text-sm text-muted-color">Resize, move, hide or freeze a column and sort, then reload the page: the layout is restored before the first render.</span>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.setColumnFrozen('name', 'start')">Freeze Name</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.setColumnsHidden(['category'], true)">Hide Category</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="reset(grid)">Reset</button>
        </div>
        <p class="saved mb-3 text-sm" role="status">{{ saved() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with a layout that is saved"
            [reorderableColumns]="true"
            [resizableColumns]="true"
            stateKey="primeui-datagrid-demo-columns"
            stateStorage="local"
            [stateSections]="sections"
            [(sort)]="sort"
            (stateChange)="saved.set(describe($event))"
            (stateRestore)="saved.set('Restored from the last visit: ' + describe($event))"
            (stateSaveError)="saved.set('Not saved: the browser refused the write. The layout stays as it is until the page is reloaded.')"
        >
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-resizer />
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
export class DgFeaturesColumnsStatePersistenceDemo {
    readonly plugins = [columnResizePlugin(), columnReorderPlugin(), statePlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly sections: readonly DataGridStateSection[] = ['columns', 'sort', 'filters'];
    readonly sort = signal<readonly { field: string; order: 1 | -1 }[]>([]);
    readonly saved = signal('Nothing changed yet.');
    readonly columns = [
        { field: 'code', title: 'Code', width: 130, dataType: undefined },
        { field: 'name', title: 'Name', width: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: 150, dataType: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const },
        { field: 'status', title: 'Status', width: 140, dataType: undefined }
    ];

    describe(state: DataGridStateSnapshot): string {
        const hidden = (state.columns ?? []).filter((column) => column.hidden).length;
        const sort = (state.sort ?? []).map((rule) => `${rule.field} ${rule.order > 0 ? 'up' : 'down'}`).join(', ');

        return `Saved: ${state.columns?.length ?? 0} columns, ${hidden} hidden, sort ${sort || 'none'}.`;
    }

    reset(grid: { applyState(snapshot: DataGridStateSnapshot): void; clearState(): void }): void {
        grid.clearState();
        grid.applyState({ version: 2, columns: this.columns.map((column, position) => ({ field: column.field, width: column.width, frozen: false, hidden: false, position })) });
        this.sort.set([]);
    }
}
