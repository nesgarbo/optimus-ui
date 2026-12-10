import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingComparatorSortDemo } from '../../demos/features-sorting-comparator-sort-demo';

@Component({
    selector: 'dg-sorting-comparator-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingComparatorSortDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="comparator-when-the-values-have-their-own-order">When the values have their own order</h3>
            <p>
                Deal stages follow the sales process: Lead, Qualified, Proposal, Negotiation, Won. Sorted as text they come out alphabetical, which tells nobody anything. Give the header cell a <i>comparator</i> that returns a negative number, zero
                or a positive number, like the function of <i>Array.prototype.sort</i>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-comparator-sort-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Write the comparison for ascending order. The grid reverses it for a descending sort.</p>
            <h3 id="comparator-details">Details</h3>
            <ul>
                <li>
                    Empty values never reach it; <a [routerLink]="'/datagrid/sorting'" fragment="null-order" class="doc-link"><i>nullOrder</i></a> places them.
                </li>
                <li>It runs about n log n times per sort, so keep it cheap.</li>
            </ul>
            <h3 id="comparator-api">API</h3>
            <p><i>comparator</i> is a header cell input, listed on <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header cells</a>.</p>
        </app-docsectiontext>
    `
})
export class DgSortingComparatorDoc {
    readonly code1: Code = {
        typescript: `const STAGE_ORDER = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

export class DealsPage {
    readonly byStage = (a: unknown, b: unknown) => STAGE_ORDER.indexOf(a as string) - STAGE_ORDER.indexOf(b as string);
}`
    };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="stage" [comparator]="byStage">
    <p-data-grid-sort><p-data-grid-thead-title>Stage</p-data-grid-thead-title></p-data-grid-sort>
</p-data-grid-thead-cell>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createDeals, type Stage } from '../data/pipeline';

const STAGE_ORDER: readonly Stage[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

@Component({
    selector: 'data-grid-comparator-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Deals sorted by pipeline stage">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="company" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Company</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="stage" [flex]="1" [minWidth]="160" [comparator]="byStage">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Stage</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="amount" dataType="number" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Amount</p-data-grid-thead-title>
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
export class ComparatorSortDemo {
    readonly rows = createDeals(420);
    readonly byStage = (a: unknown, b: unknown) => STAGE_ORDER.indexOf(a as Stage) - STAGE_ORDER.indexOf(b as Stage);
}`
    };
}
