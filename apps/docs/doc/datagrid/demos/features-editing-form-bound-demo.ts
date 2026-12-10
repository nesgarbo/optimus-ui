import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Line {
    id: number;
    product: string;
    quantity: number | null;
    price: number | null;
}

type Field = 'product' | 'quantity' | 'price';

const START: Line[] = [
    { id: 1, product: 'Oak Desk', quantity: 2, price: 420 },
    { id: 2, product: 'Studio Lamp', quantity: 0, price: 85 },
    { id: 3, product: '', quantity: 4, price: 32.5 },
    { id: 4, product: 'Nomad Chair', quantity: 6, price: 149 }
];

const MESSAGES: Record<Field, string> = {
    product: 'Enter a product',
    quantity: 'At least 1',
    price: 'Enter a price above 0'
};

function lineGroup(line: Line) {
    return new FormGroup({
        id: new FormControl(line.id, { nonNullable: true }),
        product: new FormControl(line.product, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
        quantity: new FormControl(line.quantity, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]),
        price: new FormControl(line.price, [Validators.required, Validators.min(0.01)])
    });
}

@Component({
    selector: 'data-grid-form-bound-demo',
    imports: [DataGridParts, ButtonDirective, CurrencyPipe],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <p role="status">{{ status() }}</p>
            <button pButton type="button" size="small" [disabled]="count() > 0" (click)="submit()">Send order</button>
        </div>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Order lines bound to a form" [rowHeight]="52" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="product" [flex]="1" [minWidth]="160" [editable]="true">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="110" [editable]="true">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="150" [editable]="true">
                                <p-data-grid-thead-title>Unit price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="product" [attr.aria-invalid]="error(row.id, 'product') ? true : null" [attr.aria-describedby]="error(row.id, 'product') ? 'line-' + row.id + '-product' : null">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display class="h-full">
                                        <span class="flex flex-col justify-center h-full">
                                            <span>{{ row.product }}</span>
                                            @if (error(row.id, 'product'); as message) {
                                                <span class="block text-xs error" [id]="'line-' + row.id + '-product'">{{ message }}</span>
                                            }
                                        </span>
                                    </p-data-grid-cell-editor-display>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="quantity" [attr.aria-invalid]="error(row.id, 'quantity') ? true : null" [attr.aria-describedby]="error(row.id, 'quantity') ? 'line-' + row.id + '-quantity' : null">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display class="h-full">
                                        <span class="flex flex-col justify-center h-full">
                                            <span>{{ row.quantity }}</span>
                                            @if (error(row.id, 'quantity'); as message) {
                                                <span class="block text-xs error" [id]="'line-' + row.id + '-quantity'">{{ message }}</span>
                                            }
                                        </span>
                                    </p-data-grid-cell-editor-display>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price" [attr.aria-invalid]="error(row.id, 'price') ? true : null" [attr.aria-describedby]="error(row.id, 'price') ? 'line-' + row.id + '-price' : null">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display class="h-full">
                                        <span class="flex flex-col justify-center h-full">
                                            <span>{{ row.price | currency: 'USD' }}</span>
                                            @if (error(row.id, 'price'); as message) {
                                                <span class="block text-xs error" [id]="'line-' + row.id + '-price'">{{ message }}</span>
                                            }
                                        </span>
                                    </p-data-grid-cell-editor-display>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .error {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingFormBoundDemo {
    readonly plugins = [editingPlugin()];
    readonly form = new FormArray(START.map(lineGroup));
    readonly rows = signal<Line[]>(this.form.getRawValue());
    readonly sent = signal<string | null>(null);

    readonly errors = computed(() => {
        const rows = this.rows();
        const errors = new Map<number, Partial<Record<Field, string>>>();

        this.form.controls.forEach((group, index) => {
            const messages: Partial<Record<Field, string>> = {};

            for (const field of Object.keys(MESSAGES) as Field[]) {
                if (group.controls[field].invalid) messages[field] = MESSAGES[field];
            }

            errors.set(rows[index].id, messages);
        });

        return errors;
    });

    readonly count = computed(() => [...this.errors().values()].reduce((sum, messages) => sum + Object.keys(messages).length, 0));
    readonly total = computed(() => this.rows().reduce((sum, line) => sum + (line.quantity ?? 0) * (line.price ?? 0), 0));
    readonly status = computed(() => {
        const count = this.count();

        if (this.sent()) return this.sent();

        if (count === 0) return `The form is valid. Total ${this.money(this.total())}.`;

        return `${count} ${count === 1 ? 'field needs' : 'fields need'} attention before the order can be sent.`;
    });

    error(id: number, field: Field): string | undefined {
        return this.errors().get(id)?.[field];
    }

    onCellEdit(event: DataGridCellEditEvent) {
        for (const change of event.changes) {
            const group = this.form.controls.find((line) => line.controls.id.value === change.key);
            const control = group?.controls[change.field as Field] as FormControl<unknown> | undefined;

            control?.setValue(change.value);
            control?.markAsTouched();
        }

        this.rows.set(this.form.getRawValue());
        this.sent.set(null);
    }

    submit() {
        if (this.form.invalid) return;

        this.sent.set(`Sent ${this.rows().length} lines for ${this.money(this.total())}.`);
    }

    private money(value: number) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(value);
    }
}
