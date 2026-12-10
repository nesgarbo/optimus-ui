import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsFreezeDemo } from '../../demos/features-columns-freeze-demo';

@Component({
    selector: 'dg-columns-frozen-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsFreezeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Freeze the columns that identify a row, such as a code or a name, so a reader keeps seeing which row they are on while scrolling sideways.</p>
            <h3 id="frozen-freezing-a-column">Freezing a column</h3>
            <p><i>frozen</i> on a header cell freezes its column to the <i>start</i> or the <i>end</i> edge. <i>setColumnFrozen(field, 'start' | 'end' | false)</i> on the root changes it later.</p>
            <p>Press Start or End next to a column in the demo to freeze it, and press it again to release it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-freeze-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="frozen-which-edge">Which edge</h3>
            <p><i>frozen="start"</i> and <i>frozen="end"</i> name the edges by writing direction, so they flip in a right to left grid. Prefer them unless a column must stay on one physical side.</p>
            <p>Declare frozen columns first in the header row, so the order users see is the order a screen reader reads.</p>
            <h3 id="frozen-with-other-column-features">With other column features</h3>
            <ul>
                <li><strong>Reorder.</strong> Dragging a header across the frozen boundary freezes or unfreezes the column; see <a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a>.</li>
                <li><strong>Resize.</strong> In <i>fit</i> mode the next column of the same frozen group gives or takes the difference; see <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a>.</li>
                <li><strong>Column groups.</strong> A group split by a frozen boundary shows one segment per run; see <a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a>.</li>
                <li><strong>Layout.</strong> The frozen edge is saved with the layout; see <a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a>.</li>
            </ul>
            <h3 id="frozen-details">Details</h3>
            <ul>
                <li>Frozen is set by the header cell. A body cell with its own <i>frozen</i> changes nothing.</li>
                <li>Ctrl or Cmd with Shift and an arrow freezes or unfreezes a column at the edge of a zone.</li>
                <li>Frozen columns take room on a narrow screen. Give a column <i>hideBelow</i> to drop it there; see <a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a>.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Frozen column details</a>.</li>
            </ul>
            <h3 id="frozen-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>frozen</i></td>
                            <td>Header cell</td>
                            <td><i>start</i> or <i>end</i>; <i>false</i> lets the column scroll again</td>
                        </tr>
                        <tr>
                            <td><i>dragToPin</i></td>
                            <td>Root input</td>
                            <td><i>true</i> by default; <i>false</i> keeps every drag inside its zone</td>
                        </tr>
                        <tr>
                            <td><i>setColumnFrozen()</i></td>
                            <td>Root</td>
                            <td><i>(field, 'start' | 'end' | false)</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="frozen-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen Rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsFrozenDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="code" [width]="130" frozen="start" />
<p-data-grid-thead-cell field="name" [width]="220" />
...
<p-data-grid-thead-cell field="status" [width]="140" frozen="end" />`
    };
    readonly code2: Code = { html: `<button type="button" (click)="grid.setColumnFrozen('name', 'start')">Freeze Name</button>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridColumnId, type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-freeze-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex flex-wrap gap-x-6 gap-y-2 mb-3">
            @for (column of columns; track column.field) {
                <span class="column flex items-center gap-1">
                    <span class="w-20">{{ column.title }}</span>
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        [outlined]="frozenOf(column.field) !== 'start'"
                        [attr.aria-pressed]="frozenOf(column.field) === 'start'"
                        (click)="grid.setColumnFrozen(column.field, frozenOf(column.field) === 'start' ? false : 'start')"
                    >
                        Start
                    </button>
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        [outlined]="frozenOf(column.field) !== 'end'"
                        [attr.aria-pressed]="frozenOf(column.field) === 'end'"
                        (click)="grid.setColumnFrozen(column.field, frozenOf(column.field) === 'end' ? false : 'end')"
                    >
                        End
                    </button>
                </span>
            }
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with frozen columns" selectionMode="multiple" selectionUnit="range" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [frozen]="column.frozen">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FreezeDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);
    readonly columns: readonly { field: DataGridColumnId<Product>; title: string; width: number; frozen: 'start' | 'end' | undefined; dataType: 'number' | undefined }[] = [
        { field: 'code', title: 'Code', width: 130, frozen: 'start' as const, dataType: undefined },
        { field: 'name', title: 'Name', width: 220, frozen: undefined, dataType: undefined },
        { field: 'category', title: 'Category', width: 180, frozen: undefined, dataType: undefined },
        { field: 'brand', title: 'Brand', width: 180, frozen: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 160, frozen: undefined, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: 160, frozen: undefined, dataType: 'number' as const },
        { field: 'warehouse', title: 'Warehouse', width: 180, frozen: undefined, dataType: undefined },
        { field: 'status', title: 'Status', width: 140, frozen: 'end' as const, dataType: undefined }
    ];

    frozenOf(field: string): false | 'start' | 'end' | undefined {
        return this.state()?.find((item) => item.field === field)?.frozen ?? this.columns.find((column) => column.field === field)?.frozen ?? false;
    }
}`
    };
}
