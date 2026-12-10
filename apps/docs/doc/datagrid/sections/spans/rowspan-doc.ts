import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-spans-rowspan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A category name written once beside its products reads better than the same name on every row.</p>
            <h3 id="rowspan-merging-rows-by-value">Merging rows by value</h3>
            <p>Set <i>rowSpanField</i> on the root and sort the data by that field. The row template then receives <i>span</i> with <i>start</i>, <i>count</i> and <i>value</i>; write the merged cell in the rows where <i>start</i> is true.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Scroll the demo: the category cell stays under the header while its run is on screen. Change Row heights and the merged cell stays as tall as the rows it covers, without making its first row grow.</p>
            <h3 id="rowspan-flat-grids-only">Flat grids only</h3>
            <p>Merging needs a flat grid. With grouping, tree data or detail panels no cell is merged; for a header per group, use <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">grouping</a>.</p>
            <h3 id="rowspan-details">Details</h3>
            <ul>
                <li>A run that began above the visible rows starts in the first visible row.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSpansRowspanDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" rowSpanField="brand">
    <p-data-grid-tbody>
        <p-data-grid-row *pDataGridRowDef="let item of rows; let row = row">
            @if (row.span.start) {
            <p-data-grid-cell field="brand" [rowSpan]="row.span.count">{{ item.brand }}</p-data-grid-cell>
            } @for (field of grid.renderedColumns(); track $index) { <p-data-grid-cell [field]="field" /> }
        </p-data-grid-row>
    </p-data-grid-tbody>
</p-data-grid-root>`
    };
}
