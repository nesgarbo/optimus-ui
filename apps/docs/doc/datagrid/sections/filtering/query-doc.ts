import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringFilterQueryDemo } from '../../demos/features-filtering-filter-query-demo';
import { DgFeaturesFilteringFilterBuilderHeadlessDemo } from '../../demos/features-filtering-filter-builder-headless-demo';

@Component({
    selector: 'dg-filtering-query-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringFilterQueryDemo, DgFeaturesFilteringFilterBuilderHeadlessDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Column filters always join with AND. A filter query adds OR and brackets: a tree of conditions and groups, each group joined by AND or OR, such as "new customers, or the large accounts of one agent".</p>
            <h3 id="query-usage">Usage</h3>
            <p>Bind the query with <i>[(filterQuery)]</i>. In the demo the query is already set: change a value or switch OR to AND, and the rows follow.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-query-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The value is a <i>DataGridFilterGroup</i>: an <i>operator</i>, and <i>conditions</i> that are conditions (a <i>field</i>, a <i>matchMode</i> and a <i>value</i>) or groups of the same shape.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The ready-made editor is <i>p-data-grid-filter-builder-ui</i>, from <i>&#64;ui/datagrid</i>. Put it in the root above the table container and bind the same model.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A condition is a column filter's constraint with its <i>field</i>, so every match mode works in it. The query joins the column filters and the global filter with AND, and null removes it.</p>
            <h3 id="query-the-builder">The builder</h3>
            <p>
                In <i>p-data-grid-filter-builder-ui</i>, the AND and OR switch sets a group's <i>operator</i>, and Add condition and Add group sit under each group. Drag an item by its handle to move it, or press the handle for a list of the same
                moves.
            </p>
            <p>Three inputs shape it:</p>
            <ul>
                <li><i>fields</i> limits and orders the columns.</li>
                <li><i>options</i> gives a column a list to pick from instead of a typed value.</li>
                <li><i>maxDepth</i> sets how many levels of groups nest (1 by default; the demo above allows 2).</li>
            </ul>
            <h3 id="query-a-custom-builder">A custom builder</h3>
            <p><i>p-data-grid-filter-builder</i> is the same tree with the controls left to the template. The demo is an editor made of plain controls on that part.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-builder-headless-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>It is exported as <i>pDataGridFilterBuilder</i> and exposes:</p>
            <ul>
                <li><i>query()</i>, <i>columns()</i>, <i>matchModeOptions(field)</i>, <i>canAddGroup(path)</i> and <i>activeCount()</i>.</li>
                <li><i>addCondition</i>, <i>addGroup</i>, <i>setOperator</i>, <i>setField</i>, <i>setMatchMode</i>, <i>setValue</i> and <i>remove</i>, each taking the path of an item (<i>[1, 0]</i> is the first item of the second group).</li>
                <li><i>move(from, to)</i>, with <i>canMove</i> and <i>moves(path)</i>.</li>
                <li><i>start</i>, <i>over</i>, <i>drop</i> and <i>end</i>, which bind a drag.</li>
                <li><i>name(key, path)</i>, which names a control for a screen reader.</li>
            </ul>
            <h3 id="query-details">Details</h3>
            <ul>
                <li>A condition without a value does not filter, and a group left without one is skipped, so a builder can keep a half-written row in the model.</li>
                <li>The query runs where the column filters run, in the worker on a large table, and the set filter counts the rows it keeps.</li>
                <li><i>(filter)</i> carries the query as <i>filterQuery</i>, and the <i>filters</i> section of the saved state keeps it. A server request carries it as <i>filterQuery</i> too.</li>
            </ul>
            <h3 id="query-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="accessibility" class="doc-link">Filter accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringQueryDoc {
    readonly code1: Code = {
        typescript: `const filterQuery = signal<DataGridFilterGroup | null>({
    operator: 'or',
    conditions: [
        { field: 'status', matchMode: 'equals', value: 'new' },
        {
            operator: 'and',
            conditions: [
                { field: 'representative.name', matchMode: 'equals', value: 'Amy Elsner' },
                { field: 'balance', matchMode: 'gte', value: 500 }
            ]
        }
    ]
});`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="customers" dataKey="id" ariaLabel="Customers" [(filterQuery)]="filterQuery">
    <p-data-grid-filter-builder-ui [options]="{ status: statusOptions }" />
    <p-data-grid-table-container>...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridFilterBuilderUI, type DataGridFilterGroup, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses, representativeNames } from '../data/customers';

@Component({
    selector: 'data-grid-filter-query-demo',
    imports: [DataGridParts, DataGridFilterBuilderUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers filtered by a query" [(filterQuery)]="query">
            <p-data-grid-filter-builder-ui [options]="options" [maxDepth]="2" />
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="representative.name" [width]="170">
                                <p-data-grid-thead-title>Agent</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="140">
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterQueryDemo {
    readonly rows = createCustomers(500);
    readonly options = {
        'representative.name': representativeNames.map((name) => ({ label: name, value: name })),
        status: customerStatuses.map((status) => ({ label: status, value: status }))
    };
    readonly query = signal<DataGridFilterGroup | null>({
        operator: 'or',
        conditions: [
            { field: 'status', matchMode: 'equals', value: 'new' },
            {
                operator: 'and',
                conditions: [
                    { field: 'representative.name', matchMode: 'equals', value: representativeNames[0] },
                    { field: 'balance', matchMode: 'gte', value: 500 }
                ]
            }
        ]
    });
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridFilterGroup, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-filter-builder-headless-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterBuilderHeadlessDemo {
    readonly rows = createCustomers(500);
    readonly fields = ['name', 'status', 'balance'];
    readonly options = { status: customerStatuses.map((status) => ({ label: status, value: status })) };
    readonly query = signal<DataGridFilterGroup | null>({ operator: 'and', conditions: [{ field: 'balance', matchMode: 'gte', value: 900 }] });

    valueOf(field: HTMLInputElement, type: string | undefined): unknown {
        if (type !== 'number') return field.value;

        return field.value === '' || Number.isNaN(field.valueAsNumber) ? null : field.valueAsNumber;
    }
}`
    };
}
