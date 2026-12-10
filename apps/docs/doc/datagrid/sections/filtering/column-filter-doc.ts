import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringColumnFilterDemo } from '../../demos/features-filtering-column-filter-demo';

@Component({
    selector: 'dg-filtering-column-filter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringColumnFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every column filter builds on <i>p-data-grid-filter</i>. It keeps the filter state of one column and draws nothing: the control goes in a <i>pDataGridFilterDef</i> template, so the filter can use any input components. Use it when the
                ready-made <a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">filter menu</a> does not match the design.
            </p>
            <h3 id="column-filter-usage">Usage</h3>
            <p>
                Inside a header cell the part filters that cell's column. Anywhere else under the root, such as a toolbar, set <i>field</i>. In the demo the filters sit in a toolbar: Name has a text field, and Price has a select for the match mode
                and a number field.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-filter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The template gets the current <i>value</i>, <i>set</i> applies a new one, and <i>clear</i> removes the filter, so Escape in the input clears it.</p>
            <h3 id="column-filter-match-modes">Match modes</h3>
            <p>The Price filter asks for two more fields, <i>matchMode</i> and <i>setMatchMode</i>. The <i>matchModeOptions</i> input of the part narrows the list offered.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="column-filter-typing-and-the-delay">Typing and the delay</h3>
            <p>A typed value applies after <i>filterDelay</i>, an input of the root in milliseconds. <i>set</i> with an empty value removes the filter, and <i>setMatchMode</i> applies at once.</p>
            <h3 id="column-filter-what-the-template-receives">What the template receives</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>value</i></td>
                            <td>The value of the first constraint as the user last set it, also while it waits for the delay</td>
                        </tr>
                        <tr>
                            <td><i>matchMode</i></td>
                            <td>The match mode of the first constraint</td>
                        </tr>
                        <tr>
                            <td><i>matchModes</i>, <i>matchModeOptions</i></td>
                            <td>The modes the column's data type offers, and the same with their labels (<i>&#123; label, value &#125;</i>)</td>
                        </tr>
                        <tr>
                            <td><i>constraints</i>, <i>operator</i></td>
                            <td>Every constraint of the column (<i>&#123; value, matchMode &#125;</i>) and how they combine (<i>and</i> or <i>or</i>)</td>
                        </tr>
                        <tr>
                            <td><i>isActive</i></td>
                            <td>The column's filter holds a value</td>
                        </tr>
                        <tr>
                            <td><i>canAddConstraint</i>, <i>canRemoveConstraint</i></td>
                            <td>Whether <i>addConstraint</i> and <i>removeConstraint</i> do something (<i>maxConstraints</i>, 2 by default)</td>
                        </tr>
                        <tr>
                            <td><i>set(value, matchMode?)</i></td>
                            <td>Sets the first constraint; it applies after <i>filterDelay</i> unless <i>matchMode</i> is given, and an empty value removes the filter</td>
                        </tr>
                        <tr>
                            <td><i>setMatchMode(mode)</i></td>
                            <td>Changes the match mode of the first constraint at once</td>
                        </tr>
                        <tr>
                            <td><i>setConstraint(index, value, matchMode?)</i></td>
                            <td>Sets one constraint</td>
                        </tr>
                        <tr>
                            <td><i>setConstraintMatchMode(index, mode)</i></td>
                            <td>Changes the match mode of one constraint</td>
                        </tr>
                        <tr>
                            <td><i>addConstraint()</i>, <i>removeConstraint(i)</i></td>
                            <td>Adds an empty constraint with the first offered mode, or removes one; the last one stays</td>
                        </tr>
                        <tr>
                            <td><i>setOperator(operator)</i></td>
                            <td><i>and</i> or <i>or</i> between the constraints</td>
                        </tr>
                        <tr>
                            <td><i>apply()</i></td>
                            <td>Writes the staged filter (menu display)</td>
                        </tr>
                        <tr>
                            <td><i>clear()</i></td>
                            <td>Empties the value and keeps the match modes and the operator</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="column-filter-row-and-menu-display">Row and menu display</h3>
            <p>With the default <i>display="row"</i> every change applies at once, which suits a field under a title. With <i>display="menu"</i> changes wait for <i>apply()</i>, which suits a popover with an Apply button.</p>
            <h3 id="column-filter-details">Details</h3>
            <ul>
                <li><i>filterDelay</i> is 0 over rows in memory, so every keystroke filters at once, and 250 over a <i>dataSource</i>, so a word typed quickly is one request. Raise it for very large data in memory.</li>
                <li>In menu display the template owns the popover (a <i>details</i> element or a popover component), because the part renders none.</li>
                <li>The part also takes the inputs <i>maxConstraints</i> (2 by default), <i>matchModeOptions</i> and <i>dataType</i>, which chooses the match modes when the column does not say.</li>
            </ul>
            <h3 id="column-filter-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringColumnFilterDoc {
    readonly code1: Code = {
        html: `<p-data-grid-filter field="name">
    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
        <input [value]="value" (input)="set($any($event.target).value)" (keydown.escape)="clear()" />
    </ng-template>
</p-data-grid-filter>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-filter field="price" [matchModeOptions]="priceModes">
    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-matchMode="matchMode" let-options="matchModeOptions" let-setMatchMode="setMatchMode">
        <select [value]="matchMode" (change)="setMatchMode($any($event.target).value)">
            @for (option of options; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
            }
        </select>
        <input type="number" [value]="value" (input)="set($any($event.target).value === '' ? null : +$any($event.target).value)" />
    </ng-template>
</p-data-grid-filter>`
    };
    readonly code3: Code = {
        typescript: `readonly priceModes = [
    { label: 'Equal to', value: 'equals' as const },
    { label: 'At least', value: 'gte' as const },
    { label: 'At most', value: 'lte' as const }
];`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridMatchModeOption, DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-column-filter-demo',
    imports: [DataGridParts, InputNumber, Select, InputText, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a filter per column" [filterDelay]="300">
            <p-data-grid-toolbar ariaLabel="Column filters">
                <p-data-grid-filter field="name">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
                        <label class="flex flex-wrap items-center gap-2">
                            Name contains
                            <input #filterInput pInputText type="search" [value]="value" (input)="set(filterInput.value)" (keydown.escape)="clear()" />
                        </label>
                    </ng-template>
                </p-data-grid-filter>
                <p-data-grid-filter field="price" [matchModeOptions]="priceModes" class="flex flex-wrap items-center gap-2">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-matchMode="matchMode" let-matchModeOptions="matchModeOptions" let-setMatchMode="setMatchMode">
                        <span id="column-filter-price">Price</span>
                        <p-select [options]="$any(matchModeOptions)" optionLabel="label" optionValue="value" [ngModel]="matchMode" (ngModelChange)="setMatchMode($event)" ariaLabelledBy="column-filter-price" appendTo="body" />
                        <p-inputnumber #box ariaLabel="Price value" [ngModel]="value" (onBlur)="set(box.value())" (onKeyDown)="$event.key === 'Enter' && set(box.value())" [minFractionDigits]="0" [maxFractionDigits]="2" />
                    </ng-template>
                </p-data-grid-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnFilterDemo {
    readonly rows = createProducts(5000);
    readonly priceModes: DataGridMatchModeOption[] = [
        { label: 'Equal to', value: 'equals' },
        { label: 'At least', value: 'gte' },
        { label: 'At most', value: 'lte' }
    ];
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}`
    };
}
