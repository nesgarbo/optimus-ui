import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerSelectionDemo } from '../../demos-live/features-server-side-server-selection-demo';

@Component({
    selector: 'dg-server-side-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideServerSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A server grid holds only a few blocks. This page covers what select all means, how an edit reaches the server and comes back, and what an export reads.</p>
            <h3 id="with-features-selection">Selection</h3>
            <p>
                With <i>selectionMode="multiple"</i>, select all sets <i>&#123; all: true &#125;</i> without loading any rows. Every request carries the selection, so the server can act on rows the grid did not load. Tick some rows, then the header
                checkbox, then untick one.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-selection-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With select all, <i>selection</i> is <i>&#123; all: true, keys &#125;</i> and <i>keys</i> holds the rows deselected. Otherwise <i>keys</i> holds the rows selected. A bulk action reads <i>selection.all</i> first. See
                <a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">Selection value</a>.
            </p>
            <h3 id="with-features-editing">Editing</h3>
            <p><i>(cellEdit)</i> is emitted for an edit, and the grid does not write the loaded row. Send the change to the server, then put the saved row in place with <i>applyTransaction(&#123; update: [row] &#125;)</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>saved</i> is an array of whole rows as the server now has them. Added and removed rows use the same call (<a [routerLink]="'/datagrid/server-side'" fragment="transactions" class="doc-link">Changes from the server</a>). The edit
                options are on <a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a>.
            </p>
            <h3 id="with-features-export">Export</h3>
            <p><i>exportCSV</i>, <i>exportXLSX</i> and <i>exportHTML</i> with the <i>view</i> or <i>all</i> scope read every row through <i>getRows</i>, beyond the loaded blocks. They need <i>exportPlugin()</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Past <i>exportLimit</i> rows, 1,000,000 by default, <i>exportRequest</i> is emitted instead so the server can export from the sort and filters the grid held. See
                <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a>.
            </p>
            <h3 id="with-features-details">Details</h3>
            <ul>
                <li>Exporting the <i>view</i> scope of a grouped grid, or any scope of a tree, throws. <i>flat: true</i> writes a grouped grid flat.</li>
                <li>The <i>selection</i> scope fetches unloaded keys through <i>getRows</i> and skips a key the server no longer has.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideWithFeaturesDoc {
    readonly code1: Code = { typescript: `readonly plugins = [serverPlugin()];` };
    readonly code2: Code = { html: `<p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" selectionMode="multiple" [(selection)]="selection" ariaLabel="Orders">...</p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `@Component({ selector: 'app-orders' })
export class Orders {
    private readonly grid = viewChild.required(DataGridRoot);

    async onCellEdit(event: DataGridCellEditEvent): Promise<void> {
        const response = await fetch('/api/orders', { method: 'PATCH', body: JSON.stringify(event.changes) });
        const saved = await response.json();

        this.grid().applyTransaction({ update: saved });
    }
}`
    };
    readonly code4: Code = {
        typescript: `@Component({ selector: 'app-orders' })
export class Orders {
    private readonly grid = viewChild.required(DataGridRoot);

    async download(): Promise<void> {
        await this.grid().exportCSV({ scope: 'view', fileName: 'orders' });
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-selection-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="stats mt-0 mb-3" role="status">{{ selection().all ? 'All rows are selected except ' + selection().keys.size + '.' : selection().keys.size + (selection().keys.size === 1 ? ' row' : ' rows') + ' selected.' }}</p>
        <p-data-grid-root dataMode="server" [dataSource]="server.dataSource" dataKey="id" [plugins]="plugins" ariaLabel="Products on a server with a checkbox per row" selectionMode="multiple" [(selection)]="selection" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="160"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="130" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of server.dataSource">
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerSelectionDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<Product>(createProducts(20_000));
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}`
    };
}
