import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRoot, flashPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';

interface Holding {
    id: number;
    symbol: string;
    desk: string;
    last: number;
}

const DESKS = ['Rates', 'Credit', 'Equities', 'FX', 'Macro'];

@Component({
    selector: 'data-grid-flash-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" (click)="move(1)">Raise a price</button>
            <button pButton severity="contrast" type="button" (click)="move(-1)">Lower a price</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="reassign()">Move to another desk</button>
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="motion() === 'auto'" (ngModelChange)="motion.set($event ? 'auto' : 'off')" /> Flash changed cells</label>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Holdings with flashing changes" [motion]="motion()">
            <p-data-grid-table-container [style.height.px]="290">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="symbol" [width]="140"><p-data-grid-thead-title>Symbol</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="desk" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Desk</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="last" dataType="number" [width]="130" [valueFormatter]="price"><p-data-grid-thead-title>Last</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="symbol" />
                            <p-data-grid-cell field="desk" />
                            <p-data-grid-cell field="last" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesLiveDataFlashDemo {
    readonly plugins = [liveDataPlugin(), flashPlugin()];
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private current: Holding[] = ['KTRX', 'MIDL', 'BRFX', 'NOVA', 'ZLUM', 'PYRO'].map((symbol, index) => ({ id: index + 1, symbol, desk: DESKS[index % DESKS.length], last: 100 + index * 12.5 }));
    private turn = 0;

    readonly rows: Holding[] = [...this.current];
    readonly motion = signal<'auto' | 'off'>('auto');
    readonly price = (value: unknown) => (value as number).toFixed(2);

    move(direction: 1 | -1): void {
        this.change((holding) => ({ ...holding, last: Math.round((holding.last + direction * 1.25) * 100) / 100 }));
    }

    reassign(): void {
        this.change((holding) => ({ ...holding, desk: DESKS[(DESKS.indexOf(holding.desk) + 1) % DESKS.length] }));
    }

    private change(next: (holding: Holding) => Holding): void {
        const index = this.turn++ % this.current.length;
        const updated = next(this.current[index]);

        this.current = this.current.map((holding, position) => (position === index ? updated : holding));
        this.grid().applyTransaction({ update: [updated] });
    }
}
