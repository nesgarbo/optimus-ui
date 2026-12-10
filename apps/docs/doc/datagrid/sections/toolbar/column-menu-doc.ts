import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarColumnMenuDemo } from '../../demos/features-toolbar-column-menu-demo';
import { DgFeaturesToolbarReadyMadeColumnMenuDemo } from '../../demos/features-toolbar-ready-made-column-menu-demo';

@Component({
    selector: 'dg-toolbar-column-menu-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarColumnMenuDemo, DgFeaturesToolbarReadyMadeColumnMenuDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The column menu collects the actions for one column behind a button in its header: sort, freeze, group, hide, fit to content, widen, narrow, move and reset.</p>
            <h3 id="column-menu-from-parts">From parts</h3>
            <p>
                <i>p-data-grid-column-menu</i> gives the column's state and actions to its <i>pDataGridColumnMenuDef</i> template. Open the menu of Name and choose <strong>Freeze at start</strong>, choose <strong>Fit to content</strong> on Price,
                hide Category and bring it back with the <strong>Columns</strong> checkboxes.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-menu-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="column-menu-ready-made-grid">Ready-made grid</h3>
            <p>Open the menu of Name and freeze the column to the start.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-column-menu-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>columnMenu</i> puts a menu button in every header. <i>p-data-grid-ui</i> is one of the UI parts copied into the project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.</p>
            <h3 id="column-menu-use-the-part">Use the part</h3>
            <p>Put <i>p-data-grid-column-menu</i> in a header cell, where it takes the cell's field. The template receives the state and the actions as <i>let-menu</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Outside a header cell, name the column with <i>menuField</i>, for example in a toolbar:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Inside a header cell the part also registers a sort, so the header carries <i>aria-sort</i> and the sort actions fire <i>sortEvent</i>.</p>
            <h3 id="column-menu-state">State</h3>
            <p>Read these values to enable, disable or label the items:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>field</i>, <i>title</i></td>
                            <td>the column's field and header title</td>
                        </tr>
                        <tr>
                            <td><i>column</i></td>
                            <td>the column's live state</td>
                        </tr>
                        <tr>
                            <td><i>sortOrder</i></td>
                            <td><i>1</i>, <i>-1</i> or <i>0</i></td>
                        </tr>
                        <tr>
                            <td><i>sortable</i></td>
                            <td><i>false</i> when the column's <i>sortable</i> is <i>false</i></td>
                        </tr>
                        <tr>
                            <td><i>frozen</i>, <i>hidden</i></td>
                            <td>the frozen edge or <i>false</i>; whether the column is hidden</td>
                        </tr>
                        <tr>
                            <td><i>grouped</i>, <i>canGroup</i></td>
                            <td>whether rows are grouped by the column; <i>canGroup</i> is <i>false</i> without the group plugin, in a pivot, or for a column with no data</td>
                        </tr>
                        <tr>
                            <td><i>canReset</i></td>
                            <td><i>true</i> when the width, frozen edge, visibility or sort differs from its start</td>
                        </tr>
                        <tr>
                            <td><i>canMoveEarlier</i>, <i>canMoveLater</i></td>
                            <td>whether the column may move and has a place to go</td>
                        </tr>
                        <tr>
                            <td><i>canResize</i></td>
                            <td><i>false</i> when the column's <i>resizable</i> is <i>false</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="column-menu-actions">Actions</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sortAsc</i>, <i>sortDesc</i>, <i>clearSort</i></td>
                            <td>sort through the root, so <i>sortEvent</i> gets the event</td>
                        </tr>
                        <tr>
                            <td><i>freezeStart</i>, <i>freezeEnd</i>, <i>unfreeze</i></td>
                            <td>freeze the column to an edge, or release it</td>
                        </tr>
                        <tr>
                            <td><i>groupBy</i>, <i>ungroup</i></td>
                            <td>add the column as the innermost group level, or take it out; needs the group plugin</td>
                        </tr>
                        <tr>
                            <td><i>hide</i></td>
                            <td>hide the column; bring it back with the <a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">column toggle</a></td>
                        </tr>
                        <tr>
                            <td><i>autosize</i></td>
                            <td>fit the width to the content</td>
                        </tr>
                        <tr>
                            <td><i>reset</i></td>
                            <td>restore the width, frozen edge and visibility, and remove the column's sort</td>
                        </tr>
                        <tr>
                            <td><i>moveEarlier</i>, <i>moveLater</i></td>
                            <td>move the column one place within its frozen group</td>
                        </tr>
                        <tr>
                            <td><i>widen</i>, <i>narrow</i></td>
                            <td>change the width by 32 pixels</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>moveEarlier</i>, <i>moveLater</i>, <i>widen</i> and <i>narrow</i> do what dragging a header or a resizer does, for people who cannot drag. Use <i>canMoveEarlier</i>, <i>canMoveLater</i> and <i>canResize</i> to disable them at the
                edges.
            </p>
            <h3 id="column-menu-where-the-menu-opens">Where the menu opens</h3>
            <p>
                The part holds no overlay. A header cell clips its content, so draw the panel in the top layer: a <i>[popover]</i> element or an open <i>&lt;dialog&gt;</i>, which the button points at with <i>popovertarget</i> or <i>aria-controls</i>.
            </p>
            <h3 id="column-menu-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                A header cell with a column menu has <i>aria-keyshortcuts="Alt+ArrowDown"</i>, which presses the first control in the menu; give that button <i>tabindex="-1"</i> to keep one tab stop. A right click on the header does the same, and
                Shift brings back the browser's menu. In the PrimeOne preset the arrows, Home and End move between items, and Tab closes the menu.
            </p>
            <h3 id="column-menu-details">Details</h3>
            <ul>
                <li>The labels <i>groupByColumn</i> and <i>ungroupColumn</i> carry the texts the presets use.</li>
                <li>With a <i>[popover]</i> or <i>&lt;dialog&gt;</i> panel open, <i>Alt+ArrowDown</i> moves focus to its first control and Escape, Tab and the arrows stay in the panel.</li>
                <li>Another kind of overlay still opens, but focus stays on the button.</li>
                <li>The grouping is the one the <a [routerLink]="'/datagrid/grouping'" fragment="group-panel" class="doc-link">group panel</a> edits, so a bound <i>groupRowsBy</i> follows the menu.</li>
            </ul>
            <h3 id="column-menu-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">Column toggle</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="overview" class="doc-link">Sorting</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarColumnMenuDoc {
    readonly code1: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" columnMenu />` };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number">
    <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-sort>
    <p-data-grid-column-menu>
        <ng-template pDataGridColumnMenuDef let-menu>
            <button type="button" (click)="menu.sortDesc($event)">Most expensive first</button>
            <button type="button" [disabled]="!menu.canReset" (click)="menu.reset($event)">Reset</button>
        </ng-template>
    </p-data-grid-column-menu>
</p-data-grid-thead-cell>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-column-menu menuField="price">
    <ng-template pDataGridColumnMenuDef let-menu>
        <button type="button" (click)="menu.sortAsc($event)">Cheapest first</button>
    </ng-template>
</p-data-grid-column-menu>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-column-menu-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with a menu per column">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-menu>
                                        <ng-template pDataGridColumnMenuDef let-menu>
                                            <button
                                                pButton
                                                type="button"
                                                class="ms-1 align-middle"
                                                [text]="true"
                                                [rounded]="true"
                                                severity="secondary"
                                                [iconOnly]="true"
                                                tabindex="-1"
                                                [attr.aria-label]="'Menu for ' + menu.title"
                                                [attr.popovertarget]="'menu-' + menu.field"
                                                aria-haspopup="true"
                                                [attr.aria-expanded]="openMenu() === menu.field"
                                            >
                                                <i class="pi pi-ellipsis-v" aria-hidden="true"></i>
                                            </button>
                                            <div class="items" [id]="'menu-' + menu.field" popover="auto" role="group" [attr.aria-label]="menu.title" (toggle)="place($event)">
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === 1" (click)="menu.sortAsc($event); close($event)">Sort ascending</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === -1" (click)="menu.sortDesc($event); close($event)">Sort descending</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === 0" (click)="menu.clearSort($event); close($event)">Clear sort</button>
                                                @if (menu.frozen) {
                                                    <button pButton type="button" [text]="true" severity="secondary" (click)="menu.unfreeze(); close($event)">Unfreeze</button>
                                                } @else {
                                                    <button pButton type="button" [text]="true" severity="secondary" (click)="menu.freezeStart(); close($event)">Freeze at start</button>
                                                }
                                                <button pButton type="button" [text]="true" severity="secondary" (click)="menu.autosize($event); close($event)">Fit to content</button>
                                                <button pButton type="button" [text]="true" severity="secondary" (click)="menu.hide(); close($event)">Hide</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="!menu.canReset" (click)="menu.reset($event); close($event)">Reset</button>
                                            </div>
                                        </ng-template>
                                    </p-data-grid-column-menu>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-column-toggle [columns]="chooserColumns" (visibleFieldsChange)="shown.set($event.visibleFields.length)">
                <ng-template pDataGridColumnToggleDef let-columns="columns" let-isVisible="isVisible" let-toggle="toggle" let-showAll="showAll">
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3" role="group" aria-label="Columns">
                        @for (column of columns; track column.field) {
                            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                        }
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="showAll($event)">Show all</button>
                        <span role="status" class="ms-auto text-sm text-muted-color">{{ shown() }} {{ shown() === 1 ? 'column' : 'columns' }} shown</span>
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-column-menu menuField="price">
                <ng-template pDataGridColumnMenuDef let-menu>
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3" role="group" aria-label="Price shortcuts">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="menu.sortDesc($event)">Most expensive first</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="menu.sortAsc($event)">Cheapest first</button>
                        <button pButton type="button" [text]="true" severity="secondary" (click)="menu.clearSort($event)">No price sort</button>
                    </div>
                </ng-template>
            </p-data-grid-column-menu>
        </p-data-grid-root>
    \`,
    styles: \`
        .items {
            position: fixed;
            inset: auto;
            display: flex;
            flex-direction: column;
            margin: 0;
            padding: 0.25rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
        }

        .items:not(:popover-open) {
            display: none;
        }

        .items button {
            justify-content: flex-start;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnMenuDemo {
    readonly rows: Product[] = createProducts(5000);
    readonly shown = signal(6);
    readonly openMenu = signal<string | null>(null);
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, minWidth: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: undefined, flex: 2, minWidth: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: undefined, flex: 1, minWidth: 150, dataType: undefined },
        { field: 'brand', title: 'Brand', width: undefined, flex: 1, minWidth: 130, dataType: undefined },
        { field: 'price', title: 'Price', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: undefined, flex: 1, minWidth: 130, dataType: 'number' as const }
    ];
    readonly chooserColumns = this.columns.map((column) => ({ field: column.field, header: column.title }));

    place(event: Event): void {
        const panel = event.target as HTMLElement;
        const field = panel.id.replace(/^menu-/, '');

        if ((event as ToggleEvent).newState !== 'open') {
            this.openMenu.update((open) => (open === field ? null : open));

            return;
        }

        this.openMenu.set(field);

        const button = (panel.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>(\`[popovertarget="\${panel.id}"]\`);
        const box = button?.getBoundingClientRect();

        if (!box) return;

        const view = panel.ownerDocument.defaultView!;

        panel.style.left = \`\${Math.max(8, Math.min(box.left, view.innerWidth - panel.offsetWidth - 8))}px\`;
        panel.style.top = \`\${Math.max(8, Math.min(box.bottom + 4, view.innerHeight - panel.offsetHeight - 8))}px\`;
    }

    close(event: Event): void {
        (event.target as HTMLElement).closest<HTMLElement>('[popover]')?.hidePopover();
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-column-menu-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with a menu in every header" columnMenu />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeColumnMenuDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
