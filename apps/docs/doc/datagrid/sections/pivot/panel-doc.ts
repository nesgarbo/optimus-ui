import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPivotPivotPanelDemo } from '../../demos/features-pivot-pivot-panel-demo';
import { DgFeaturesPivotPivotCustomPanelDemo } from '../../demos/features-pivot-pivot-custom-panel-demo';

@Component({
    selector: 'dg-pivot-panel-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesPivotPivotPanelDemo, DgFeaturesPivotPivotCustomPanelDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Let users build the pivot themselves: a switch for pivot mode and lists of rows, columns and values, with every field of the data to move between them.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pivot-panel-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="panel-add-the-panel">Add the panel</h3>
            <p>
                <i>DataGridPivotPanelUI</i> (<i>p-data-grid-pivot-panel-ui</i>) from <i>&#64;ui/datagrid</i> draws the switch and the fields as cards. Put it in the root above the table container. In the demo, set Channel to Columns, then change
                Revenue from Sum to Average.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Users place a field with its select or by dragging, reorder with the up and down buttons, remove it, and pick a value's aggregation. A numeric field in the values sums, and any other counts. Every drag has a keyboard alternative, and
                each move is announced. The panel writes only the root's pivot models, so the page can save the result.
            </p>
            <h3 id="panel-a-custom-panel">A custom panel</h3>
            <p>Put the controls in <i>p-data-grid-pivot-panel</i> and bind them through the part, exported as <i>pDataGridPivotPanel</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Keep these attributes so focus and drops work:</p>
            <ul>
                <li><i>data-zone</i> on a list</li>
                <li><i>data-field</i> on a field</li>
                <li><i>data-action</i> (<i>up</i>, <i>down</i>, <i>remove</i>) on its buttons</li>
                <li><i>data-part="pivot-placement"</i> on its placement control</li>
            </ul>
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
                            <td><i>active()</i>, <i>setActive(active)</i>, <i>toggle(event)</i></td>
                            <td>Pivot mode, and turning it on or off</td>
                        </tr>
                        <tr>
                            <td><i>fields()</i>, <i>rows()</i>, <i>columns()</i>, <i>values()</i></td>
                            <td>Every field, and the fields of each list, as <i>&#123; field, title, zone, index, aggregation &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>zones</i>, <i>list(zone)</i>, <i>zoneTitle(zone)</i></td>
                            <td>The four lists, the fields of one, and its title</td>
                        </tr>
                        <tr>
                            <td><i>placements()</i>, <i>aggregations()</i>, <i>aggregationOptions()</i></td>
                            <td>The choices of a placement control and of an aggregation select</td>
                        </tr>
                        <tr>
                            <td><i>moveTo(field, zone, index?)</i>, <i>place(field, zone or event)</i></td>
                            <td>Put a field in a list, or out of it with null</td>
                        </tr>
                        <tr>
                            <td><i>move(field, delta)</i>, <i>remove(field)</i></td>
                            <td>Move a field one place in its list, or take it out</td>
                        </tr>
                        <tr>
                            <td><i>setAggregation(field, name)</i>, <i>aggregate(field, event)</i></td>
                            <td>Set the aggregation of a value</td>
                        </tr>
                        <tr>
                            <td><i>start(event, field)</i>, <i>over(event, zone)</i>, <i>leave(event, zone)</i></td>
                            <td>The drag events of a field and of a list</td>
                        </tr>
                        <tr>
                            <td><i>drop(event, zone)</i>, <i>end()</i>, <i>dragged()</i>, <i>dropZone()</i></td>
                            <td>The drop of a list, the end of a drag, and the current drag</td>
                        </tr>
                        <tr>
                            <td><i>name(label, title)</i>, <i>aggregationName(name)</i>, <i>labels()</i>, <i>id</i></td>
                            <td>Accessible names, texts and an id for building control ids</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>pivotAggregations()</i> on the root lists the aggregations a value can take.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pivot-custom-panel-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="panel-the-pivot-header">The pivot header</h3>
            <p>
                Every pivot needs a <i>p-data-grid-pivot-header</i> in the head, after the row of the declared header cells. It draws a header row for each pivot field and a row of generated header cells, each with a sort part, and nothing while
                pivot mode is off.
            </p>
            <p>A <i>pDataGridPivotHeaderCellDef</i> template replaces the content of each generated header cell. It receives the <i>column</i> (field, kind, pivot <i>keys</i>, value and <i>def</i>) and the <i>title</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>resizable</i>, or <i>resizableColumns</i> on the root, adds a resizer and needs <i>columnResizePlugin()</i>.</p>
            <h3 id="panel-details">Details</h3>
            <ul>
                <li>Generated columns are read only and cannot be reordered. Edit the data outside pivot mode, or set new data.</li>
                <li>The panel's host is a region named by <i>pivotPanel</i> and the grid's name.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPivotPanelDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="sales" dataKey="id" ariaLabel="Sales" [(pivotMode)]="pivot" [(pivotRows)]="pivotRows" [(pivotColumns)]="pivotColumns" [(pivotValues)]="pivotValues">
    <p-data-grid-pivot-panel-ui />
    <p-data-grid-table-container [style.height.px]="420">...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-pivot-panel #pp="pDataGridPivotPanel">
    @for (zone of pp.zones; track zone) {
    <div role="group" [attr.data-zone]="zone" [attr.aria-label]="pp.zoneTitle(zone)" (dragover)="pp.over($event, zone)" (dragleave)="pp.leave($event, zone)" (drop)="pp.drop($event, zone)">
        @for (item of pp.list(zone); track item.field) {
        <span [attr.data-field]="item.field" draggable="true" (dragstart)="pp.start($event, item.field)" (dragend)="pp.end()">
            {{ item.title }}
            <button type="button" data-action="remove" [attr.aria-label]="pp.name('pivotRemove', item.title)" (click)="pp.remove(item.field)"><svg data-p-icon="times" aria-hidden="true"></svg></button>
        </span>
        }
    </div>
    }
</p-data-grid-pivot-panel>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-pivot-header [resizable]="true">
    <ng-template pDataGridPivotHeaderCellDef let-title="title">
        <p-data-grid-sort><p-data-grid-thead-title>{{ title }}</p-data-grid-thead-title></p-data-grid-sort>
    </ng-template>
</p-data-grid-pivot-header>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, DataGridPivotPanelUI, type DataGridPivotValue, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';

@Component({
    selector: 'data-grid-pivot-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridPivotPanelUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Revenue and units pivot built in a panel"
            [(pivotMode)]="pivot"
            [(pivotRows)]="pivotRows"
            [(pivotColumns)]="pivotColumns"
            [(pivotValues)]="pivotValues"
        >
            <p-data-grid-pivot-panel-ui />
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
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
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PivotPanelDemo {
    readonly plugins = [pivotPlugin()];
    readonly rows: Sale[] = createSales(5_000, 17);
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(['region']);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['quarter']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>([{ field: 'revenue', aggregation: 'sum' }]);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DATA_GRID_PIVOT_PANEL_CONTEXT, DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createSales, type Sale } from '../data/sales';

const count = (n: number, noun: string) => \`\${n} \${noun}\${n === 1 ? '' : 's'}\`;

@Component({
    selector: 'data-grid-pivot-summary',
    standalone: true,
    template: \`<span>{{ text() }}</span>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class PivotSummary {
    private readonly panel = inject(DATA_GRID_PIVOT_PANEL_CONTEXT);
    readonly text = computed(() => \`\${count(this.panel.rows().length, 'row field')}, \${count(this.panel.columns().length, 'pivot field')}, \${count(this.panel.values().length, 'value')}\`);
}

@Component({
    selector: 'data-grid-pivot-custom-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, PivotSummary, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Units by channel and category" [(pivotMode)]="pivot" [(pivotRows)]="pivotRows" [(pivotColumns)]="pivotColumns" [(pivotValues)]="pivotValues">
            <p-data-grid-pivot-panel #pp="pDataGridPivotPanel">
                <div class="flex items-center gap-3">
                    <button pButton type="button" severity="secondary" size="small" [outlined]="!pp.active()" [attr.aria-pressed]="pp.active()" (click)="pp.setActive(!pp.active())">Pivot mode</button>
                    <data-grid-pivot-summary />
                </div>
                <ul class="flex flex-wrap gap-2 m-0 p-0 list-none">
                    @for (item of pp.fields(); track item.field) {
                        <li class="inline-flex flex-wrap items-center gap-1 pl-3 pr-1 border border-surface rounded-full" [attr.data-zone]="item.zone">
                            <span class="mr-1">{{ item.title }}</span>
                            @if (item.zone) {
                                <span class="text-muted-color">{{ pp.zoneTitle(item.zone) }}</span>
                                <button pButton type="button" [text]="true" [rounded]="true" severity="secondary" size="small" [iconOnly]="true" [attr.aria-label]="'Remove ' + item.title" (click)="pp.remove(item.field)">
                                    <i class="pi pi-times" aria-hidden="true"></i>
                                </button>
                            } @else {
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to rows'" (click)="pp.moveTo(item.field, 'rows')">Rows</button>
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to columns'" (click)="pp.moveTo(item.field, 'columns')">Columns</button>
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to values'" (click)="pp.moveTo(item.field, 'values')">Values</button>
                            }
                        </li>
                    }
                </ul>
            </p-data-grid-pivot-panel>
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="channel" [width]="130"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="units" dataType="number" [width]="100"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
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
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PivotCustomPanelDemo {
    readonly plugins = [pivotPlugin()];
    readonly rows: Sale[] = createSales(5_000, 13);
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(['channel']);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['category']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>([{ field: 'units', aggregation: 'sum' }]);
}`
    };
}
