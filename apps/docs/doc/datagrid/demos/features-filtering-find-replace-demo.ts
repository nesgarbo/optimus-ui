import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin, searchPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-find-replace-demo',
    imports: [DataGridParts, ButtonDirective, Checkbox, InputText, FormsModule],
    standalone: true,
    template: `
        <div class="flex flex-col gap-2 mb-3" role="search" aria-label="Find and replace in the products">
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText #find type="search" placeholder="Find" aria-label="Find" (input)="run(grid, find.value)" (keydown.enter)="step(grid, $event)" />
                <label class="flex items-center gap-1" for="find-replace-case"
                    ><p-checkbox inputId="find-replace-case" [binary]="true" [ngModel]="caseSensitive()" (ngModelChange)="caseSensitive.set($event); run(grid, find.value)" /> Match case</label
                >
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.searchPrevious()" [disabled]="!grid.searchState().count">Previous</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.searchNext()" [disabled]="!grid.searchState().count">Next</button>
                <span aria-live="polite">{{ counter(grid) }}</span>
            </div>
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText #replacement type="text" placeholder="Replace with" aria-label="Replace with" />
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace(grid, replacement.value, false)" [disabled]="grid.searchState().index < 0">Replace</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace(grid, replacement.value, true)" [disabled]="!grid.searchState().count">Replace all</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="expensive(grid)">Prices over 500</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.undo()">Undo</button>
            </div>
        </div>
        <p class="mb-3">{{ status() }}</p>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products to search" editMode="cell" editTrigger="dblclick" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [flex]="1" [minWidth]="110" [editable]="true">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" [editable]="true">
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
export class DgFeaturesFilteringFindReplaceDemo {
    readonly plugins = [editingPlugin(), searchPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(2_000));
    readonly caseSensitive = signal(false);
    readonly message = signal('');
    readonly status = computed(() => this.message() || 'Type to find; the rows stay as they are. Category is not editable, so Replace skips its matches.');

    run(grid: DataGridRoot<Product>, text: string): void {
        if (text) grid.search(text, { caseSensitive: this.caseSensitive() });
        else grid.clearSearch();

        this.message.set('');
    }

    step(grid: DataGridRoot<Product>, event: Event): void {
        if ((event as KeyboardEvent).shiftKey) grid.searchPrevious();
        else grid.searchNext();
    }

    expensive(grid: DataGridRoot<Product>): void {
        grid.search(({ field, value }) => field === 'price' && (value as number) > 500);
        grid.searchNext();
    }

    replace(grid: DataGridRoot<Product>, text: string, all: boolean): void {
        const result = all ? grid.replaceAllMatches(text) : grid.replaceMatch(text);

        this.message.set(`Replaced ${result.applied}${result.skipped ? `, skipped ${result.skipped} that cannot be edited` : ''}${result.rejected ? `, refused ${result.rejected}` : ''}.`);

        if (!all) grid.searchNext();
    }

    counter(grid: DataGridRoot<Product>): string {
        const { count, index } = grid.searchState();

        return count === 0 ? 'No matches' : index < 0 ? `${count} ${count === 1 ? 'match' : 'matches'}` : `${index + 1} of ${count}`;
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}
