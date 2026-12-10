import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsRowContextMenuDemo } from '../../demos/features-rows-row-context-menu-demo';
import { DgFeaturesRowsRowContextMenuPluginsDemo } from '../../demos/features-rows-row-context-menu-plugins-demo';
import { DgFeaturesRowsRowContextMenuOwnItemsDemo } from '../../demos/features-rows-row-context-menu-own-items-demo';
import { DgFeaturesRowsRowContextMenuDefaultItemsDemo } from '../../demos/features-rows-row-context-menu-default-items-demo';

@Component({
    selector: 'dg-rows-context-menu-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowsRowContextMenuDemo, DgFeaturesRowsRowContextMenuPluginsDemo, DgFeaturesRowsRowContextMenuOwnItemsDemo, DgFeaturesRowsRowContextMenuDefaultItemsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Open a menu for the cell under the pointer, on a right click or the context menu key, in place of the browser's menu.</p>
            <h3 id="context-menu-usage">Usage</h3>
            <p>Right click a cell and choose Duplicate row. Or focus a cell, press the context menu key or Shift+F10, and press Escape to close.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-context-menu-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Put <i>p-data-grid-context-menu</i> anywhere inside <i>p-data-grid-root</i> and draw the items in a <i>pDataGridContextMenuDef</i> template, which receives the cell it opened on: <i>item</i>, <i>key</i>, <i>index</i>, <i>field</i>,
                <i>value</i>, <i>text</i> and <i>close()</i>. Holding Shift brings back the browser's menu.
            </p>
            <h3 id="context-menu-items-from-plugins">Items from plugins</h3>
            <p>Plugins add their own items after the custom ones. Fill down and Fill right do what Ctrl+D and Ctrl+R do, and Select range to here does what a Shift click does. Select a few cells, right click one and try them.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-context-menu-plugins-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                To draw <i>contributions</i> by hand, set <i>contributed="none"</i> so the items do not show twice. To keep the items and change only their markup, give the part a <i>pDataGridContextMenuContributionDef</i> template; call
                <i>item.run(event)</i> on click. Each item has <i>id</i>, <i>label</i>, <i>icon</i>, <i>disabled</i>, <i>pressed</i> and <i>run(event)</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-row-context-menu-own-items-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="context-menu-default-items">Default items</h3>
            <p>Set <i>defaultItems</i> on the part for the commands people expect, without writing an item.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-row-context-menu-default-items-demo />
        </div>
        <app-code [code]="demo3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The items are Copy, Copy with headers, Cut, Paste, Insert row above, Insert row below, Delete row, Undo, Redo, Pin row to top, Pin row to bottom (Unpin row for a pinned row) and Hide column.</p>
            <p>An item that does not apply is drawn disabled, so the menu keeps its shape. Each one needs a plugin:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th>Needs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Copy, Copy with headers</td>
                            <td>A selection</td>
                        </tr>
                        <tr>
                            <td>Cut, Paste</td>
                            <td><i>editingPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Insert row above, Insert row below</td>
                            <td><i>rowCommandsPlugin()</i> and <i>newRow</i></td>
                        </tr>
                        <tr>
                            <td>Delete row</td>
                            <td><i>rowCommandsPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Undo, Redo</td>
                            <td><i>historyPlugin()</i> or a shared <i>history</i></td>
                        </tr>
                        <tr>
                            <td>Pin row to top, Pin row to bottom, Unpin row</td>
                            <td><i>frozenPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Hide column</td>
                            <td>none</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="context-menu-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>The first item takes focus, the arrows, Home and End move between items and skip disabled ones, and Escape closes the menu and returns focus to the cell. Items are <i>role="menuitem"</i>.</p>
            <h3 id="context-menu-details">Details</h3>
            <ul>
                <li>The row the menu opened on carries <i>data-context-menu</i>, so a stylesheet can mark it.</li>
                <li>A header cell keeps the browser's menu.</li>
                <li>A right click also emits <i>rowContextMenu</i> on the root; see <a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">Row events</a>.</li>
                <li>Cut and Paste run like the keyboard, with validation, <i>cellEdit</i> and one undo step.</li>
                <li>Item texts come from <i>localeText</i>; see <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.</li>
            </ul>
            <h3 id="context-menu-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">Row events</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="overview" class="doc-link">Clipboard</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsContextMenuDoc {
    readonly code1: Code = {
        html: `<p-data-grid-context-menu ariaLabel="Product actions">
    <ng-template pDataGridContextMenuDef let-menu>
        <button type="button" role="menuitem" (click)="duplicate(menu.item)">Duplicate row</button>
        <button type="button" role="menuitem" (click)="remove(menu.item)">Remove row</button>
    </ng-template>
</p-data-grid-context-menu>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-context-menu ariaLabel="Product actions">
    <ng-template pDataGridContextMenuDef let-menu>
        <button type="button" role="menuitem" (click)="duplicate(menu.item)">Duplicate row</button>
    </ng-template>
    <ng-template pDataGridContextMenuContributionDef let-item>
        <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="item.run($event)">{{ item.label }}</button>
    </ng-template>
</p-data-grid-context-menu>`
    };
    readonly code3: Code = { html: `<p-data-grid-context-menu ariaLabel="Product actions" [defaultItems]="true" />` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridContextMenuSlotProps, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with a context menu">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                    <button type="button" role="menuitem" (click)="duplicate(menu.item)">Duplicate row</button>
                    <button type="button" role="menuitem" [disabled]="rows().length <= 1" (click)="remove(menu.item)">Remove row</button>
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
        <p class="last-action mt-3 mb-0" role="status">{{ last() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowContextMenuDemo {
    readonly rows = signal<Product[]>(createProducts(200));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly last = signal('Right click a cell, or press the context menu key on it.');
    private nextId = 100_000;

    copy(menu: DataGridContextMenuSlotProps): void {
        void navigator.clipboard?.writeText(menu.text).catch(() => undefined);
        this.last.set(\`Copied "\${menu.text}" from \${menu.field}\`);
    }

    duplicate(item: Product | undefined): void {
        if (!item) return;

        const copy = { ...item, id: this.nextId++ };

        this.rows.update((rows) => rows.flatMap((row) => (row === item ? [row, copy] : [row])));
        this.last.set(\`Duplicated \${item.name}\`);
    }

    remove(item: Product | undefined): void {
        if (!item) return;

        this.rows.update((rows) => rows.filter((row) => row !== item));
        this.last.set(\`Removed \${item.name}\`);
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridContextMenuSlotProps, DataGridParts, editingPlugin, fillHandlePlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-plugins-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with plugin items in the context menu" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="edited($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140" [editable]="true"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                </ng-template>
                <ng-template pDataGridContextMenuContributionDef let-item>
                    <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="item.run($event)">
                        <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                            @if (item.icon) {
                                <path [attr.d]="item.icon" fill="currentColor" />
                            }
                        </svg>
                        {{ item.label }}
                    </button>
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowContextMenuPluginsDemo {
    readonly plugins = [editingPlugin(), fillHandlePlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;

    copy(menu: DataGridContextMenuSlotProps): void {
        void navigator.clipboard?.writeText(menu.text).catch(() => undefined);
    }

    edited(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridContextMenuSlotProps, DataGridParts, editingPlugin, fillHandlePlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-own-items-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with plugin items drawn by the template" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="edited($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140" [editable]="true"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions" contributed="none">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                    @for (item of menu.contributions; track item.id) {
                        <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="menu.runContribution(item.id, $event)">
                            {{ item.label }}
                        </button>
                    }
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowContextMenuOwnItemsDemo {
    readonly plugins = [editingPlugin(), fillHandlePlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;

    copy(menu: DataGridContextMenuSlotProps): void {
        void navigator.clipboard?.writeText(menu.text).catch(() => undefined);
    }

    edited(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly demo3: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRowsAddEvent, type DataGridRowsRemoveEvent, editingPlugin, frozenPlugin, historyPlugin, rowCommandsPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-default-items-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with the default context menu items"
            selectionMode="multiple"
            selectionUnit="range"
            editMode="cell"
            [newRow]="newRow"
            (cellEdit)="edited($event)"
            (rowsAdd)="changed($event)"
            (rowsRemove)="changed($event)"
        >
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140" [editable]="true"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions" [defaultItems]="true" />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowContextMenuDefaultItemsDemo {
    readonly plugins = [editingPlugin(), rowCommandsPlugin(), historyPlugin(), frozenPlugin()];
    readonly rows = signal<Product[]>(createProducts(50));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    private nextId = 10_000;

    readonly newRow = (source: Product | null): Product => ({ ...(source ?? this.rows()[0]), id: this.nextId++, name: 'New product' });

    edited(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    changed(event: DataGridRowsAddEvent<Product> | DataGridRowsRemoveEvent<Product>): void {
        this.rows.set(event.value);
    }
}`
    };
}
