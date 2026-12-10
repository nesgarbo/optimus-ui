import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridPasteEvent, editingPlugin } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-paste-editing-demo',
    imports: [DataGridParts, FormsModule, Checkbox],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products that accept a paste" selectionMode="multiple" selectionUnit="range" (cellEdit)="onCellEdit($event)" (cellsPaste)="onPaste($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width" [editable]="column.editable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="flex items-center gap-3 mt-3">
            <div class="flex items-center gap-2">
                <p-checkbox inputId="paste-blocked" [binary]="true" [ngModel]="blocked()" (ngModelChange)="blocked.set($event)" />
                <label for="paste-blocked">Handle pastes in custom code (the grid then writes nothing)</label>
            </div>
            @if (last(); as edit) {
                <p>{{ edit.origin === 'paste' ? 'Pasted' : 'Edited' }} {{ edit.changes.length }} {{ edit.changes.length === 1 ? 'cell' : 'cells' }}.</p>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingPasteEditingDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly last = signal<DataGridCellEditEvent | null>(null);
    readonly blocked = signal(false);
    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 140, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 100, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true },
        { field: 'rating', title: 'Rating', width: 110, flex: undefined, dataType: 'number' as const, editable: true }
    ];

    onPaste(event: DataGridPasteEvent): void {
        if (this.blocked()) event.preventDefault();
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.last.set(event);
    }
}
