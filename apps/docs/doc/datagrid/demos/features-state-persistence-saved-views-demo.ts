import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDensity, DataGridParts, type DataGridRoot, DataGridSortIconsUI, parseGridState, serializeGridState, statePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

interface SavedView {
    name: string;
    text: string;
}

@Component({
    selector: 'data-grid-saved-views-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with saved views" [initialState]="startView" [globalFilterFields]="['name', 'category']">
            <p-data-grid-toolbar ariaLabel="View settings" class="flex flex-wrap items-center gap-3 mb-3">
                <ng-template pDataGridToolbarDef let-globalFilter="globalFilter" let-setGlobalFilter="setGlobalFilter" let-density="density" let-setDensity="setDensity" let-isVisible="isVisible" let-toggle="toggle">
                    <input pInputText type="search" placeholder="Search" aria-label="Search" [ngModel]="globalFilter" (ngModelChange)="setGlobalFilter($event)" />
                    <div role="group" aria-label="Density" class="flex gap-1">
                        @for (option of densities; track option) {
                            <button pButton type="button" severity="secondary" [outlined]="density !== option" [attr.aria-pressed]="density === option" (click)="setDensity(option)">{{ option }}</button>
                        }
                    </div>
                    <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible('category')" (onChange)="toggle($event.originalEvent, 'category')" /> Show Category</label>
                </ng-template>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [format]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="flex flex-wrap items-center gap-2 mt-3">
            <button pButton type="button" (click)="save(grid)">Save this view</button>
            @for (view of views(); track view.name) {
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="open(grid, view)">Open {{ view.name }}</button>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesStatePersistenceSavedViewsDemo {
    readonly plugins = [statePlugin()];
    readonly startView = { version: 2 as const, sort: [{ field: 'price', order: -1 as const }] };
    readonly rows: Product[] = createProducts(1_000);
    readonly densities: DataGridDensity[] = ['compact', 'standard', 'comfortable'];
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly views = signal<SavedView[]>([]);

    save(grid: DataGridRoot<Product>): void {
        const view = { name: `view ${this.views().length + 1}`, text: serializeGridState(grid.getState(['columns', 'sort', 'globalFilter', 'density'])) };

        this.views.update((views) => [...views, view]);
    }

    open(grid: DataGridRoot<Product>, view: SavedView): void {
        const state = parseGridState(view.text);

        if (state) grid.applyState(state);
    }
}
