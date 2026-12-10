import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingValidationDemo } from '../../demos/features-editing-validation-demo';
import { DgFeaturesEditingAsyncValidationDemo } from '../../demos/features-editing-async-validation-demo';
import { DgFeaturesEditingFormValidatorsDemo } from '../../demos/features-editing-form-validators-demo';
import { DgFeaturesEditingFormBoundDemo } from '../../demos/features-editing-form-bound-demo';

@Component({
    selector: 'dg-editing-validation-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingValidationDemo, DgFeaturesEditingAsyncValidationDemo, DgFeaturesEditingFormValidatorsDemo, DgFeaturesEditingFormBoundDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Validation decides whether a typed value may become a change. Use it when a field has rules: a name cannot be empty, a price has a range, a code must be unique. The grid checks the value before it emits <i>(cellEdit)</i>, so an
                invalid value does not reach the data.
            </p>
            <h3 id="validation-refuse-a-value">Refuse a value</h3>
            <p>
                Set <i>[validate]</i> on the root to a function <i>(value, row, field) =&gt; string | null</i>. Return a message to refuse the value, or <i>null</i> to accept it. A message keeps the editor open, shows under the cell and is announced
                once, and the field gets <i>aria-invalid="true"</i> and <i>aria-describedby</i>.
            </p>
            <p>A column with a data type also refuses a value of another kind, such as text in a number column. A <i>valueParser</i> that returns <i>undefined</i> refuses typed text.</p>
            <p>Clear a name, or type a price above 10,000, then press Enter.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-validation-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The built-in field marks itself invalid. A custom content template sets <i>aria-invalid</i> and <i>aria-describedby</i> from the <i>error</i> and <i>errorId</i> it receives, as the PrimeNG InputText of the Name column in the demo
                does.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="validation-a-rule-across-the-fields-of-a-row">A rule across the fields of a row</h3>
            <p>
                In <i>editMode="row"</i>, <i>validate</i> sees one cell at a time. Set <i>[validateRow]</i> to check the row as a whole when it is saved. It gets the row with the drafts applied and the row as it is, and returns a message for each
                field it refuses, or <i>null</i>. A message keeps the row open and writes nothing. The messages are in the row editor's <i>errors</i>, keyed by field.
            </p>
            <p>
                <i>validateRow</i> is synchronous: a function that returns a promise refuses the save with a <a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">numbered error</a>. <i>validate</i> is the one that can
                be asynchronous.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The row editor directive also has an <i>errors</i> signal.</p>
            <h3 id="validation-a-check-on-a-server">A check on a server</h3>
            <p>
                Return a promise from <i>validate</i> to check a value on a server, for example whether a code is free. In the demo, edit a code and type the code of another row, such as SKU-1001: the cell says it is checking, then refuses the code.
                A free code commits once the server agrees.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-async-validation-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>While the check runs:</p>
            <ul>
                <li>The cell stays open, and its message is the <i>validating</i> label.</li>
                <li>The field is marked <i>aria-busy</i> instead of <i>aria-invalid</i>. A content template receives <i>checking</i> for the same purpose.</li>
                <li>A commit asked for while the check runs (Enter, Tab, Save) goes through when the answer is null, and a message refuses it. An answer for a value the user has since replaced commits nothing.</li>
            </ul>
            <p>Answer synchronously what the page can know, such as the format, and debounce the request if a request per keystroke is too many.</p>
            <h3 id="validation-angular-validators">Angular validators</h3>
            <p>
                Reuse the rules a reactive form of the application already has. A <i>ValidatorFn</i> reads only the value of the control it gets, so one <i>FormControl</i> per field, given each value, runs <i>Validators.required</i>,
                <i>Validators.min</i> or a custom validator and returns its errors. The first one becomes the message. The demo builds <i>validate</i> this way:
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid does not depend on <i>&#64;angular/forms</i>. In the demo, break a rule and the cell shows the message of its first failing validator.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-form-validators-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="validation-cells-bound-to-a-form">Cells bound to a form</h3>
            <p>
                When the grid is part of a larger form, the form usually keeps every value, valid or not, and decides when it can be sent. With Reactive Forms, keep a <i>FormArray</i> with one <i>FormGroup</i> per line. On <i>cellEdit</i>, write each
                change into its control, then hand the form's raw value to the grid. Show the messages from the controls' validators inside the cell with <i>p-data-grid-cell-editor-display</i>, and point the cell at them with <i>aria-invalid</i> and
                <i>aria-describedby</i>. The form stays the source of truth: <i>form.invalid</i> and <i>form.getRawValue()</i> answer as in any other form.
            </p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In the demo, two lines start invalid. Fix them and Send order turns on.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-form-bound-demo />
        </div>
        <app-code [code]="demo3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="validation-where-validation-applies">Where validation applies</h3>
            <p>
                The same <i>validate</i> function and the column's data type check every way a value gets in: typing, a row save, <a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">paste</a>,
                <a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">fill</a> and <a [routerLink]="'/datagrid/filtering'" fragment="find-replace" class="doc-link">find and replace</a>. A value refused in a block is skipped
                and the rest of the block goes through. To change the error texts, use the root's <i>localeText</i>.
            </p>
            <h3 id="validation-details">Details</h3>
            <ul>
                <li>A typed integer array column refuses a number it cannot hold, with the <i>outOfRange</i> label.</li>
                <li>In a paste, fill or clear a promise is honored in a weaker form: the cell is written at once, and marked invalid if the promise refuses.</li>
                <li><i>(cellsRefused)</i> hands over every refused cell as <i>&#123; cells: [&#123; key, field, rowIndex, value, message &#125;] &#125;</i>.</li>
                <li>Find and replace and <i>setCellValue</i> cannot wait for an answer: a promise there refuses the value.</li>
                <li>A <i>validate</i> or <i>validateRow</i> that throws counts as a refusal.</li>
            </ul>
            <h3 id="validation-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">Custom editors</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingValidationDoc {
    readonly code1: Code = {
        typescript: `export class Products {
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        if (field === 'price' && (typeof value !== 'number' || value < 0 || value > 10000)) return 'A price is between 0 and 10,000.';

        return null;
    };
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" editMode="cell" [validate]="validate" ...></p-data-grid-root>` };
    readonly code3: Code = {
        html: `<p-data-grid-root [data]="rows()" dataKey="id" editMode="row" [validateRow]="validateRow">
    <p-data-grid-row-editor>
        <ng-template pDataGridRowEditorDef let-errors="errors" let-save="save">{{ errors['qty'] }}<button (click)="save()">Save</button></ng-template>
    </p-data-grid-row-editor>
</p-data-grid-root>`
    };
    readonly code4: Code = {
        typescript: `import { FormControl, type ValidatorFn } from '@angular/forms';

export function fromValidators(validators: Record<string, ValidatorFn[]>, messages: Record<string, (error: Record<string, unknown>) => string>) {
    const controls = new Map(Object.entries(validators).map(([field, list]) => [field, new FormControl<unknown>(null, list)]));

    return (value: unknown, _row: unknown, field: string): string | null => {
        const control = controls.get(field);

        if (!control) return null;

        control.setValue(value, { emitEvent: false });

        const errors = control.errors;
        const key = errors && Object.keys(errors)[0];

        return key ? (messages[key]?.(errors[key]) ?? key) : null;
    };
}`
    };
    readonly code5: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { type DataGridCellEditEvent, DataGridParts } from '@primeui/angular-datagrid';

interface Line {
    id: number;
    product: string;
    quantity: number | null;
}

type Field = 'product' | 'quantity';

function lineGroup(line: Line) {
    return new FormGroup({
        id: new FormControl(line.id, { nonNullable: true }),
        product: new FormControl(line.product, { nonNullable: true, validators: [Validators.required] }),
        quantity: new FormControl(line.quantity, [Validators.required, Validators.min(1)])
    });
}

@Component({
    selector: 'app-order-lines',
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows()" dataKey="id" editMode="cell" ariaLabel="Order lines" (cellEdit)="onCellEdit($event)"></p-data-grid-root>\`
})
export class OrderLines {
    readonly form = new FormArray([lineGroup({ id: 1, product: 'Oak Desk', quantity: 2 })]);
    readonly rows = signal<Line[]>(this.form.getRawValue());

    onCellEdit(event: DataGridCellEditEvent) {
        for (const change of event.changes) {
            const group = this.form.controls.find((line) => line.controls.id.value === change.key);
            const control = group?.controls[change.field as Field] as FormControl<unknown> | undefined;

            control?.setValue(change.value);
            control?.markAsTouched();
        }

        this.rows.set(this.form.getRawValue());
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-validation-demo',
    imports: [DataGridParts, FormsModule, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products with validated cells" [validate]="validate" (cellEdit)="onCellEdit($event)">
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
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #nameEdit="pDataGridCellEditorContent">
                                        <input
                                            pInputText
                                            type="text"
                                            aria-label="Name"
                                            pSize="small"
                                            fluid
                                            [invalid]="!!nameEdit.error()"
                                            [attr.aria-invalid]="nameEdit.error() ? 'true' : null"
                                            [attr.aria-describedby]="nameEdit.error() ? nameEdit.errorId : null"
                                            [ngModel]="nameEdit.value()"
                                            (ngModelChange)="nameEdit.set($event)"
                                        />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ValidationDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(500));

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 240, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 140, flex: 1, dataType: 'number' as const, editable: true }
    ];

    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        if (field === 'name') return typeof value === 'string' && value.trim() === '' ? 'Enter a name' : null;

        if (field === 'price') return typeof value === 'number' && (value < 0 || value > 10_000) ? 'The price must be between 0 and 10,000' : null;

        return null;
    };
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridCellsRefusedEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';

interface Sku {
    id: number;
    code: string;
    name: string;
}

const NAMES = ['Desk lamp', 'Office chair', 'Notebook', 'Monitor arm', 'Water bottle', 'Backpack', 'Headset', 'Keyboard', 'Mouse pad', 'Webcam'];

@Component({
    selector: 'data-grid-async-validation-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products whose codes a server checks" [validate]="validate" (cellEdit)="onCellEdit($event)" (cellsRefused)="onRefused($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="180" [editable]="true">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3" role="status">{{ refused() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AsyncValidationDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Sku[]>(NAMES.map((name, i) => ({ id: i + 1, code: \`SKU-\${1000 + i}\`, name })));
    readonly refused = signal('No cell is refused.');

    onRefused(event: DataGridCellsRefusedEvent): void {
        this.refused.set(event.cells.length === 0 ? 'No cell is refused.' : \`Refused now: \${event.cells.map((cell) => String(cell.value)).join(', ')}.\`);
    }

    readonly validate = (value: unknown, row: unknown, field: string): string | null | Promise<string | null> => {
        if (field !== 'code') return null;

        const code = String(value ?? '').trim();

        if (!/^SKU-\\d{4}$/.test(code)) return 'Use SKU- and four digits';

        if (code === (row as Sku).code) return null;

        return this.isTaken(code).then((taken) => (taken ? \`\${code} is taken\` : null));
    };

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    private isTaken(code: string): Promise<boolean> {
        return new Promise((resolve) => setTimeout(() => resolve(this.rows().some((row) => row.code === code)), 600));
    }
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormValidatorsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Contact[]>(
        ['Amy Elsner', 'Anna Fali', 'Asiya Javayant', 'Bernardo Dominic', 'Elwin Sharvill', 'Ioni Bowcher', 'Ivan Magalhaes', 'Onyama Limba', 'Stephen Shaw', 'Xuxue Feng'].map((name, id) => ({
            id,
            name,
            email: \`\${name.split(' ')[0].toLowerCase()}@example.com\`,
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
            maxlength: (error) => \`At most \${error['requiredLength']} characters\`,
            email: () => 'Enter an email address',
            companyEmail: () => 'Use an address at example.com',
            min: (error) => \`At least \${error['min']}\`,
            max: (error) => \`At most \${error['max']}\`
        }
    );

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly demo3: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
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
        product: new FormControl(line.product, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\\S/)] }),
        quantity: new FormControl(line.quantity, [Validators.required, Validators.min(1), Validators.pattern(/^\\d+$/)]),
        price: new FormControl(line.price, [Validators.required, Validators.min(0.01)])
    });
}

@Component({
    selector: 'data-grid-form-bound-demo',
    imports: [DataGridParts, ButtonDirective, CurrencyPipe],
    standalone: true,
    template: \`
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
    \`,
    styles: \`
        .error {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormBoundDemo {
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

        if (count === 0) return \`The form is valid. Total \${this.money(this.total())}.\`;

        return \`\${count} \${count === 1 ? 'field needs' : 'fields need'} attention before the order can be sent.\`;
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

        this.sent.set(\`Sent \${this.rows().length} lines for \${this.money(this.total())}.\`);
    }

    private money(value: number) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(value);
    }
}`
    };
}
