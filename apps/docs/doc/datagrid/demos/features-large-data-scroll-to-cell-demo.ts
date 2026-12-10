import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

const COLUMNS = Array.from({ length: 12 }, (_, index) => `c${index + 1}`);
const ROWS = Array.from({ length: 20_000 }, (_, index) => ({ id: index + 1, ...Object.fromEntries(COLUMNS.map((field, column) => [field, `R${index + 1} C${column + 1}`])) }));

@Component({
    selector: 'data-grid-scroll-to-cell-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(14999, 'c11', 'center')">Row 15,000, column 11, centered</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(19999, 'c12', 'end')">Last cell, at the end</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(0, 'c1', 'start')">First cell</button>
        </div>
        <p class="m-0 mb-3" role="status">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Twenty thousand rows and twelve columns">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (field of columns; track field; let index = $index) {
                                <p-data-grid-thead-cell [field]="field" [width]="150">
                                    <p-data-grid-thead-title>Column {{ index + 1 }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            @for (field of columns; track field) {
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
export class DgFeaturesLargeDataScrollToCellDemo {
    readonly columns = COLUMNS;
    readonly rows = ROWS;
    readonly grid = viewChild.required(DataGridRoot);
    readonly status = signal('Pick a button: the grid scrolls both ways and says which cell it reached.');

    async go(target: number, field: string, align: 'start' | 'center' | 'end' | 'nearest'): Promise<void> {
        const cell = await this.grid().scrollToCell(target, field, { align, focus: true });

        this.status.set(cell ? `Reached "${cell.textContent?.trim()}" with align ${align}; the cell has the focus.` : 'That cell is not in the grid.');
    }
}
