import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

const FIELDS = ['name', 'city', 'note'];

@Component({
    selector: 'data-grid-autosize-columns-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="grid().autosizeColumns()">Fit all columns</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid().autosizeColumns(['name', 'city'])">Fit name and city</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="reset()">Reset widths</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with narrow columns" columnResizeMode="expand" autosizeOnData>
            <p-data-grid-table-container [style.height.px]="260">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (field of fields; track field) {
                                <p-data-grid-thead-cell [field]="field" [width]="90">
                                    <p-data-grid-thead-title>{{ title(field) }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of fields; track field) {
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
export class DgFeaturesColumnsAutosizeColumnsDemo {
    readonly fields = FIELDS;
    readonly rows = [
        { id: 1, name: 'Harbor Trading Company', city: 'Rotterdam', note: 'Pays on delivery' },
        { id: 2, name: 'Maple Retail', city: 'Saint-Étienne-du-Rouvray', note: 'Asks for an itemised invoice every month' },
        { id: 3, name: 'Larch Foods', city: 'Oslo', note: 'Cold chain' },
        { id: 4, name: 'Cedar Toys International', city: 'Lima', note: 'Seasonal' }
    ];
    readonly grid = viewChild.required(DataGridRoot);

    title(field: string): string {
        return field[0].toUpperCase() + field.slice(1);
    }

    reset(): void {
        for (const field of FIELDS) this.grid().setColumnWidth(field, 90);
    }
}
