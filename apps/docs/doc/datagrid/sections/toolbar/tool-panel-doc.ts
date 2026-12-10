import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarToolPanelDemo } from '../../demos/features-toolbar-tool-panel-demo';
import { DgFeaturesToolbarToolPanelCustomDemo } from '../../demos/features-toolbar-tool-panel-custom-demo';

@Component({
    selector: 'dg-toolbar-tool-panel-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarToolPanelDemo, DgFeaturesToolbarToolPanelCustomDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The tool panel sits beside the table with a column list and a filter list, and the presets add row groups and a pivot. Use it when users rearrange a wide grid often or need to see which columns are filtered.</p>
            <h3 id="tool-panel-usage">Usage</h3>
            <p>Untick Category to hide it, press the down arrow next to Channel to move it one place later, or drag Revenue onto Quarter. Open Filters, set a filter on Units and clear it again.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tool-panel-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="tool-panel-with-the-presets">With the presets</h3>
            <p><i>p-data-grid-tool-panel-ui</i> draws the whole panel. Put it in the root after the table container and bind <i>open</i> to set or read which list is open.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>groups</i> and <i>pivot</i> add the group and pivot lists. They need <i>groupPlugin()</i> and <i>pivotPlugin()</i> in <i>plugins</i>, and a pivot also needs <i>p-data-grid-pivot-header</i>; see
                <a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">Pivot</a>. <i>open</i> is <i>'columns'</i>, <i>'filters'</i>, <i>'groups'</i>, <i>'pivot'</i> or <i>null</i>.
            </p>
            <h3 id="tool-panel-a-custom-panel">A custom panel</h3>
            <p>
                <i>p-data-grid-tool-panel</i> holds the lists and their actions, and its template draws them; reference it through its export name, <i>pDataGridToolPanel</i>. The demo's panel is plain HTML with <i>limit</i> 12; type <i>2025</i> in
                its search, and the button above the grid is bound to the same <i>open</i>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tool-panel-custom-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A shortened version of that panel's template:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Columns</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columns()</i></td>
                            <td>the columns to draw: <i>&#123; field, title, hidden, frozen, position, movesEarlier, movesLater &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnQuery()</i>, <i>setColumnQuery</i></td>
                            <td>the search over titles and fields</td>
                        </tr>
                        <tr>
                            <td><i>columnsMore()</i></td>
                            <td>a line such as "12 of 48 shown" when the list is longer than <i>limit</i>; empty otherwise</td>
                        </tr>
                        <tr>
                            <td><i>setVisible(field, visible)</i></td>
                            <td>shows or hides a column; takes a boolean or the <i>change</i> event of a checkbox</td>
                        </tr>
                        <tr>
                            <td><i>showAll()</i>, <i>hideAll()</i></td>
                            <td>act on every column, or on the columns the search found</td>
                        </tr>
                        <tr>
                            <td><i>move(field, by, event)</i></td>
                            <td>moves a column one place, <i>-1</i> earlier or <i>1</i> later, inside its frozen group</td>
                        </tr>
                        <tr>
                            <td><i>start</i>, <i>end</i>, <i>over</i>, <i>drop</i></td>
                            <td>the drag events of a column in the list; <i>dragged()</i> and <i>dropTarget()</i> say which column is moving and where it can land</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A frozen column stays with the other frozen ones, and a column with <i>reorderable: false</i> does not move. Row control columns and generated pivot columns are not listed.</p>
            <h4>Filters</h4>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>filters()</i></td>
                            <td><i>&#123; field, title, active, dataType &#125;</i> for every column that can be filtered, hidden columns included</td>
                        </tr>
                        <tr>
                            <td><i>filterQuery()</i>, <i>setFilterQuery</i></td>
                            <td>the search over the list of filters</td>
                        </tr>
                        <tr>
                            <td><i>filtersMore()</i></td>
                            <td>the same line as <i>columnsMore()</i>, for this list</td>
                        </tr>
                        <tr>
                            <td><i>activeFilters()</i>, <i>activeFiltersText()</i></td>
                            <td>how many columns hold a filter, as a number and as a text such as "2 filters active"</td>
                        </tr>
                        <tr>
                            <td><i>clearFilter(field)</i></td>
                            <td>empties the filter of one column</td>
                        </tr>
                        <tr>
                            <td><i>clearFilters()</i></td>
                            <td>empties the filter of every column; the global filter and the filter query are not column filters and stay</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The part draws no filter control. Any control that takes a <i>field</i> works: the presets' filter menu, as above, or <i>p-data-grid-filter</i> with a custom template.</p>
            <h3 id="tool-panel-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                The panel is a named region and is not modal. Set <i>aria-expanded</i> from <i>isOpen(name)</i> and <i>aria-controls</i> from <i>bodyId(name)</i> on each button. Mark the button with <i>data-action="toggle"</i> and <i>data-panel</i>,
                the column with <i>data-field</i> and its move buttons with <i>data-action="earlier"</i> or <i>"later"</i>, so Escape closes a list and focus moves to the other button at the end of a group.
            </p>
            <p>The grid announces where a moved column went, and which filter was cleared with how many rows are left.</p>
            <h3 id="tool-panel-details">Details</h3>
            <ul>
                <li>
                    The panel's texts are in <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>; the column list shares <i>columns</i> and <i>columnsShown</i> with the
                    <a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">column toggle</a>.
                </li>
            </ul>
            <h3 id="tool-panel-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Saving the column layout</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarToolPanelDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id">
    <p-data-grid-table-container [style.height.px]="420">...</p-data-grid-table-container>
    <p-data-grid-tool-panel-ui [(open)]="panel" groups pivot />
</p-data-grid-root>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-tool-panel #tp="pDataGridToolPanel" [(open)]="panel" [limit]="12">
    <button type="button" data-action="toggle" data-panel="columns" [attr.aria-expanded]="tp.isOpen('columns')" [attr.aria-controls]="tp.bodyId('columns')" (click)="tp.toggle('columns')">{{ tp.labels().columns }}</button>
    @if (tp.isOpen('columns')) {
    <div [id]="tp.bodyId('columns')">
        <input type="search" aria-label="Search columns" [value]="tp.columnQuery()" (input)="tp.setColumnQuery($event)" />
        @for (column of tp.columns(); track column.field) {
        <div [attr.data-field]="column.field" draggable="true" (dragstart)="tp.start($event, column.field)" (dragend)="tp.end()" (dragover)="tp.over($event, column.field)" (drop)="tp.drop($event, column.field)">
            <label><input type="checkbox" [checked]="!column.hidden" (change)="tp.setVisible(column.field, $event)" /> {{ column.title }}</label>
            <button type="button" data-action="earlier" [attr.aria-label]="tp.name('toolPanelMoveEarlier', column.title)" [disabled]="!column.movesEarlier" (click)="tp.move(column.field, -1, $event)">Up</button>
            <button type="button" data-action="later" [attr.aria-label]="tp.name('toolPanelMoveLater', column.title)" [disabled]="!column.movesLater" (click)="tp.move(column.field, 1, $event)">Down</button>
        </div>
        }
        <span>{{ tp.columnsMore() }}</span>
        <button type="button" (click)="tp.showAll()">Show all</button>
        <button type="button" (click)="tp.hideAll()">Hide all</button>
    </div>
    }
</p-data-grid-tool-panel>`
    };
    readonly code3: Code = {
        html: `@if (tp.isOpen('filters')) {
<div [id]="tp.bodyId('filters')">
    <input type="search" [attr.aria-label]="tp.labels().toolPanelSearchFilters" [value]="tp.filterQuery()" (input)="tp.setFilterQuery($event)" />
    @for (filter of tp.filters(); track filter.field) {
    <div [attr.data-field]="filter.field">
        {{ filter.title }}
        <p-data-grid-filter-menu-ui [field]="filter.field" />
        <button type="button" [attr.aria-label]="tp.name('toolPanelClearFilter', filter.title)" [disabled]="!filter.active" (click)="tp.clearFilter(filter.field)">Clear</button>
    </div>
    }
    <span>{{ tp.filtersMore() }}</span>
    <span>{{ tp.activeFiltersText() }}</span>
    <button type="button" [disabled]="tp.activeFilters() === 0" (click)="tp.clearFilters()">{{ tp.labels().toolPanelClearFilters }}</button>
</div>
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridToolPanelName, DataGridToolPanelUI, groupPlugin, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';

@Component({
    selector: 'data-grid-tool-panel-demo',
    imports: [DataGridParts, DataGridGroupLabelUI, DataGridToolPanelUI],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Sales with a side panel" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" frozen="start" [reorderable]="false" [width]="160"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="channel" [width]="130"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="100"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="units" dataType="number" [width]="100"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="140" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef>No sale matches the filters.</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-tool-panel-ui [(open)]="panel" groups pivot />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolPanelDemo {
    readonly plugins = [groupPlugin(), pivotPlugin()];
    readonly rows: Sale[] = createSales(5_000, 17);
    readonly panel = signal<DataGridToolPanelName | null>(typeof window === 'undefined' || window.matchMedia('(min-width: 768px)').matches ? 'columns' : null);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridToolPanelName } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { seededRandom } from '../data/random';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LINES = ['Watches', 'Bands', 'Earbuds', 'Phone cases', 'Controllers', 'Bracelets', 'Earrings', 'Purses', 'T-shirts', 'Gaming sets', 'Chargers', 'Cables'];

interface Revenue {
    id: number;
    line: string;
    [month: string]: number | string;
}

const months = [2023, 2024, 2025, 2026].flatMap((year) => MONTHS.map((month, index) => ({ field: \`m\${year}_\${index + 1}\`, title: \`\${month} \${year}\`, visible: year === 2026 && index < 4 })));

function createRevenue(): Revenue[] {
    const random = seededRandom(31);

    return LINES.map((line, index) => {
        const row: Revenue = { id: index + 1, line };

        for (const month of months) row[month.field] = Math.round(4_000 + random() * 36_000);

        return row;
    });
}

@Component({
    selector: 'data-grid-tool-panel-custom-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="panel.set(panel() === 'columns' ? null : 'columns')">{{ panel() === 'columns' ? 'Close the list of months' : 'Open the list of months' }}</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Revenue by month with a panel of its own">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="line" [width]="150" frozen="start"><p-data-grid-thead-title>Product line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (month of months; track month.field) {
                                <p-data-grid-thead-cell [field]="month.field" dataType="number" [width]="120" [hidden]="!month.visible" [valueFormatter]="money">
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
            <p-data-grid-tool-panel #tp="pDataGridToolPanel" [(open)]="panel" [limit]="12">
                <div class="p-data-grid-tool-panel-rail" data-scope="datagrid" data-part="tool-panel-rail">
                    <button type="button" data-action="toggle" data-panel="columns" [attr.aria-expanded]="tp.isOpen('columns')" [attr.aria-controls]="tp.isOpen('columns') ? tp.bodyId('columns') : null" (click)="tp.toggle('columns')">Months</button>
                </div>
                @if (tp.isOpen('columns')) {
                    <div class="p-data-grid-tool-panel-body" data-scope="datagrid" data-part="tool-panel-body" role="group" aria-label="Months" [id]="tp.bodyId('columns')">
                        <input type="search" placeholder="2025" aria-label="Search columns" [value]="tp.columnQuery()" (input)="tp.setColumnQuery($event)" />
                        <ul class="p-data-grid-tool-panel-list" data-scope="datagrid" data-part="tool-panel-list">
                            @for (column of tp.columns(); track column.field) {
                                <li class="p-data-grid-tool-panel-item" data-scope="datagrid" data-part="tool-panel-item" [attr.data-field]="column.field">
                                    <label class="p-data-grid-tool-panel-item-title" data-scope="datagrid" data-part="tool-panel-item-title">
                                        <input type="checkbox" [checked]="!column.hidden" (change)="tp.setVisible(column.field, $event)" />
                                        <span>{{ column.title }}</span>
                                    </label>
                                    <button type="button" data-action="earlier" [attr.aria-label]="tp.name('toolPanelMoveEarlier', column.title)" [disabled]="!column.movesEarlier" (click)="tp.move(column.field, -1, $event)">
                                        <i class="pi pi-arrow-up" aria-hidden="true"></i>
                                    </button>
                                    <button type="button" data-action="later" [attr.aria-label]="tp.name('toolPanelMoveLater', column.title)" [disabled]="!column.movesLater" (click)="tp.move(column.field, 1, $event)">
                                        <i class="pi pi-arrow-down" aria-hidden="true"></i>
                                    </button>
                                </li>
                            }
                        </ul>
                        <div class="p-data-grid-tool-panel-more" data-scope="datagrid" data-part="tool-panel-more" aria-live="polite">{{ tp.columnsMore() }}</div>
                        <div class="p-data-grid-tool-panel-actions" data-scope="datagrid" data-part="tool-panel-actions">
                            <button type="button" (click)="tp.showAll()">Show all</button>
                            <button type="button" (click)="tp.hideAll()">Hide all</button>
                        </div>
                    </div>
                }
            </p-data-grid-tool-panel>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolPanelCustomDemo {
    readonly rows: Revenue[] = createRevenue();
    readonly months = months;
    readonly panel = signal<DataGridToolPanelName | null>(typeof window === 'undefined' || window.matchMedia('(min-width: 768px)').matches ? 'columns' : null);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(value as number);
}`
    };
}
