import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLiveDataFlashDemo } from '../../demos-live/features-live-data-flash-demo';

@Component({
    selector: 'dg-live-data-flash-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLiveDataFlashDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>flashPlugin()</i> lights up the cells that a transaction or a followed array changed, then lets them fade: one color for a number that went up, another for down, a third for any other change. Color alone does not show the direction
                to everyone, so show it in the cell too, with a sign or an arrow, or turn on the edge line below.
            </p>
            <h3 id="flash-usage">Usage</h3>
            <p>Press Raise a price, Lower a price or Move to another desk, and untick Flash changed cells to compare.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-flash-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Add <i>flashPlugin()</i> to the root's <i>plugins</i> next to <i>liveDataPlugin()</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="flash-colors-and-duration">Colors and duration</h3>
            <p>
                An up or down flash is a gradient, strongest at the edge the value moved toward, so the direction shows without the color. Set these custom properties on the grid or a parent. In the default themes the text keeps a contrast of 4.5 to
                1 at the peak of the flash; check a custom color the same way.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Custom property</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-flash-up-color</i></td>
                            <td>A number that went up.</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-down-color</i></td>
                            <td>A number that went down.</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-color</i></td>
                            <td>Any other change.</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-duration</i></td>
                            <td>The length of the fade, 700 ms by default.</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-edge</i></td>
                            <td>A line on the top edge of a flash that went up and on the bottom edge of one that went down. Off by default; <i>3px</i> turns it on.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="flash-motion-settings">Motion settings</h3>
            <p>Nothing flashes with <i>motion="off"</i>. When the user prefers reduced motion the mark holds its color for the flash duration and then clears, without a fade.</p>
            <h3 id="flash-details">Details</h3>
            <ul>
                <li>Only cells on screen flash, at most 500 in a frame.</li>
                <li>A cell that changed twice in a frame flashes once, tinted by the direction from its first value to its last.</li>
                <li>While the rows scroll nothing flashes; changes flash again 150 ms after they rest.</li>
            </ul>
            <h3 id="flash-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Live sort and scroll position</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataFlashDoc {
    readonly code1: Code = { typescript: `readonly plugins = [liveDataPlugin(), flashPlugin()];` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Holdings">...</p-data-grid-root>` };
    readonly code3: Code = {
        scss: `p-data-grid-root {
    --p-data-grid-flash-duration: 1200ms;
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FlashDemo {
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
}`
    };
}
