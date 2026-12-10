import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-pivot-options-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="options-plugin-options">Plugin options</h3>
            <p><i>active</i>, <i>rows</i>, <i>columns</i> and <i>values</i> are for a grid made with <i>createDataGrid</i>. With the root, set the pivot inputs instead.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>active</i></td>
                            <td><i>false</i></td>
                            <td>Pivot mode; the root sets it from <i>pivotMode</i></td>
                        </tr>
                        <tr>
                            <td><i>rows</i></td>
                            <td><i>[]</i></td>
                            <td>Row fields; the root sets them from <i>pivotRows</i></td>
                        </tr>
                        <tr>
                            <td><i>columns</i></td>
                            <td><i>[]</i></td>
                            <td>Pivot fields; the root sets them from <i>pivotColumns</i></td>
                        </tr>
                        <tr>
                            <td><i>values</i></td>
                            <td><i>[]</i></td>
                            <td>Value fields and their aggregations; the root sets them from <i>pivotValues</i></td>
                        </tr>
                        <tr>
                            <td><i>aggregations</i></td>
                            <td><i>&#123;&#125;</i></td>
                            <td>Named aggregations, functions of the values of a cell</td>
                        </tr>
                        <tr>
                            <td><i>maxColumns</i></td>
                            <td><i>1000</i></td>
                            <td>Generated columns past which the pivot is refused</td>
                        </tr>
                        <tr>
                            <td><i>grandTotalRow</i></td>
                            <td><i>false</i></td>
                            <td>A total row at the top or the bottom</td>
                        </tr>
                        <tr>
                            <td><i>totalColumns</i></td>
                            <td><i>false</i></td>
                            <td>Total columns before or after the others</td>
                        </tr>
                        <tr>
                            <td><i>subtotalColumns</i></td>
                            <td><i>false</i></td>
                            <td>Subtotal columns before or after the keys they cover</td>
                        </tr>
                        <tr>
                            <td><i>defaultExpandedDepth</i></td>
                            <td><i>0</i></td>
                            <td>Row groups above this level start open; <i>-1</i> opens every level</td>
                        </tr>
                        <tr>
                            <td><i>labels</i></td>
                            <td></td>
                            <td>Texts of the generated headers; the root passes its <i>localeText</i></td>
                        </tr>
                        <tr>
                            <td><i>titleOf</i></td>
                            <td></td>
                            <td>The title of a field in the generated headers; the root passes the titles of the header cells, and a grid without a runtime shows the field names</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="options-plugin-api">Plugin API</h3>
            <p><i>engine.use('pivot')</i> gives the plugin's API, typed as <i>DataGridPivotApi</i>:</p>
            <ul>
                <li>state: <i>isActive</i>, <i>setActive</i>, <i>getModel</i>, <i>setModel</i>, <i>configure</i></li>
                <li>layout: <i>layout()</i>, <i>isGenerated(field)</i>, <i>getError()</i>, <i>aggregationNames()</i>, <i>userColumnState(state)</i></li>
                <li>toggles: <i>toggle</i>, <i>setExpanded</i>, <i>expandAll</i>, <i>collapseAll</i>, <i>getExpandedKeys</i>, <i>setExpandedKeys</i>, <i>describe</i></li>
                <li>values: <i>aggregate</i>, <i>aggregates</i>, <i>aggregatedFields</i>, <i>total</i>, <i>totals</i>, <i>stats</i></li>
            </ul>
            <p>The root's <i>expandAllRows()</i>, <i>collapseAllRows()</i>, <i>toggleRow()</i>, <i>groupInfo()</i>, <i>groupAggregates()</i> and <i>total()</i> answer for the pivot while pivot mode is on.</p>
            <h3 id="options-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="totals" class="doc-link">Totals and subtotals</a></li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="fields" class="doc-link">Rows, columns and values</a></li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="export-limits" class="doc-link">Export and limits</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPivotOptionsDoc {
    readonly code1: Code = { typescript: `readonly plugins = [pivotPlugin({ grandTotalRow: 'bottom', totalColumns: 'after', defaultExpandedDepth: 1, maxColumns: 2000 })];` };
}
