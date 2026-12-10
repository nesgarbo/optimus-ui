import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRowHeight, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

type Noted = Product & { notes: string };

@Component({
    selector: 'data-grid-motion-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select, DataGridSortIconsUI],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-4 mb-3">
            <label class="flex items-center gap-2">
                <p-checkbox [binary]="true" [ngModel]="motion() === 'auto'" (ngModelChange)="motion.set($event ? 'auto' : 'off')" />
                Animate sorting
            </label>
            <label class="flex items-center gap-2">
                Row heights
                <p-select ariaLabel="Row heights" [options]="heightOptions" optionLabel="label" optionValue="value" [ngModel]="heights()" (ngModelChange)="heights.set($event)" />
            </label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products whose rows move when sorted" [motion]="motion()" [rowHeight]="rowHeight()">
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="1" [minWidth]="120">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="notes"
                                ><span class="whitespace-pre-line leading-5">{{ row.notes }}</span></p-data-grid-cell
                            >
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesMotionMotionDemo {
    readonly rows: Noted[] = createProducts(12).map((product) => ({ ...product, notes: notesOf(product) }));
    readonly motion = signal<'auto' | 'off'>('auto');
    readonly heights = signal<'one' | 'function' | 'auto'>('one');
    readonly heightOptions: { label: string; value: 'one' | 'function' | 'auto' }[] = [
        { label: 'One height', value: 'one' },
        { label: 'Known, from the notes', value: 'function' },
        { label: 'Measured', value: 'auto' }
    ];
    readonly columns = [
        { field: 'name', title: 'Name', dataType: undefined },
        { field: 'category', title: 'Category', dataType: undefined },
        { field: 'price', title: 'Price', dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', dataType: 'number' as const },
        { field: 'notes', title: 'Notes', dataType: undefined }
    ];

    private readonly heightOf = (item: Noted) => 20 + 20 * item.notes.split('\n').length;

    readonly rowHeight = computed<DataGridRowHeight<Noted>>(() => (this.heights() === 'function' ? this.heightOf : this.heights() === 'auto' ? 'auto' : 40));
}

function notesOf(product: Product): string {
    const lines = [`Stocked in ${product.warehouse}.`, `Supplied by ${product.supplier}.`, `Reorder below ${10 + (product.quantity % 40)} units.`];

    return lines.slice(0, 1 + (product.id % 3)).join('\n');
}
