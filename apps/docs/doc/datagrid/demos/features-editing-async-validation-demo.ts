import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridCellsRefusedEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';

interface Sku {
    id: number;
    code: string;
    name: string;
}

const NAMES = ['Desk lamp', 'Office chair', 'Notebook', 'Monitor arm', 'Water bottle', 'Backpack', 'Headset', 'Keyboard', 'Mouse pad', 'Webcam'];

@Component({
    selector: 'data-grid-async-validation-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products whose codes a server checks" [validate]="validate" (cellEdit)="onCellEdit($event)" (cellsRefused)="onRefused($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="180" [editable]="true">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3" role="status">{{ refused() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingAsyncValidationDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Sku[]>(NAMES.map((name, i) => ({ id: i + 1, code: `SKU-${1000 + i}`, name })));
    readonly refused = signal('No cell is refused.');

    onRefused(event: DataGridCellsRefusedEvent): void {
        this.refused.set(event.cells.length === 0 ? 'No cell is refused.' : `Refused now: ${event.cells.map((cell) => String(cell.value)).join(', ')}.`);
    }

    readonly validate = (value: unknown, row: unknown, field: string): string | null | Promise<string | null> => {
        if (field !== 'code') return null;

        const code = String(value ?? '').trim();

        if (!/^SKU-\d{4}$/.test(code)) return 'Use SKU- and four digits';

        if (code === (row as Sku).code) return null;

        return this.isTaken(code).then((taken) => (taken ? `${code} is taken` : null));
    };

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    private isTaken(code: string): Promise<boolean> {
        return new Promise((resolve) => setTimeout(() => resolve(this.rows().some((row) => row.code === code)), 600));
    }
}
