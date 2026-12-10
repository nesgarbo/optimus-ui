import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-pivot-fields-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Choose which fields run down the side (rows), which run across the top (columns), and which numbers each cell adds up (values).</p>
            <h3 id="fields-usage">Usage</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This reads as: for each region and the country inside it, show the summed revenue and the average units, for every year (newest first) and every quarter in it. The
                <a [routerLink]="'/datagrid/pivot'" fragment="totals" class="doc-link">totals demo</a> runs a pivot of this shape.
            </p>
            <h3 id="fields-rows">Rows</h3>
            <p>
                The rows are the groups of the row fields, outermost first, sorted by value. With no row field the pivot is one row, the total. The groups open and close as in
                <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">grouping</a>; <i>pivotPlugin(&#123; defaultExpandedDepth: 1 &#125;)</i> opens the first level, and <i>-1</i> every level.
            </p>
            <h3 id="fields-columns">Columns</h3>
            <p>
                A column is made for each combination of the pivot fields' values that occurs in the rows: a column per quarter, or per year and quarter pair. List a field as <i>&#123; field: 'year', order: -1 &#125;</i> for descending, or give its
                header cell a <i>comparator</i>. A missing value makes a column named <i>(Blank)</i>. Whole numbers such as years show without digit grouping; a <i>format</i> on the header cell overrides that.
            </p>
            <p>Each pivot field adds a header row above the columns, and several values add a row of value names.</p>
            <h3 id="fields-values">Values</h3>
            <p>A value cell aggregates the rows of its group that hold its combination of pivot values.</p>
            <ul>
                <li><i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i> and <i>count</i></li>
                <li><i>first</i> and <i>last</i>, in sort order</li>
                <li>a function of the values</li>
                <li>a name registered with <i>pivotPlugin(&#123; aggregations &#125;)</i>, which the panel offers too</li>
            </ul>
            <p>The source header cell lends its <i>valueFormatter</i> to the value columns, except for counts and for non-numeric sums. A custom aggregation can be registered like this:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A function also gets <i>context.valuesOf(field)</i>, as in <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a>.</p>
            <h3 id="fields-names-of-value-columns">Names of value columns</h3>
            <p>
                Widths, sort and column state are kept by the names of the generated columns. A value is named by its field and aggregation joined by a colon, such as <i>revenue:sum</i>, and a function by its place in <i>pivotValues</i>. Give a value
                an <i>id</i> to keep its columns' names when values are reordered or the aggregation changes.
            </p>
            <h3 id="fields-details">Details</h3>
            <ul>
                <li>A client pivot shows a blank cell where every value is empty, while a group footer shows 0.</li>
                <li>A cell with no values is empty, and the min and max of dates are dates.</li>
                <li>If two values share an id, only the first makes columns.</li>
                <li>A function aggregation runs when its cell is shown.</li>
            </ul>
            <h3 id="fields-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a></li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="totals" class="doc-link">Totals and subtotals</a></li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="options" class="doc-link">Options and API</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPivotFieldsDoc {
    readonly code1: Code = {
        typescript: `readonly pivotRows = signal<readonly string[]>(['region', 'country']);
readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>([{ field: 'year', order: -1 }, 'quarter']);
readonly pivotValues = signal<readonly DataGridPivotValue[]>([
    { id: 'revenue', field: 'revenue', aggregation: 'sum' },
    { field: 'units', aggregation: 'avg' }
]);`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="sales" dataKey="id" [plugins]="plugins" ariaLabel="Sales" [pivotMode]="true" [pivotRows]="pivotRows()" [pivotColumns]="pivotColumns()" [pivotValues]="pivotValues()">...</p-data-grid-root>`
    };
    readonly code3: Code = {
        typescript: `const median = (values: readonly unknown[]) => {
    const numbers = values.filter((value): value is number => typeof value === 'number').sort((a, b) => a - b);

    return numbers.length === 0 ? undefined : numbers[Math.floor(numbers.length / 2)];
};

export const plugins = [pivotPlugin({ aggregations: { median } })];`
    };
}
