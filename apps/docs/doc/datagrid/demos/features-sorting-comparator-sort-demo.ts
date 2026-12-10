import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createDeals, type Stage } from '../data/pipeline';

const STAGE_ORDER: readonly Stage[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

@Component({
    selector: 'data-grid-comparator-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSortingComparatorSortDemo {
    readonly rows = createDeals(420);
    readonly byStage = (a: unknown, b: unknown) => STAGE_ORDER.indexOf(a as Stage) - STAGE_ORDER.indexOf(b as Stage);
}
