import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createCustomers, customerStatuses, representativeNames } from '../data/customers';

@Component({
    selector: 'data-grid-filter-menu-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, InputNumber, InputText, Select],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="clearAll()">Clear filters</button>
            <label class="flex items-center gap-2">
                Keyword search
                <input #keywordInput pInputText type="search" [value]="keyword()" (input)="keyword.set(keywordInput.value)" />
            </label>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            ariaLabel="Customers with menu filters and a keyword search"
            headerRowHeight="auto"
            [(filters)]="filters"
            [globalFilter]="keyword()"
            [globalFilterFields]="['name', 'country.name', 'representative.name', 'status']"
        >
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="260">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                <p-data-grid-filter display="menu" [maxConstraints]="3" class="block mt-1">
                                    <ng-template
                                        pDataGridFilterDef
                                        let-constraints="constraints"
                                        let-operator="operator"
                                        let-matchModeOptions="matchModeOptions"
                                        let-isActive="isActive"
                                        let-canAddConstraint="canAddConstraint"
                                        let-canRemoveConstraint="canRemoveConstraint"
                                        let-setOperator="setOperator"
                                        let-setConstraint="setConstraint"
                                        let-setConstraintMatchMode="setConstraintMatchMode"
                                        let-addConstraint="addConstraint"
                                        let-removeConstraint="removeConstraint"
                                        let-apply="apply"
                                        let-clear="clear"
                                    >
                                        <details #nameMenu class="relative" [open]="nameOpen()" (toggle)="nameOpen.set(nameMenu.open)" (keydown)="closeOnEscape($event)">
                                            <summary [attr.data-active]="isActive ? '' : null" tabindex="-1">Filter by name</summary>
                                            <div class="popup flex flex-col gap-2">
                                                <p-select [options]="operators" optionLabel="label" optionValue="value" ariaLabel="Match all or any" [ngModel]="operator" (ngModelChange)="setOperator($event)" appendTo="body" size="small" fluid />
                                                @for (constraint of constraints; track $index) {
                                                    <div class="flex flex-col gap-1">
                                                        <p-select
                                                            [options]="$any(matchModeOptions)"
                                                            optionLabel="label"
                                                            optionValue="value"
                                                            [ariaLabel]="'Rule ' + ($index + 1) + ' match mode'"
                                                            [ngModel]="constraint.matchMode"
                                                            (ngModelChange)="setConstraintMatchMode($index, $event)"
                                                            appendTo="body"
                                                            size="small"
                                                            fluid
                                                        />
                                                        <input
                                                            #constraintInput
                                                            pInputText
                                                            type="text"
                                                            pSize="small"
                                                            [attr.aria-label]="'Rule ' + ($index + 1) + ' value'"
                                                            placeholder="Search by name"
                                                            [value]="constraint.value ?? ''"
                                                            (input)="setConstraint($index, constraintInput.value)"
                                                        />
                                                        @if (canRemoveConstraint) {
                                                            <button pButton type="button" severity="danger" [text]="true" size="small" (click)="removeConstraint($index)">Remove</button>
                                                        }
                                                    </div>
                                                }
                                                @if (canAddConstraint) {
                                                    <button pButton type="button" severity="secondary" [text]="true" size="small" (click)="addConstraint()">Add rule</button>
                                                }
                                                <div class="flex justify-end gap-2">
                                                    <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="clear(); nameOpen.set(false)">Clear</button>
                                                    <button pButton severity="contrast" type="button" size="small" (click)="apply(); nameOpen.set(false)">Apply</button>
                                                </div>
                                            </div>
                                        </details>
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country.name" [width]="200">
                                <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                                <p-data-grid-filter class="block mt-1">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <input #countryInput pInputText type="search" pSize="small" fluid aria-label="Country contains" placeholder="Contains" [value]="value ?? ''" (input)="set(countryInput.value)" />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="representative.name" [width]="200">
                                <p-data-grid-thead-title>Agent</p-data-grid-thead-title>
                                <p-data-grid-filter class="block mt-1">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <p-select
                                            [options]="representatives"
                                            placeholder="All agents"
                                            [showClear]="true"
                                            ariaLabel="Agent"
                                            [ngModel]="value ?? null"
                                            (ngModelChange)="set($event || null, 'equals')"
                                            appendTo="body"
                                            size="small"
                                            fluid
                                        />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="170">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                                <p-data-grid-filter class="block mt-1">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <p-inputnumber #box ariaLabel="Balance at least" placeholder="At least" [ngModel]="value" (onBlur)="set(box.value(), 'gte')" (onKeyDown)="$event.key === 'Enter' && set(box.value(), 'gte')" size="small" fluid />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="160">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                <p-data-grid-filter class="block mt-1">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <p-select [options]="statuses" placeholder="All statuses" [showClear]="true" ariaLabel="Status" [ngModel]="value ?? null" (ngModelChange)="set($event || null, 'equals')" appendTo="body" size="small" fluid />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .p-data-grid-thead-cell {
            overflow: visible;
        }

        .popup {
            position: absolute;
            z-index: 5;
            top: 100%;
            inset-inline-start: 0;
            width: 20rem;
            padding: 0.75rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(document:click)': 'closeOnOutsideClick($event)' }
})
export class DgFeaturesFilteringFilterMenuDemo {
    readonly rows = createCustomers(200);
    readonly representatives = representativeNames;
    readonly statuses = customerStatuses;
    readonly operators = [
        { label: 'Match all', value: 'and' },
        { label: 'Match any', value: 'or' }
    ];
    readonly keyword = signal('');
    readonly nameOpen = signal(false);
    readonly filters = signal<DataGridFilterMeta>({ name: { operator: 'and', constraints: [{ value: null, matchMode: 'startsWith' }] } });

    readonly nameMenu = viewChild<ElementRef<HTMLDetailsElement>>('nameMenu');

    clearAll(): void {
        this.filters.set({});
        this.keyword.set('');
    }

    closeOnEscape(event: KeyboardEvent): void {
        if (event.key !== 'Escape' || !this.nameOpen() || (event.target as Element).closest('[aria-expanded="true"]')) return;

        this.nameOpen.set(false);
    }

    closeOnOutsideClick(event: MouseEvent): void {
        const menu = this.nameMenu()?.nativeElement;

        if (!menu || !this.nameOpen() || menu.contains(event.target as Node) || menu.contains(document.activeElement)) return;

        this.nameOpen.set(false);
    }
}
