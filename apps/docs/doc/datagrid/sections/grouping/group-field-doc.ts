import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingGroupFieldDemo } from '../../demos/features-grouping-group-field-demo';

@Component({
    selector: 'dg-grouping-group-field-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingGroupFieldDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>groupRowsBy</i> without <i>groupPlugin()</i> shows a group value once per run of equal rows, the way <i>groupRowsBy</i> does in PrimeNG Table. It adds no group rows and nothing opens or closes. For groups users can open, use
                <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">row grouping</a>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-group-field-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-field-usage">Usage</h3>
            <p>Set <i>[groupRowsBy]</i> on the root to the field, sort by the same field, and read <i>groupMeta</i> in the row template.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>groupMeta</i> describes the run of neighboring rows that share the value:</p>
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
                            <td><i>isGroupStart</i></td>
                            <td>The row is the first of its run</td>
                        </tr>
                        <tr>
                            <td><i>isGroupEnd</i></td>
                            <td>The row is the last of its run</td>
                        </tr>
                        <tr>
                            <td><i>groupValue</i></td>
                            <td>The value shared by the run</td>
                        </tr>
                        <tr>
                            <td><i>groupCount</i></td>
                            <td>The number of rows in the run</td>
                        </tr>
                        <tr>
                            <td><i>groupIndex</i></td>
                            <td>The place of the run in the view, from 0</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Print the value inside an element, here a <i>span</i>; a cell whose only content is an <i>&#64;if</i> that renders nothing shows the field's value instead.</p>
            <h3 id="group-field-with-the-group-plugin">With the group plugin</h3>
            <p>Add <i>groupPlugin()</i> to the plugins and the same <i>groupRowsBy</i> adds group rows that users can open and close. See <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">row grouping</a>.</p>
            <h3 id="group-field-details">Details</h3>
            <ul>
                <li>A run breaks when a sort puts other rows between equal values, so prefer row grouping when users can sort by other columns.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingGroupFieldDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" [groupRowsBy]="['team']" [sort]="[{ field: 'team', order: 1 }]">
    ...
    <p-data-grid-row *pDataGridRowDef="let item of rows; let row = row">
        <p-data-grid-cell field="team"><span>@if (row.groupMeta?.isGroupStart) { {{ row.groupMeta.groupValue }} ({{ row.groupMeta.groupCount }}) }</span></p-data-grid-cell>
    </p-data-grid-row>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-group-field-demo',
    imports: [DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a brand shown once for each run" [groupRowsBy]="['brand']" [sort]="[{ field: 'brand', order: 1 }]">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="brand" [width]="180">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows; let row = row">
                            <p-data-grid-cell field="brand">
                                <span>
                                    @if (row.groupMeta?.isGroupStart) {
                                        {{ row.groupMeta.groupValue }} ({{ row.groupMeta.groupCount }})
                                    }
                                </span>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupFieldDemo {
    readonly rows = createProducts(300);
}`
    };
}
