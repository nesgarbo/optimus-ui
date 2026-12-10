import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-columns-columns-as-data-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="columns-as-data-when-to-use-it">When to use it</h3>
            <p>Declare columns with header cells first. A header cell per column is a component per column, which is most of the first render at ten thousand columns.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>The grid has</th>
                            <th>Write the columns as</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A few to a few hundred columns</td>
                            <td>Header cells</td>
                        </tr>
                        <tr>
                            <td>Columns that come from a schema or a server response</td>
                            <td>A <i>map</i> over the list into header cells</td>
                        </tr>
                        <tr>
                            <td>Thousands of columns, such as a column per day or a cube</td>
                            <td><i>columns</i> on the root and a header loop</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>For the <i>map</i>, see <a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a>.</p>
            <h3 id="columns-as-data-usage">Usage</h3>
            <p>
                <i>columns</i> takes the definitions in order. Each one has a <i>field</i> and whatever a header cell would set: <i>header</i> as the title, <i>width</i>, <i>dataType</i>, <i>frozen</i>, <i>sortable</i>, <i>valueGetter</i> and the
                rest. <i>headerColumns()</i> on the root returns the fields to draw as a signal, and the header row loops over it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A header cell of a field in <i>columns</i> draws that column and defines nothing. Its width, type and frozen edge come from the definition, and the cell content stays free, so a sort button, filter or menu goes inside it. Track the
                cells by <i>$index</i>, not by field, so cells are reused as the grid scrolls sideways.
            </p>
            <h3 id="columns-as-data-changing-the-list">Changing the list</h3>
            <p>Pass a new array to change the columns. Keep the array stable between renders, as a field of the component.</p>
            <h3 id="columns-as-data-details">Details</h3>
            <ul>
                <li>Header cells written beside the loop, such as a selection column, keep defining their own columns, before or after the data columns as they are written.</li>
            </ul>
            <h3 id="columns-as-data-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columns</i></td>
                            <td>Root input</td>
                            <td><i>DataGridColumnDef[]</i>; one definition per column</td>
                        </tr>
                        <tr>
                            <td><i>headerColumns()</i></td>
                            <td>Root</td>
                            <td>The fields to draw, as a signal, for the header loop</td>
                        </tr>
                        <tr>
                            <td><i>isDataColumn()</i></td>
                            <td>Root</td>
                            <td><i>(field)</i> says whether a field is one of the data columns</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="columns-as-data-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Scrolling Thousands of Columns</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">Million Rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsColumnsAsDataDoc {
    readonly code1: Code = {
        typescript: `readonly columns: DataGridColumnDef<Reading>[] = Array.from({ length: 16_384 }, (_, day) => ({ field: \`day\${day}\`, header: \`Day \${day}\`, width: 90, dataType: 'number' }));
readonly titles = new Map(this.columns.map((column) => [column.field, column.header ?? column.field]));`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="readings" dataKey="id" [columns]="columns" ariaLabel="Readings by day">
    <p-data-grid-table-container [style.height.px]="400">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    @for (field of grid.headerColumns(); track $index) {
                    <p-data-grid-thead-cell [field]="field">
                        <p-data-grid-sort><p-data-grid-thead-title>{{ titles.get(field) }}</p-data-grid-thead-title></p-data-grid-sort>
                    </p-data-grid-thead-cell>
                    }
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef>
                    @for (field of grid.renderedColumns(); track $index) {
                    <p-data-grid-cell [field]="field" />
                    }
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
}
