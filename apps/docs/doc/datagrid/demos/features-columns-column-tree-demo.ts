import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnVisibilityPlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Sales {
    id: number;
    region: string;
    q1: number;
    q2: number;
    h1: number;
    q3: number;
    q4: number;
    h2: number;
    total: number;
}

const REGIONS = ['North', 'South', 'East', 'West', 'Central', 'Coast', 'Mountain', 'Islands'];

@Component({
    selector: 'data-grid-column-tree-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="first()" [attr.aria-pressed]="!first()" (click)="first.set(!first())">Fold the first half</button>
            <button pButton type="button" severity="secondary" [outlined]="second()" [attr.aria-pressed]="!second()" (click)="second.set(!second())">Fold the second half</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Sales by quarter">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell>Region</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="7" [collapsible]="true" [(expanded)]="year">2026</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell aria-label="Region" />
                            <p-data-grid-column-group-cell [colSpan]="3" [collapsible]="true" [(expanded)]="first" groupShow="open">First half</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3" [collapsible]="true" [(expanded)]="second" groupShow="open">Second half</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell>Year</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [flex]="2" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            @for (column of quarters; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" dataType="number" [flex]="1" [minWidth]="90" [groupShow]="column.show">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                            <p-data-grid-thead-cell field="total" dataType="number" [flex]="1" [minWidth]="110" groupShow="closed">
                                <p-data-grid-thead-title>Total</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="region" />
                            @for (column of quarters; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                            <p-data-grid-cell field="total" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsColumnTreeDemo {
    readonly plugins = [columnVisibilityPlugin()];
    readonly year = signal(true);
    readonly first = signal(true);
    readonly second = signal(true);
    readonly quarters = [
        { field: 'q1' as const, title: 'Q1', show: 'open' as const },
        { field: 'q2' as const, title: 'Q2', show: 'open' as const },
        { field: 'h1' as const, title: 'H1', show: 'closed' as const },
        { field: 'q3' as const, title: 'Q3', show: 'open' as const },
        { field: 'q4' as const, title: 'Q4', show: 'open' as const },
        { field: 'h2' as const, title: 'H2', show: 'closed' as const }
    ];
    readonly rows: Sales[] = REGIONS.map((region, i) => {
        const [q1, q2, q3, q4] = [0, 1, 2, 3].map((quarter) => 120 + ((i * 37 + quarter * 53) % 90));

        return { id: i + 1, region, q1, q2, h1: q1 + q2, q3, q4, h2: q3 + q4, total: q1 + q2 + q3 + q4 };
    });
}
