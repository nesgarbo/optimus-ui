import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridEditingKeys, type DataGridEditMode, type DataGridEditOnDataChange, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-edit-options-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-4 mb-3">
            <span class="flex flex-wrap items-center gap-2">
                <span id="edit-options-mode">Edit</span>
                <p-select [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" ariaLabelledBy="edit-options-mode" />
            </span>
            <span class="flex flex-wrap items-center gap-2">
                <p-checkbox inputId="edit-options-stay" [binary]="true" [ngModel]="stay()" (ngModelChange)="stay.set($event)" />
                <label for="edit-options-stay">An edited row stays where it is in the sort</label>
            </span>
            <span class="flex flex-wrap items-center gap-2">
                <span id="edit-options-replace">When the data is replaced during an edit</span>
                <p-select [options]="replaceOptions" optionLabel="label" optionValue="value" [ngModel]="onReplace()" (ngModelChange)="onReplace.set($event)" ariaLabelledBy="edit-options-replace" />
            </span>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace()">Replace the data</button>
        </div>
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products sorted by price with edit options"
            [editMode]="mode()"
            [(editingKeys)]="editing"
            [resortOnEdit]="!stay()"
            [editOnDataChange]="onReplace()"
            [sort]="[{ field: 'price', order: 1 }]"
            (cellEditInit)="log('cell edit started on ' + $event.field + ' of row ' + ($event.rowIndex + 1))"
            (cellEditCancel)="log('cell edit of ' + $event.field + ' cancelled')"
            (rowEditInit)="log('row ' + $event.key + ' opened')"
            (rowEditSave)="log('row ' + $event.key + ' saved: ' + $event.changes?.length + ' cells')"
            (rowEditCancel)="log('row ' + $event.key + ' cancelled')"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="90">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [editable]="true" [valueParser]="parsePrice">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="190">
                                <p-data-grid-thead-title>Row</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="price"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="actions">
                                <p-data-grid-row-editor>
                                    <ng-template pDataGridRowEditorDef let-editing="editing" let-init="init" let-save="save" let-cancel="cancel">
                                        @if (editing) {
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="save($event)">Keep</button>
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="cancel($event)">Discard</button>
                                        } @else {
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="init($event)">Change</button>
                                        }
                                    </ng-template>
                                </p-data-grid-row-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3" role="status">{{ open() }} {{ open() === 1 ? 'row' : 'rows' }} open. {{ last() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingEditOptionsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly mode = signal<DataGridEditMode>('cell');
    readonly stay = signal(false);
    readonly onReplace = signal<DataGridEditOnDataChange>('keep');
    readonly modes: { label: string; value: DataGridEditMode }[] = [
        { label: 'one cell at a time', value: 'cell' },
        { label: 'a whole row at a time', value: 'row' }
    ];
    readonly replaceOptions: { label: string; value: DataGridEditOnDataChange }[] = [
        { label: 'keep the editor open', value: 'keep' },
        { label: 'commit the draft', value: 'commit' },
        { label: 'drop the draft', value: 'cancel' }
    ];
    readonly editing = signal<DataGridEditingKeys>({});
    readonly last = signal('Edit a price to see where the row goes. A price typed as $12.5 or 12,5 is read as a number and stored to the cent.');
    readonly open = computed(() => Object.values(this.editing()).filter(Boolean).length);

    log(text: string): void {
        this.last.set(text);
    }

    readonly parsePrice = (text: string): number | undefined => {
        const number = Number(
            text
                .trim()
                .replace(/^[$€£]\s*/, '')
                .replace(',', '.')
        );

        return text.trim() === '' || Number.isNaN(number) ? undefined : number;
    };

    onCellEdit(event: DataGridCellEditEvent): void {
        const changes = event.changes.map((change) => (change.field === 'price' && typeof change.value === 'number' ? { ...change, value: Math.round(change.value * 100) / 100 } : change));

        this.rows.update((rows) => applyCellChanges(rows, changes, 'id'));
    }

    replace(): void {
        this.rows.update((rows) => rows.map((row) => ({ ...row })));
    }
}
