import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridToolPanelName } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { seededRandom } from '../data/random';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LINES = ['Watches', 'Bands', 'Earbuds', 'Phone cases', 'Controllers', 'Bracelets', 'Earrings', 'Purses', 'T-shirts', 'Gaming sets', 'Chargers', 'Cables'];

interface Revenue {
    id: number;
    line: string;
    [month: string]: number | string;
}

const months = [2023, 2024, 2025, 2026].flatMap((year) => MONTHS.map((month, index) => ({ field: `m${year}_${index + 1}`, title: `${month} ${year}`, visible: year === 2026 && index < 4 })));

function createRevenue(): Revenue[] {
    const random = seededRandom(31);

    return LINES.map((line, index) => {
        const row: Revenue = { id: index + 1, line };

        for (const month of months) row[month.field] = Math.round(4_000 + random() * 36_000);

        return row;
    });
}

@Component({
    selector: 'data-grid-tool-panel-custom-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="panel.set(panel() === 'columns' ? null : 'columns')">{{ panel() === 'columns' ? 'Close the list of months' : 'Open the list of months' }}</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Revenue by month with a panel of its own">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="line" [width]="150" frozen="start"><p-data-grid-thead-title>Product line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (month of months; track month.field) {
                                <p-data-grid-thead-cell [field]="month.field" dataType="number" [width]="120" [hidden]="!month.visible" [valueFormatter]="money">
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
            <p-data-grid-tool-panel #tp="pDataGridToolPanel" [(open)]="panel" [limit]="12">
                <div class="p-data-grid-tool-panel-rail" data-scope="datagrid" data-part="tool-panel-rail">
                    <button type="button" data-action="toggle" data-panel="columns" [attr.aria-expanded]="tp.isOpen('columns')" [attr.aria-controls]="tp.isOpen('columns') ? tp.bodyId('columns') : null" (click)="tp.toggle('columns')">Months</button>
                </div>
                @if (tp.isOpen('columns')) {
                    <div class="p-data-grid-tool-panel-body" data-scope="datagrid" data-part="tool-panel-body" role="group" aria-label="Months" [id]="tp.bodyId('columns')">
                        <input type="search" placeholder="2025" aria-label="Search columns" [value]="tp.columnQuery()" (input)="tp.setColumnQuery($event)" />
                        <ul class="p-data-grid-tool-panel-list" data-scope="datagrid" data-part="tool-panel-list">
                            @for (column of tp.columns(); track column.field) {
                                <li class="p-data-grid-tool-panel-item" data-scope="datagrid" data-part="tool-panel-item" [attr.data-field]="column.field">
                                    <label class="p-data-grid-tool-panel-item-title" data-scope="datagrid" data-part="tool-panel-item-title">
                                        <input type="checkbox" [checked]="!column.hidden" (change)="tp.setVisible(column.field, $event)" />
                                        <span>{{ column.title }}</span>
                                    </label>
                                    <button type="button" data-action="earlier" [attr.aria-label]="tp.name('toolPanelMoveEarlier', column.title)" [disabled]="!column.movesEarlier" (click)="tp.move(column.field, -1, $event)">
                                        <i class="pi pi-arrow-up" aria-hidden="true"></i>
                                    </button>
                                    <button type="button" data-action="later" [attr.aria-label]="tp.name('toolPanelMoveLater', column.title)" [disabled]="!column.movesLater" (click)="tp.move(column.field, 1, $event)">
                                        <i class="pi pi-arrow-down" aria-hidden="true"></i>
                                    </button>
                                </li>
                            }
                        </ul>
                        <div class="p-data-grid-tool-panel-more" data-scope="datagrid" data-part="tool-panel-more" aria-live="polite">{{ tp.columnsMore() }}</div>
                        <div class="p-data-grid-tool-panel-actions" data-scope="datagrid" data-part="tool-panel-actions">
                            <button type="button" (click)="tp.showAll()">Show all</button>
                            <button type="button" (click)="tp.hideAll()">Hide all</button>
                        </div>
                    </div>
                }
            </p-data-grid-tool-panel>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesToolbarToolPanelCustomDemo {
    readonly rows: Revenue[] = createRevenue();
    readonly months = months;
    readonly panel = signal<DataGridToolPanelName | null>(typeof window === 'undefined' || window.matchMedia('(min-width: 768px)').matches ? 'columns' : null);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(value as number);
}
