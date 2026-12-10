import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridFilterGroup, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-filter-builder-headless-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers filtered by a custom builder" [(filterQuery)]="query">
            <p-data-grid-filter-builder #fb="pDataGridFilterBuilder" [fields]="fields" [options]="options" [maxDepth]="0" class="grid gap-2 mb-3">
                <div class="flex flex-wrap items-center gap-2">
                    <label>
                        Show customers matching
                        <select #operatorSelect [value]="fb.query().operator" (change)="fb.setOperator([], operatorSelect.value === 'or' ? 'or' : 'and')">
                            <option value="and">every condition</option>
                            <option value="or">any condition</option>
                        </select>
                    </label>
                    <button type="button" class="min-h-9 px-2" (click)="fb.addCondition([])">Add condition</button>
                    @if (fb.query().conditions.length > 0) {
                        <button type="button" class="min-h-9 px-2" (click)="fb.clear()">Clear</button>
                    }
                </div>
                @for (item of fb.query().conditions; track $index; let i = $index) {
                    @if (!fb.isGroup(item)) {
                        <div class="flex flex-wrap items-center gap-2" role="group" [attr.aria-label]="fb.name('filterBuilderCondition', [i])">
                            <select #fieldSelect [attr.aria-label]="fb.name('filterBuilderField', [i])" (change)="fb.setField([i], fieldSelect.value)">
                                @for (column of fb.columns(); track column.field) {
                                    <option [value]="column.field" [selected]="column.field === item.field">{{ column.title }}</option>
                                }
                            </select>
                            <select #matchModeSelect [attr.aria-label]="fb.name('filterBuilderMatchMode', [i])" (change)="fb.setMatchMode([i], fb.matchModeOptions(item.field)[matchModeSelect.selectedIndex].value)">
                                @for (mode of fb.matchModeOptions(item.field); track mode.value) {
                                    <option [value]="mode.value" [selected]="mode.value === item.matchMode">{{ mode.label }}</option>
                                }
                            </select>
                            @if (fb.optionsOf(item.field).length > 0) {
                                <select #valueSelect [attr.aria-label]="fb.name('filterBuilderValue', [i])" (change)="fb.setValue([i], valueSelect.value || null)">
                                    <option value="" [selected]="!item.value"></option>
                                    @for (option of fb.optionsOf(item.field); track $index) {
                                        <option [value]="option.value" [selected]="option.value === item.value">{{ option.label }}</option>
                                    }
                                </select>
                            } @else {
                                <input
                                    #valueInput
                                    [type]="fb.dataTypeOf(item.field) === 'number' ? 'number' : 'text'"
                                    [attr.aria-label]="fb.name('filterBuilderValue', [i])"
                                    [value]="item.value ?? ''"
                                    (input)="fb.setValue([i], valueOf(valueInput, fb.dataTypeOf(item.field)))"
                                />
                            }
                            <button type="button" class="min-h-9 px-2" [attr.aria-label]="fb.name('filterBuilderRemove', [i])" (click)="fb.remove([i])">Remove</button>
                        </div>
                    }
                }
            </p-data-grid-filter-builder>
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="160">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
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
export class DgFeaturesFilteringFilterBuilderHeadlessDemo {
    readonly rows = createCustomers(500);
    readonly fields = ['name', 'status', 'balance'];
    readonly options = { status: customerStatuses.map((status) => ({ label: status, value: status })) };
    readonly query = signal<DataGridFilterGroup | null>({ operator: 'and', conditions: [{ field: 'balance', matchMode: 'gte', value: 900 }] });

    valueOf(field: HTMLInputElement, type: string | undefined): unknown {
        if (type !== 'number') return field.value;

        return field.value === '' || Number.isNaN(field.valueAsNumber) ? null : field.valueAsNumber;
    }
}
