import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { seededRandom } from '../data/random';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LINES = ['Watches', 'Bands', 'Earbuds', 'Phone cases', 'Controllers', 'Bracelets', 'Earrings', 'Purses', 'T-shirts', 'Gaming sets', 'Chargers', 'Cables'];

interface Revenue {
    id: number;
    line: string;
    [month: string]: number | string;
}

const months = [2023, 2024, 2025, 2026].flatMap((year) => MONTHS.map((month, index) => ({ field: `m${year}_${String(index + 1).padStart(2, '0')}`, title: `${month} ${year}`, visible: year === 2026 && index < 6 })));

function createRevenue(): Revenue[] {
    const random = seededRandom(7);

    return LINES.map((line, index) => {
        const row: Revenue = { id: index + 1, line };

        for (const month of months) row[month.field] = Math.round(20000 + random() * 180000);

        return row;
    });
}

@Component({
    selector: 'data-grid-column-toggle-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Monthly revenue by product line">
            <p-data-grid-column-toggle [columns]="chooserColumns" [limit]="10">
                <ng-template
                    pDataGridColumnToggleDef
                    let-shown="shown"
                    let-matched="matched"
                    let-more="more"
                    let-query="query"
                    let-setQuery="setQuery"
                    let-visibleFields="visibleFields"
                    let-isVisible="isVisible"
                    let-toggle="toggle"
                    let-showAll="showAll"
                    let-hideAll="hideAll"
                >
                    <div class="flex flex-col gap-3 mb-3" role="group" aria-label="Choose the months to show">
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <label class="flex items-center gap-2">
                                Find a month
                                <input pInputText type="search" [ngModel]="query" (ngModelChange)="setQuery($event)" />
                            </label>
                            <button pButton type="button" severity="secondary" [outlined]="true" (click)="showAll($event)">Show all</button>
                            <button pButton type="button" severity="secondary" [outlined]="true" (click)="hideAll($event)">Hide all</button>
                            <span role="status" class="ms-auto text-sm text-muted-color">{{ visibleFields.length }} of {{ total }} columns visible, {{ matched }} found</span>
                        </div>
                        <div class="flex flex-wrap gap-x-5 gap-y-2">
                            @for (column of shown; track column.field) {
                                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                            }
                        </div>
                        @if (more) {
                            <p class="m-0 text-sm text-muted-color">{{ more }}. Search to narrow the list.</p>
                        }
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="line" [width]="170" frozen="start"><p-data-grid-thead-title>Product line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (month of months; track month.field) {
                                <p-data-grid-thead-cell [field]="month.field" dataType="number" [width]="130" [hidden]="!month.visible" [valueFormatter]="money">
                                    <p-data-grid-thead-title>{{ month.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesToolbarColumnToggleDemo {
    readonly rows: Revenue[] = createRevenue();
    readonly months = months;
    readonly chooserColumns = months.map((month) => ({ field: month.field, header: month.title }));
    readonly total = months.length;
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(value as number);
}
