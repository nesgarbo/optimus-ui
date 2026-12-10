import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingCustomIndicatorDemo } from '../../demos/features-sorting-custom-indicator-demo';

@Component({
    selector: 'dg-sorting-indicators-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingCustomIndicatorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="indicators-custom-indicators">Custom indicators</h3>
            <p>The sort button draws nothing of its own. What the user sees is the content placed in it: an icon, text, a badge, any Angular template.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-custom-indicator-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="indicators-indicators-for-each-state">Indicators for each state</h3>
            <p><i>p-data-grid-sort-indicator</i> shows its content while the column is in the state named by <i>match</i>: <i>asc</i>, <i>desc</i>, <i>unsorted</i> or <i>always</i> (the default).</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Indicators are <i>aria-hidden</i>, so anything a screen reader user must know belongs in the title. <i>p-data-grid-sort-icons-ui</i> is the same pattern with the up, down and unsorted icons in place. See
                <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>.
            </p>
            <h3 id="indicators-reading-the-state-in-the-template">Reading the state in the template</h3>
            <p>Give the sort part a template reference through <i>exportAs</i> to read its state anywhere in the header cell.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>order()</i> and <i>priority()</i> are signals with the values listed in <a [routerLink]="'/datagrid/sorting'" fragment="multiple" class="doc-link">Multiple columns</a>. <i>pDataGridSortDef</i>, described there, replaces the whole
                button content with one template.
            </p>
            <h3 id="indicators-styling-by-state">Styling by state</h3>
            <p>The sort part has <i>data-sorted</i> or <i>data-unsorted</i> and, while sorted, <i>data-sort-order="asc"</i> or <i>"desc"</i>. Target them in CSS to color a sorted header. The button inside has <i>data-part="sort-button"</i>.</p>
            <h3 id="indicators-details">Details</h3>
        </app-docsectiontext>
    `
})
export class DgSortingIndicatorsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-sort>
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
    <p-data-grid-sort-indicator match="asc"><span class="sort-chip">1-9</span></p-data-grid-sort-indicator>
    <p-data-grid-sort-indicator match="desc"><span class="sort-chip">9-1</span></p-data-grid-sort-indicator>
</p-data-grid-sort>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-sort #sort="pDataGridSort">
    <p-data-grid-thead-title>Stock{{ sort.order() === 1 ? ', low first' : sort.order() === -1 ? ', high first' : '' }}</p-data-grid-thead-title>
</p-data-grid-sort>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-custom-indicator-demo',
    imports: [DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with text sort indicators">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-indicator match="asc">
                                        <span class="sort-chip text-xs font-semibold">A-Z</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="desc">
                                        <span class="sort-chip text-xs font-semibold">Z-A</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="unsorted">
                                        <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                    </p-data-grid-sort-indicator>
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-indicator match="asc">
                                        <span class="sort-chip text-xs font-semibold">1-9</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="desc">
                                        <span class="sort-chip text-xs font-semibold">9-1</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="unsorted">
                                        <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                    </p-data-grid-sort-indicator>
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="165">
                                <p-data-grid-sort #sort="pDataGridSort">
                                    <p-data-grid-thead-title>Stock{{ sort.order() === 1 ? ', low first' : sort.order() === -1 ? ', high first' : '' }}</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomIndicatorDemo {
    readonly rows = createProducts(5000);
}`
    };
}
