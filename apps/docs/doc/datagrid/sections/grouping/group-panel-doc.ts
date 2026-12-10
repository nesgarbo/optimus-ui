import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingGroupPanelDemo } from '../../demos/features-grouping-group-panel-demo';

@Component({
    selector: 'dg-grouping-group-panel-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingGroupPanelDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-group-panel-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-panel-add-the-panel">Add the panel</h3>
            <p>
                <i>DataGridGroupPanelUI</i> (<i>p-data-grid-group-panel-ui</i>) from <i>&#64;ui/datagrid</i> draws the levels as chips, each with move out, move in and remove buttons, and a control that adds another column. Put it in the root above
                the table container.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The panel needs <i>groupPlugin()</i>, and the table needs a group row template as in <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Row grouping</a>. Bind <i>[plugins]="plugins"</i> on the root as in that
                page. Every drag has a button or keyboard alternative, each change is announced, and the panel is a named region.
            </p>
            <h3 id="group-panel-what-the-panel-changes">What the panel changes</h3>
            <p>
                The panel changes the levels, so <i>(groupRowsBy)</i> follows it, even when it started unset. <i>root.setGroupBy(fields)</i> and the <i>groupBy</i> signal do the same from code. Header cells can go to the panel without
                <i>reorderableColumns</i>.
            </p>
            <h3 id="group-panel-a-custom-panel">A custom panel</h3>
            <p>Put the controls in <i>p-data-grid-group-panel</i> and bind them through the part, exported as <i>pDataGridGroupPanel</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Keep three attributes so drops and focus work:</p>
            <ul>
                <li><i>data-field</i> on a level</li>
                <li><i>data-action</i> (<i>out</i>, <i>in</i> or <i>remove</i>) on its buttons</li>
                <li><i>data-part="group-panel-add"</i> on the control that adds a level</li>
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
                            <td><i>levels()</i>, <i>choices()</i></td>
                            <td>The levels, outermost first, and the columns that can become one, each <i>&#123; field, title &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>disabled()</i></td>
                            <td>True without <i>groupPlugin()</i> or in pivot mode; the controls should be disabled</td>
                        </tr>
                        <tr>
                            <td><i>moveTo(field, index?)</i>, <i>add(field)</i>, <i>choose(event)</i></td>
                            <td>Make a column the level at <i>index</i>, or the innermost; <i>choose</i> takes a native select's event and resets it</td>
                        </tr>
                        <tr>
                            <td><i>move(field, delta)</i>, <i>remove(field)</i></td>
                            <td>Move a level one place out (-1) or in (1), or take it away</td>
                        </tr>
                        <tr>
                            <td><i>start(event, field)</i>, <i>end()</i>, <i>dragged()</i></td>
                            <td>The drag events of a level and the level dragged; the host handles <i>dragover</i>, <i>dragleave</i> and <i>drop</i></td>
                        </tr>
                        <tr>
                            <td><i>dropTarget()</i></td>
                            <td>A header cell or a level is over the panel</td>
                        </tr>
                        <tr>
                            <td><i>name(label, title)</i>, <i>labels()</i></td>
                            <td>Accessible names of the controls, such as "Move Region out", and the texts of the grid</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="group-panel-details">Details</h3>
            <ul>
                <li>Without <i>groupPlugin()</i> the panel shows the levels, changes nothing and says once in the console which plugin it needs.</li>
                <li>In pivot mode its controls are disabled.</li>
                <li>A header let go over the header row still moves the column when <i>reorderableColumns</i> is on.</li>
                <li>Without the three attributes, a drop lands at the end and focus is lost after removing a level.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingGroupPanelDoc {
    readonly code1: Code = {
        typescript: `readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
readonly by = signal<readonly string[]>(['category']);`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products" [(groupRowsBy)]="by">
    <p-data-grid-group-panel-ui />
    <p-data-grid-table-container>...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-group-panel #gp="pDataGridGroupPanel">
    @for (level of gp.levels(); track level.field; let first = $first) {
    <span [attr.data-field]="level.field" draggable="true" (dragstart)="gp.start($event, level.field)" (dragend)="gp.end()">
        {{ level.title }}
        <button type="button" data-action="out" [disabled]="gp.disabled() || first" [attr.aria-label]="gp.name('groupMoveOut', level.title)" (click)="gp.move(level.field, -1)">Out</button>
        <button type="button" data-action="remove" [disabled]="gp.disabled()" [attr.aria-label]="gp.name('groupRemove', level.title)" (click)="gp.remove(level.field)">Remove</button>
    </span>
    }
    <select data-part="group-panel-add" [attr.aria-label]="gp.labels().groupPanelAdd" [disabled]="gp.disabled()" (change)="gp.choose($event)">
        <option value="">Add a column</option>
        @for (choice of gp.choices(); track choice.field) {
        <option [value]="choice.field">{{ choice.title }}</option>
        }
    </select>
</p-data-grid-group-panel>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnReorderPlugin, DataGridGroupLabelUI, DataGridGroupPanelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-group-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridGroupPanelUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a group panel" [reorderableColumns]="true" [(groupRowsBy)]="by">
            <p-data-grid-group-panel-ui />
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="status mt-3">Grouped by: {{ by().length ? by().join(', ') : 'none' }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupPanelDemo {
    readonly plugins = [columnReorderPlugin(), groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows = createProducts(10_000);
    readonly by = signal<readonly string[]>(['category']);
    readonly columns = [
        { field: 'name', title: 'Name', width: 240, flex: 2, dataType: undefined },
        { field: 'category', title: 'Category', width: 140, flex: undefined, dataType: undefined },
        { field: 'brand', title: 'Brand', width: 140, flex: undefined, dataType: undefined },
        { field: 'status', title: 'Status', width: 140, flex: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 120, flex: 1, dataType: 'number' as const }
    ];
}`
    };
}
