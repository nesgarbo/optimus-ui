import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, type ValidationErrors, type ValidatorFn, Validators } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';

interface Contact {
    id: number;
    name: string;
    email: string;
    seats: number;
}

export function fromValidators(validators: Record<string, ValidatorFn[]>, messages: Record<string, (error: Record<string, unknown>) => string>) {
    const controls = new Map(Object.entries(validators).map(([field, list]) => [field, new FormControl<unknown>(null, list)]));

    return (value: unknown, _row: unknown, field: string): string | null => {
        const control = controls.get(field);

        if (!control) return null;

        control.setValue(value, { emitEvent: false });

        const errors: ValidationErrors | null = control.errors;
        const key = errors && Object.keys(errors)[0];

        return key ? (messages[key]?.(errors[key]) ?? key) : null;
    };
}

const companyEmail: ValidatorFn = (control) => (typeof control.value === 'string' && control.value !== '' && !control.value.endsWith('@example.com') ? { companyEmail: true } : null);

@Component({
    selector: 'data-grid-form-validators-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p class="mb-3">Name: required, at most 30 characters. Email: an address at example.com. Seats: 1 to 50.</p>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Contacts validated with Angular validators" [validate]="validate" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="email" [flex]="1" [minWidth]="200" [editable]="true">
                                <p-data-grid-thead-title>Email</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="seats" dataType="number" [width]="90" [editable]="true">
                                <p-data-grid-thead-title>Seats</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="email"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="seats"><p-data-grid-cell-editor /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingFormValidatorsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Contact[]>(
        ['Amy Elsner', 'Anna Fali', 'Asiya Javayant', 'Bernardo Dominic', 'Elwin Sharvill', 'Ioni Bowcher', 'Ivan Magalhaes', 'Onyama Limba', 'Stephen Shaw', 'Xuxue Feng'].map((name, id) => ({
            id,
            name,
            email: `${name.split(' ')[0].toLowerCase()}@example.com`,
            seats: (id % 5) + 1
        }))
    );

    readonly validate = fromValidators(
        {
            name: [Validators.required, Validators.maxLength(30)],
            email: [Validators.required, Validators.email, companyEmail],
            seats: [Validators.required, Validators.min(1), Validators.max(50)]
        },
        {
            required: () => 'This field is required',
            maxlength: (error) => `At most ${error['requiredLength']} characters`,
            email: () => 'Enter an email address',
            companyEmail: () => 'Use an address at example.com',
            min: (error) => `At least ${error['min']}`,
            max: (error) => `At most ${error['max']}`
        }
    );

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}
