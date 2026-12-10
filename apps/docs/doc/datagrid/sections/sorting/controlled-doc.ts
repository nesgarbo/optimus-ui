import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingControlledSortDemo } from '../../demos/features-sorting-controlled-sort-demo';

@Component({
    selector: 'dg-sorting-controlled-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingControlledSortDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="controlled-controlling-the-sort">Controlling the sort</h3>
            <p>Bind the sort to a signal when the page needs to know it, save it in a view, or set it from outside a header: a toolbar preset, a link, a saved report.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-controlled-sort-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>sort</i> is an array of <i>&#123; field, order &#125;</i>, the first entry being the primary column. <i>order</i> is <i>1</i> for ascending and <i>-1</i> for descending. Bind it two ways and the sort goes both directions: setting
                it sorts the grid, and a click on a header writes it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A one-way <i>[sort]</i> gives the grid a starting sort and leaves the rest to it. An empty array shows the source order.</p>
            <h3 id="controlled-reacting-to-a-click">Reacting to a click</h3>
            <p><i>(sortEvent)</i> fires with an event <i>&#123; originalEvent, field, order, multiSortMeta &#125;</i>. <i>field</i> and <i>order</i> describe the column that changed. Use it to log, ask a server for sorted data, or save a view.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="controlled-sorting-from-custom-controls">Sorting from custom controls</h3>
            <p>
                Set the model, as the demo's buttons do. Or call <i>sortColumn(field, order)</i> or <i>toggleSort(field, event?)</i> on the root, with <i>0</i> to take the column out of the sort. It does what a click does. Or place a sort part with a
                <i>field</i> anywhere inside the root, and use <i>pDataGridSort</i> on a custom button to keep its markup.
            </p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="controlled-saving-and-restoring">Saving and restoring</h3>
            <p>
                <i>stateKey</i> with <i>statePlugin()</i> saves the sort and restores it when the grid is created. <i>getState()</i> and <i>applyState()</i> do the same as data. See
                <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>.
            </p>
            <h3 id="controlled-details">Details</h3>
            <ul>
                <li><i>sortEvent</i> is emitted for what the user did. Writing the model in code does not emit it.</li>
                <li><i>multiSortMeta</i> holds the whole sort for a modified click, and is <i>undefined</i> for a plain one.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingControlledDoc {
    readonly code1: Code = { typescript: `readonly sort = signal<readonly DataGridSortMeta[]>([{ field: 'price', order: 1 }]);` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders" [(sort)]="sort"> </p-data-grid-root>` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders" (sortEvent)="onSort($event)"> </p-data-grid-root>` };
    readonly code4: Code = {
        typescript: `export class OrdersPage {
    onSort(event: DataGridSortEvent) {
        console.log(event.field, event.order);
    }
}`
    };
    readonly code5: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders" #grid>
    <p-data-grid-toolbar ariaLabel="Sort">
        <button type="button" pDataGridSort field="total" #sort="pDataGridSort">Total {{ sort.order() === 1 ? 'ascending' : sort.order() === -1 ? 'descending' : '' }}</button>
    </p-data-grid-toolbar>
    ...
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, type DataGridSortMeta } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-controlled-sort-demo',
    imports: [DataGridParts, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="controls flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="sort.set([{ field: 'price', order: -1 }])">Most expensive first</button>
            <button
                pButton
                type="button"
                severity="secondary"
                [outlined]="true"
                (click)="
                    sort.set([
                        { field: 'category', order: 1 },
                        { field: 'name', order: 1 }
                    ])
                "
            >
                Category, then name
            </button>
            <button pButton type="button" severity="secondary" [text]="true" (click)="sort.set([])">Clear</button>
            <span>{{ summary() }}</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a sort controlled by the page" [(sort)]="sort">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ControlledSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 170, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined }
    ];
    readonly sort = signal<readonly DataGridSortMeta[]>([{ field: 'price', order: 1 }]);
    readonly summary = computed(() =>
        this.sort().length
            ? this.sort()
                  .map((meta) => \`\${this.columns.find((column) => column.field === meta.field)?.title ?? meta.field} \${meta.order === 1 ? 'ascending' : 'descending'}\`)
                  .join(', then ')
            : 'Not sorted'
    );
}`
    };
}
