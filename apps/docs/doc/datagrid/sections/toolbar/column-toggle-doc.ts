import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarColumnToggleDemo } from '../../demos/features-toolbar-column-toggle-demo';

@Component({
    selector: 'dg-toolbar-column-toggle-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarColumnToggleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The column toggle is the "choose columns" control: one checkbox per column, plus show all and hide all. <i>p-data-grid-column-toggle</i> lists the columns and flips their visibility, and the <i>pDataGridColumnToggleDef</i> template
                draws the list.
            </p>
            <h3 id="column-toggle-usage">Usage</h3>
            <p>The grid has 48 monthly columns, six of them visible, and the chooser shows 10 at a time. Type <i>2025</i> in Find a month, tick a few months, then press Hide all and Show all.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-toggle-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="column-toggle-the-template">The template</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The template receives:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columns</i></td>
                            <td><i>&#123; field, header &#125;</i> for every registered column, in header order</td>
                        </tr>
                        <tr>
                            <td><i>visibleFields</i></td>
                            <td>the fields that are visible now</td>
                        </tr>
                        <tr>
                            <td><i>isVisible(field)</i></td>
                            <td>whether one column is visible</td>
                        </tr>
                        <tr>
                            <td><i>toggle(event, field)</i></td>
                            <td>flips one column; it takes the DOM event first</td>
                        </tr>
                        <tr>
                            <td><i>showAll()</i>, <i>hideAll()</i></td>
                            <td>show or hide every listed column</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>(visibleFieldsChange)</i> reports every change with the visible fields. To offer only some columns, pass the <i>columns</i> input, a list of <i>&#123; field, header &#125;</i>; the demo keeps the frozen product column out this way.
                <i>showAll()</i> and <i>hideAll()</i> then act on that list only.
            </p>
            <h3 id="column-toggle-many-columns">Many columns</h3>
            <p>A grid with sixteen thousand columns must not draw sixteen thousand checkboxes, so the template also receives:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>shown</i></td>
                            <td>the columns to draw: what the search found, up to <i>limit</i> of them</td>
                        </tr>
                        <tr>
                            <td><i>matched</i></td>
                            <td>how many columns the search found</td>
                        </tr>
                        <tr>
                            <td><i>more</i></td>
                            <td>a line such as "10 of 48 shown"; empty when all are drawn</td>
                        </tr>
                        <tr>
                            <td><i>query</i></td>
                            <td>the current search text</td>
                        </tr>
                        <tr>
                            <td><i>setQuery(text)</i></td>
                            <td>narrows the list to columns whose header or field contains the text</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Draw <i>shown</i> instead of <i>columns</i>. <i>limit</i> is an input of the part and defaults to 200. With a search active, <i>showAll()</i> and <i>hideAll()</i> act on the columns the search found, so searching <i>2025</i> and
                pressing Hide all hides that year only.
            </p>
            <p><i>p-data-grid-column-chooser-ui</i> in the presets does all this and adds the search field once there are more than twelve columns.</p>
            <h3 id="column-toggle-from-code">From code</h3>
            <p>
                <i>columnList()</i> on the root returns the registered columns in header order with their titles, without row-control columns such as the selection checkbox. A custom part gets it from <i>injectDataGrid()</i>. To change visibility
                without the part, use <i>setColumnsHidden(fields, hidden)</i> on the root.
            </p>
            <h3 id="column-toggle-details">Details</h3>
            <ul>
                <li>The <i>more</i> text comes from the <i>columnsShown</i> label, so it follows the translation.</li>
                <li>Hidden columns are part of the saved layout; see <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>.</li>
            </ul>
            <h3 id="column-toggle-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="toolbar" class="doc-link">Toolbar</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column menu</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Saving the column layout</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Many columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarColumnToggleDoc {
    readonly code1: Code = {
        html: `<p-data-grid-column-toggle (visibleFieldsChange)="saveLayout($event.visibleFields)">
    <ng-template pDataGridColumnToggleDef let-columns="columns" let-isVisible="isVisible" let-toggle="toggle" let-showAll="showAll" let-hideAll="hideAll">
        @for (column of columns; track column.field) {
        <label><input type="checkbox" [checked]="isVisible(column.field)" (change)="toggle($event, column.field)" /> {{ column.header }}</label>
        }
        <button type="button" (click)="showAll($event)">Show all</button>
        <button type="button" (click)="hideAll($event)">Hide all</button>
    </ng-template>
</p-data-grid-column-toggle>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { seededRandom } from '../data/random';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LINES = ['Watches', 'Bands', 'Earbuds', 'Phone cases', 'Controllers', 'Bracelets', 'Earrings', 'Purses', 'T-shirts', 'Gaming sets', 'Chargers', 'Cables'];

interface Revenue {
    id: number;
    line: string;
    [month: string]: number | string;
}

const months = [2023, 2024, 2025, 2026].flatMap((year) => MONTHS.map((month, index) => ({ field: \`m\${year}_\${String(index + 1).padStart(2, '0')}\`, title: \`\${month} \${year}\`, visible: year === 2026 && index < 6 })));

function createRevenue(): Revenue[] {
    const random = seededRandom(7);

    return LINES.map((line, index) => {
        const row: Revenue = { id: index + 1, line };

        for (const month of months) row[month.field] = Math.round(20000 + random() * 180000);

        return row;
    });
}

@Component({
    selector: 'data-grid-column-toggle-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Monthly revenue by product line">
            <p-data-grid-column-toggle [columns]="chooserColumns" [limit]="10">
                <ng-template
                    pDataGridColumnToggleDef
                    let-shown="shown"
                    let-matched="matched"
                    let-more="more"
                    let-query="query"
                    let-setQuery="setQuery"
                    let-visibleFields="visibleFields"
                    let-isVisible="isVisible"
                    let-toggle="toggle"
                    let-showAll="showAll"
                    let-hideAll="hideAll"
                >
                    <div class="flex flex-col gap-3 mb-3" role="group" aria-label="Choose the months to show">
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <label class="flex items-center gap-2">
                                Find a month
                                <input pInputText type="search" [ngModel]="query" (ngModelChange)="setQuery($event)" />
                            </label>
                            <button pButton type="button" severity="secondary" [outlined]="true" (click)="showAll($event)">Show all</button>
                            <button pButton type="button" severity="secondary" [outlined]="true" (click)="hideAll($event)">Hide all</button>
                            <span role="status" class="ms-auto text-sm text-muted-color">{{ visibleFields.length }} of {{ total }} columns visible, {{ matched }} found</span>
                        </div>
                        <div class="flex flex-wrap gap-x-5 gap-y-2">
                            @for (column of shown; track column.field) {
                                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                            }
                        </div>
                        @if (more) {
                            <p class="m-0 text-sm text-muted-color">{{ more }}. Search to narrow the list.</p>
                        }
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="line" [width]="170" frozen="start"><p-data-grid-thead-title>Product line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (month of months; track month.field) {
                                <p-data-grid-thead-cell [field]="month.field" dataType="number" [width]="130" [hidden]="!month.visible" [valueFormatter]="money">
                                    <p-data-grid-thead-title>{{ month.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnToggleDemo {
    readonly rows: Revenue[] = createRevenue();
    readonly months = months;
    readonly chooserColumns = months.map((month) => ({ field: month.field, header: month.title }));
    readonly total = months.length;
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(value as number);
}`
    };
}
