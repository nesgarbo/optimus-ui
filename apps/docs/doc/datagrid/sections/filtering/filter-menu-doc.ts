import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringAdvancedFilterDemo } from '../../demos/features-filtering-advanced-filter-demo';
import { DgFeaturesFilteringFilterMenuDemo } from '../../demos/features-filtering-filter-menu-demo';

@Component({
    selector: 'dg-filtering-filter-menu-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringAdvancedFilterDemo, DgFeaturesFilteringFilterMenuDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A filter menu keeps the header clean: each filterable column has a small button, and the rules live in a popover that opens from it. It lets the user ask more than one field can, such as "balance at least 100 and at most 500".</p>
            <h3 id="filter-menu-filter-menu">Filter menu</h3>
            <p>
                <i>p-data-grid-filter-menu-ui</i> is the ready-made part, from <i>&#64;ui/datagrid</i> (it is in both presets; <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Setup</a> shows how to add the parts). Put it in a
                header cell. The button is filled while the column is filtered.
            </p>
            <p>Open the filter of Balance in the demo, add a second rule, choose Match any, and Apply.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-advanced-filter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="filter-menu-what-is-in-the-popover">What is in the popover</h3>
            <p>Each rule is a match mode and a value control. The control follows the column's <i>dataType</i>, or is a list to pick from when <i>options</i> is set. The popover has:</p>
            <ul>
                <li>Add rule, up to <i>maxConstraints</i> (2 by default).</li>
                <li>Match all and Match any, which join the rules with AND or OR once there are two.</li>
                <li>Apply, which sends the rules to the grid and closes the popover.</li>
                <li>Clear, which empties the column's filter and closes the popover.</li>
            </ul>
            <p>Nothing reaches the grid until Apply.</p>
            <h3 id="filter-menu-inputs">Inputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>field</i></td>
                            <td>The column. A header cell supplies it; elsewhere, such as <i>p-data-grid-toolbar</i>, name it</td>
                        </tr>
                        <tr>
                            <td><i>dataType</i></td>
                            <td>Needed for a row field that has no column, because nothing else says what its values are</td>
                        </tr>
                        <tr>
                            <td><i>maxConstraints</i></td>
                            <td>The most rules in the menu; 2 by default</td>
                        </tr>
                        <tr>
                            <td><i>showOperator</i></td>
                            <td><i>false</i> leaves Match all and Match any out, and every rule must then match</td>
                        </tr>
                        <tr>
                            <td><i>matchModeOptions</i></td>
                            <td>A list of <i>&#123; label, value &#125;</i> that replaces the match modes of the data type</td>
                        </tr>
                        <tr>
                            <td><i>options</i></td>
                            <td>A list of <i>&#123; label, value &#125;</i> to pick the value from</td>
                        </tr>
                        <tr>
                            <td><i>placeholder</i></td>
                            <td>The placeholder of the value field</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="filter-menu-without-the-ready-made-part">Without the ready-made part</h3>
            <p>The second demo uses <i>p-data-grid-filter</i> with <i>display="menu"</i> and PrimeNG controls in a <i>details</i> element.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-menu-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="filter-menu-a-custom-menu">A custom menu</h3>
            <p>
                A custom menu reads the same state, in the <i>pDataGridFilterDef</i> template as the demo does or through <i>#filter="pDataGridFilter"</i>: <i>constraints()</i>, <i>operator()</i>, <i>matchModeOptions()</i>, <i>valueType()</i>, and
                the actions <i>setConstraint</i>, <i>setConstraintMatchMode</i>, <i>setOperator</i>, <i>addConstraint</i>, <i>removeConstraint</i>, <i>apply</i>, <i>clear</i> and <i>discard</i>.
            </p>
            <h3 id="filter-menu-details">Details</h3>
            <ul>
                <li>Enter in a field applies, and opening the menu again drops what was set and not applied.</li>
                <li>Each control is drawn in the UI part's own markup, so its texts change in the application's copy. The names of the match modes come from the root's <i>localeText</i> (<i>matchModes</i>).</li>
                <li>The Activity menu in the demo's toolbar filters a field that the grid does not show.</li>
            </ul>
            <h3 id="filter-menu-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Column filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringFilterMenuDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="balance" dataType="number">
    <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
    <p-data-grid-filter-menu-ui [maxConstraints]="3" />
</p-data-grid-thead-cell>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridFilterMenuUI, DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-advanced-filter-demo',
    imports: [DataGridParts, DataGridFilterMenuUI, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with menu filters">
            <p-data-grid-toolbar ariaLabel="Filters">
                <span class="flex items-center gap-1">
                    Activity
                    <p-data-grid-filter-menu-ui field="activity" dataType="numeric" [showOperator]="false" />
                </span>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                                <p-data-grid-filter-menu-ui placeholder="Name" [maxConstraints]="3" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="140">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="date" dataType="date" [width]="150">
                                <p-data-grid-thead-title>Date</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="150">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui [options]="statuses" [matchModeOptions]="pickModes" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="verified" dataType="boolean" [width]="120">
                                <p-data-grid-thead-title>Verified</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui [maxConstraints]="1" />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdvancedFilterDemo {
    readonly rows = createCustomers(500);
    readonly statuses = customerStatuses.map((status) => ({ label: status, value: status }));
    readonly pickModes = [
        { label: 'Is', value: 'equals' as const },
        { label: 'Is not', value: 'notEquals' as const }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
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
    template: \`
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
    \`,
    styles: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(document:click)': 'closeOnOutsideClick($event)' }
})
export class FilterMenuDemo {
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
}`
    };
}
