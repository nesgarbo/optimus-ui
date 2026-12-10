import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesCustomPartsCustomGroupPanelDemo } from '../../demos/features-custom-parts-custom-group-panel-demo';

@Component({
    selector: 'dg-customization-custom-parts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesCustomPartsCustomGroupPanelDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A custom part is a component that sits inside one of the grid's parts and reads that part's state. Use it when the stock parts do not draw what is needed and CSS or pass-through cannot reach it, such as a custom sort arrow, a progress
                bar in a cell or a pager that is a select. This is level 4 of <a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a>.
            </p>
            <h3 id="custom-parts-context-tokens">Context tokens</h3>
            <p>
                Place a component inside a part and inject the part's token. Every part provides a token for the state and the actions of its element. A token is an <i>InjectionToken</i>, so <i>inject()</i> finds the nearest part above the component,
                and the component reads signals.
            </p>
            <p>This one shows the direction of a sort. It sits inside <i>p-data-grid-sort</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Where a part draws a control of its own, such as the checkbox of <i>p-data-grid-selection</i> or the toggle button of <i>p-data-grid-row-toggle</i>, put the component in the part's <i>Def</i> template to replace the control.</p>
            <p>Press Pick on a few rows, type in the name filter, and open the mini column menu in a header.</p>
            <h3 id="custom-parts-a-component-in-a-cell">A component in a cell</h3>
            <p><i>injectDataGridCell()</i> gives the cell as signals that follow the row it shows now, even while the user scrolls.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>These are the members of the cell:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>What it is</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>field()</i></td>
                            <td>The field of the cell</td>
                        </tr>
                        <tr>
                            <td><i>key()</i></td>
                            <td>The key of the row the cell shows now</td>
                        </tr>
                        <tr>
                            <td><i>index()</i></td>
                            <td>The position of that row in the view</td>
                        </tr>
                        <tr>
                            <td><i>item()</i></td>
                            <td>The row object; undefined for a columnar source without row objects</td>
                        </tr>
                        <tr>
                            <td><i>value()</i></td>
                            <td>The value of the cell, through the column's <i>valueGetter</i></td>
                        </tr>
                        <tr>
                            <td><i>formatted()</i></td>
                            <td>The text the grid shows, copies and exports for the cell, through the column's <i>format</i> or <i>valueFormatter</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A template reads the same values without a component: <i>&lt;ng-template pDataGridCellTemplate let-formatted="formatted" let-value="value"&gt;</i> inside <i>p-data-grid-cell</i> receives <i>value</i>, <i>formatted</i>, <i>item</i>,
                <i>index</i> and <i>field</i>. See <a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a>.
            </p>
            <h3 id="custom-parts-the-tokens">The tokens</h3>
            <p>Find the part that holds the component, and read the members listed for its token.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Provided by</th>
                            <th>Members</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DATA_GRID_CONTEXT</i></td>
                            <td><i>p-data-grid-root</i></td>
                            <td>
                                <i>engine</i>, <i>data</i>, <i>dataKey</i>, <i>density</i>, <i>setDensity</i>, <i>resolvedRowHeight</i>, <i>resolvedLocaleText</i>, <i>resolvedLocale</i>, <i>ariaLabel</i>, <i>selectionMode</i>, <i>structured</i>, and
                                the signals the parts read
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_THEAD_CELL_CONTEXT</i></td>
                            <td><i>p-data-grid-thead-cell</i></td>
                            <td><i>field</i>, <i>column</i>, <i>setFrozen(edge)</i>, <i>setHidden(hidden)</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_GROUP_CELL_CONTEXT</i></td>
                            <td><i>p-data-grid-column-group-cell</i></td>
                            <td><i>fields</i>, the columns the group spans, hidden ones included</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_SORT_CONTEXT</i></td>
                            <td><i>p-data-grid-sort</i></td>
                            <td><i>order</i> (1, -1 or 0), <i>priority</i> (1 based in a multi sort, else null), <i>toggle(event?)</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_FILTER_CONTEXT</i></td>
                            <td><i>p-data-grid-filter</i></td>
                            <td>
                                <i>value</i>, <i>matchMode</i>, <i>matchModes</i>, <i>matchModeOptions</i>, <i>operator</i>, <i>constraints</i>, <i>valueType</i>, <i>isActive</i>, <i>canAddConstraint</i>, <i>canRemoveConstraint</i>, <i>set</i>,
                                <i>setMatchMode</i>, <i>setOperator</i>, <i>setConstraint</i>, <i>setConstraintMatchMode</i>, <i>addConstraint</i>, <i>removeConstraint</i>, <i>apply</i>, <i>discard</i>, <i>clear</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_SELECTION_CONTEXT</i></td>
                            <td><i>p-data-grid-selection</i></td>
                            <td><i>isHeader</i>, <i>isSelected</i>, <i>isAllSelected</i>, <i>isSomeSelected</i>, <i>disabled</i>, <i>toggle(event?)</i>, <i>toggleAll(event?)</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_CONTEXT</i></td>
                            <td><i>p-data-grid-row</i> and group and detail rows</td>
                            <td><i>index</i>, <i>key</i>, <i>item</i>, <i>version</i>, <i>editing</i>, <i>initEdit(field?)</i>, <i>saveEdit()</i>, <i>cancelEdit()</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_CELL_CONTEXT</i></td>
                            <td><i>p-data-grid-cell</i></td>
                            <td><i>field</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_GROUP_ROW_CONTEXT</i></td>
                            <td><i>p-data-grid-group-row</i></td>
                            <td><i>index</i>, <i>key</i>, <i>group</i>, <i>count</i>, <i>expanded</i>, <i>depth</i>, <i>aggregates</i>, <i>valueText</i>, <i>countText</i>, <i>toggle()</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_TOGGLE_CONTEXT</i></td>
                            <td><i>p-data-grid-row-toggle</i></td>
                            <td><i>expanded</i> (null when the row cannot open), <i>level</i>, <i>toggle()</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_EDITOR_CONTEXT</i></td>
                            <td><i>p-data-grid-row-editor</i></td>
                            <td><i>editing</i>, <i>init(event?)</i>, <i>save(event?)</i>, <i>cancel(event?)</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_CELL_EDITOR_CONTEXT</i></td>
                            <td><i>p-data-grid-cell-editor</i></td>
                            <td><i>editing</i>, <i>value</i> (the draft while editing), <i>formatted</i>, <i>error</i>, <i>checking</i>, <i>errorId</i>, <i>set(value)</i>, <i>commit(event?)</i>, <i>cancel(event?)</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_PAGINATION_CONTEXT</i></td>
                            <td><i>p-data-grid-pagination</i></td>
                            <td>
                                <i>page</i>, <i>pageCount</i>, <i>rows</i>, <i>totalRecords</i>, <i>first</i>, <i>canPrev</i>, <i>canNext</i>, <i>rowsPerPageOptions</i>, <i>setPage</i>, <i>setRows</i>, <i>next</i>, <i>prev</i>, <i>goFirst</i>,
                                <i>goLast</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_STATUS_BAR_CONTEXT</i></td>
                            <td><i>p-data-grid-status-bar</i></td>
                            <td>
                                <i>rowCount</i>, <i>totalRecords</i>, <i>filtered</i>, <i>selectedRows</i>, <i>selectedCells</i>, <i>count</i>, <i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i>, <i>page</i>, <i>pageCount</i>, <i>first</i>, <i>rows</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_MENU_CONTEXT</i></td>
                            <td><i>p-data-grid-column-menu</i></td>
                            <td>
                                <i>field</i>, <i>title</i>, <i>column</i>, <i>sortOrder</i>, <i>sortable</i>, <i>frozen</i>, <i>hidden</i>, <i>grouped</i>, <i>canGroup</i>, <i>canReset</i>, <i>sortAsc</i>, <i>sortDesc</i>, <i>clearSort</i>,
                                <i>freezeStart</i>, <i>freezeEnd</i>, <i>unfreeze</i>, <i>hide</i>, <i>groupBy</i>, <i>ungroup</i>, <i>canMoveEarlier</i>, <i>canMoveLater</i>, <i>canResize</i>, <i>moveEarlier</i>, <i>moveLater</i>, <i>widen</i>,
                                <i>narrow</i>, <i>autosize</i>, <i>reset</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_TOGGLE_CONTEXT</i></td>
                            <td><i>p-data-grid-column-toggle</i></td>
                            <td><i>columns</i>, <i>visibleFields</i>, <i>isVisible(field)</i>, <i>toggle(event, field)</i>, <i>showAll</i>, <i>hideAll</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_TOOLBAR_CONTEXT</i></td>
                            <td><i>p-data-grid-toolbar</i></td>
                            <td>the column toggle members, plus <i>globalFilter</i>, <i>setGlobalFilter</i>, <i>density</i>, <i>setDensity</i>, <i>rowCount</i>, <i>selectedRows</i>, <i>exportCSV</i>, <i>exportXLSX</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_PIVOT_PANEL_CONTEXT</i></td>
                            <td><i>p-data-grid-pivot-panel</i></td>
                            <td>
                                <i>id</i>, <i>labels</i>, <i>landmark</i>, <i>zones</i>, <i>active</i>, <i>fields</i>, <i>rows</i>, <i>columns</i>, <i>values</i>, <i>aggregations</i>, <i>placements</i>, <i>aggregationOptions</i>, <i>dragged</i>,
                                <i>dropZone</i>, <i>setActive</i>, <i>toggle</i>, <i>moveTo</i>, <i>place</i>, <i>move</i>, <i>remove</i>, <i>setAggregation</i>, <i>aggregate</i>, <i>list</i>, <i>zoneTitle</i>, <i>name</i>, <i>aggregationName</i>,
                                <i>start</i>, <i>end</i>, <i>over</i>, <i>leave</i>, <i>drop</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_GROUP_PANEL_CONTEXT</i></td>
                            <td><i>p-data-grid-group-panel</i></td>
                            <td>
                                <i>labels</i>, <i>landmark</i>, <i>levels</i>, <i>choices</i>, <i>disabled</i>, <i>dropTarget</i>, <i>dragged</i>, <i>moveTo</i>, <i>add</i>, <i>choose</i>, <i>move</i>, <i>remove</i>, <i>name</i>, <i>start</i>,
                                <i>end</i>, <i>over</i>, <i>leave</i>, <i>drop</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_PLUGINS</i></td>
                            <td><i>provideDataGridPlugins</i></td>
                            <td>The factory that makes the plugin list; see <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>All members that hold a value are signals, so a component with <i>OnPush</i> change detection updates when they change. Members that do something are plain methods with stable references.</p>
            <h3 id="custom-parts-label-helpers">Label helpers</h3>
            <p>The helpers build the grid's texts from its labels, in the user's language. Pass them <i>resolvedLocaleText()</i> and <i>resolvedLocale()</i> from <i>DATA_GRID_CONTEXT</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Helper</th>
                            <th>Label it reads</th>
                            <th>With the default labels</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>describeSelection(labels, count, locale?)</i></td>
                            <td><i>selectedCount</i>, <i>selectedNone</i> for 0</td>
                            <td>"3 selected", "Selection cleared"</td>
                        </tr>
                        <tr>
                            <td><i>describeRowsOfTotal(labels, count, total, filtered, locale?)</i></td>
                            <td><i>rowCountOfTotal</i> when filtered, otherwise <i>rowCount</i></td>
                            <td>"12 of 120 rows", "120 rows"</td>
                        </tr>
                        <tr>
                            <td><i>describePage(labels, &#123; page, pageCount, first, rows, totalRecords &#125;, locale?)</i></td>
                            <td><i>pageReport</i></td>
                            <td>"11 to 20 of 120"</td>
                        </tr>
                        <tr>
                            <td><i>describeStatistic(labels, name, value, locale?)</i></td>
                            <td><i>statusCount</i>, <i>statusSum</i>, <i>statusAverage</i>, <i>statusMin</i> or <i>statusMax</i></td>
                            <td>"Sum 1,250.5"</td>
                        </tr>
                        <tr>
                            <td><i>describeExportReady(labels, file, count, locale?)</i></td>
                            <td><i>exportReady</i></td>
                            <td>"products.csv is ready, 120 rows"</td>
                        </tr>
                        <tr>
                            <td><i>describeUndoConflict(labels, count, locale?)</i></td>
                            <td><i>undoConflict</i></td>
                            <td>"1 cell was left as it is, it changed since"</td>
                        </tr>
                        <tr>
                            <td><i>describeMatchMode(labels, mode)</i></td>
                            <td><i>matchModes</i></td>
                            <td>"Contains" for <i>contains</i></td>
                        </tr>
                        <tr>
                            <td><i>describeFilterMenu(labels, column, active?)</i></td>
                            <td><i>filterMenu</i>, <i>filterMenuActive</i> when <i>active</i></td>
                            <td>"Filter Price", "Filter Price, filtered"</td>
                        </tr>
                        <tr>
                            <td><i>describeFilterRule(labels, template, index, locale?)</i></td>
                            <td>the template passed, such as <i>'Rule &#123;index&#125; value'</i></td>
                            <td>"Rule 2 value" for index 1</td>
                        </tr>
                        <tr>
                            <td><i>describeFilterBuilderItem(labels, template, path, locale?)</i></td>
                            <td>the template passed, such as <i>filterBuilderCondition</i></td>
                            <td>"Condition 1.2" for path <i>[0, 1]</i></td>
                        </tr>
                        <tr>
                            <td><i>describeLandmark(labels, label, grid?)</i></td>
                            <td><i>landmarkFor</i> when the grid has a name</td>
                            <td>"Grid tools, Products"</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Indexes are counted from 0 and said from 1. A text that only shows goes in the template. A text that reports what the user did goes through <i>announce(message)</i>.</p>
            <h3 id="custom-parts-a-custom-group-panel">A custom group panel</h3>
            <p>
                A component inside <i>p-data-grid-group-panel</i> that injects <i>DATA_GRID_GROUP_PANEL_CONTEXT</i> draws the panel its own way. The demo lists the levels as chips with a remove button and offers every other column as a button that
                adds it.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-custom-group-panel-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="custom-parts-rules-for-a-custom-part">Rules for a custom part</h3>
            <ul>
                <li><strong>Read, then render.</strong> Read the signals in the template, not the DOM while the user scrolls.</li>
                <li><strong>Keep the tokens inside a part.</strong> A token is provided only below the part, and outside it <i>inject()</i> throws. Use <i>&#123; optional: true &#125;</i> for a component that may sit outside.</li>
                <li>
                    <strong>Use <i>DATA_GRID_CONTEXT</i> sparingly.</strong> Rely on the members the tables list; those that begin with <i>ɵ</i> are internal.
                </li>
                <li><strong>Say what was done.</strong> <i>announce(message)</i> says a message through the live region. <i>titleOf(field)</i> gives a column's title for a message such as "Price hidden".</li>
                <li><strong>Sort through the root.</strong> A custom menu calls <i>sortColumn(field, order, event)</i> with order <i>1</i>, <i>-1</i> or <i>0</i>.</li>
                <li><strong>Give the focus back.</strong> A menu or panel opened from a header cell calls <i>focusDataGridHeader(trigger)</i> when it closes.</li>
                <li><strong>Name what is drawn.</strong> A control in a cell needs an accessible name and <i>tabindex="-1"</i>.</li>
                <li><strong>Mind the cost.</strong> For a plain value use <i>p-data-grid-cell</i> with no children, or a <i>valueFormatter</i>.</li>
            </ul>
            <h3 id="custom-parts-details">Details</h3>
            <ul>
                <li><i>injectDataGrid()</i> and <i>injectDataGridCell()</i> work only inside <i>p-data-grid-root</i>; outside it they say where they belong, in place of Angular's missing provider error.</li>
                <li>A value copied in a constructor or in <i>ngOnInit</i> is the value of the row the cell showed first.</li>
                <li>Announce moves and hides made in code, because a screen reader user does not see them.</li>
                <li>Token details, focus and cost are under <a [routerLink]="'/datagrid/reference'" fragment="customization" class="doc-link">Custom parts details</a>.</li>
            </ul>
            <h3 id="custom-parts-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a></li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a></li>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationCustomPartsDoc {
    readonly code1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DATA_GRID_SORT_CONTEXT } from '@primeui/angular-datagrid';

@Component({
    selector: 'app-sort-arrow',
    template: \`<span aria-hidden="true">{{ sort.order() === 1 ? 'up' : sort.order() === -1 ? 'down' : 'none' }}</span>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SortArrow {
    readonly sort = inject(DATA_GRID_SORT_CONTEXT);
}`
    };
    readonly code2: Code = {
        html: `<p-data-grid-sort>
    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
    <app-sort-arrow />
</p-data-grid-sort>`
    };
    readonly code3: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { injectDataGridCell } from '@primeui/angular-datagrid';

interface Product {
    id: number;
    stock: number;
}

@Component({
    selector: 'app-stock-level',
    template: \`{{ cell.formatted() }}
        @if (low()) {
            <span class="low">low</span>
        }\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StockLevel {
    readonly cell = injectDataGridCell<Product>();
    readonly low = computed(() => this.cell.item().stock < 5);
}`
    };
    readonly code4: Code = { html: `<p-data-grid-cell field="stock"><app-stock-level /></p-data-grid-cell>` };
    readonly code5: Code = {
        typescript: `import { Component, computed, inject, input } from '@angular/core';
import { DATA_GRID_CONTEXT, describeSelection } from '@primeui/angular-datagrid';

@Component({
    selector: 'app-selection-count',
    template: \`<span>{{ text() }}</span>\`
})
export class SelectionCount {
    private readonly ctx = inject(DATA_GRID_CONTEXT);
    readonly count = input(0);
    readonly text = computed(() => describeSelection(this.ctx.resolvedLocaleText(), this.count(), this.ctx.resolvedLocale()));
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DATA_GRID_GROUP_PANEL_CONTEXT, DataGridParts, DataGridRowToggleIconsUI, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'app-group-levels',
    imports: [],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-2 p-2">
            <span class="text-muted-color">Grouped by</span>
            @for (level of panel.levels(); track level.field) {
                <span class="inline-flex items-center gap-1 pl-3 pr-1 border border-surface rounded-full">
                    {{ level.title }}
                    <button type="button" class="cursor-pointer" [attr.aria-label]="panel.name('groupRemove', level.title)" [disabled]="panel.disabled()" (click)="panel.remove(level.field)"><i class="pi pi-times" aria-hidden="true"></i></button>
                </span>
            } @empty {
                <span class="text-muted-color">nothing yet</span>
            }
            @for (choice of panel.choices(); track choice.field) {
                <button type="button" class="px-3 border border-surface rounded-full cursor-pointer" [disabled]="panel.disabled()" (click)="panel.add(choice.field)">Group by {{ choice.title }}</button>
            }
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class GroupLevels {
    readonly panel = inject(DATA_GRID_GROUP_PANEL_CONTEXT);
}

@Component({
    selector: 'data-grid-custom-group-panel-demo',
    imports: [DataGridParts, DataGridRowToggleIconsUI, GroupLevels],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a group panel built from its context" [(groupRowsBy)]="by">
            <p-data-grid-group-panel>
                <app-group-levels />
            </p-data-grid-group-panel>
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef let-group="group" let-count="count">
                            <p-data-grid-group-row>
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                {{ group.value }} ({{ count }})
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomGroupPanelDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows: Product[] = createProducts(200);
    readonly by = signal<readonly string[]>(['category']);
}`
    };
}
