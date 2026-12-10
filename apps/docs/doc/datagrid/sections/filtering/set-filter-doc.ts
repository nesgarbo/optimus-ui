import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringSetFilterDemo } from '../../demos/features-filtering-set-filter-demo';

@Component({
    selector: 'dg-filtering-set-filter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringSetFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A set filter lists the distinct values of a column as a checklist, as a spreadsheet's filter does. The user ticks the values to keep. It fits a column with a limited set of values, such as country, status or category, where the number
                of rows per value is useful.
            </p>
            <h3 id="set-filter-set-filter">Set filter</h3>
            <p>The list has a search field, a select all box, the values with how many rows hold each, and Apply and Clear. Blank cells come last as one entry, "(Blanks)".</p>
            <p>The Status list above the demo grid applies each tick at once. The filter button in the other headers opens a popover with the list: check values and press Apply.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-set-filter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="set-filter-putting-it-in-a-grid">Putting it in a grid</h3>
            <p>
                <i>p-data-grid-set-filter-ui</i> from <i>&#64;ui/datagrid</i> (added as <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Setup</a> shows) draws the list and its controls. It goes inside the panel of a column
                menu, or anywhere under the root with <i>field</i>. Render it while its panel is open, as below, because a set filter reads its column when it is created.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="set-filter-inputs">Inputs</h3>
            <p>The part and <i>p-data-grid-set-filter-ui</i> take the same inputs:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>field</i></td>
                            <td></td>
                            <td>The column; the enclosing filter part's or header cell's without it</td>
                        </tr>
                        <tr>
                            <td><i>display</i></td>
                            <td><i>menu</i></td>
                            <td><i>menu</i> stages the changes until Apply; <i>row</i> applies each one. Inside a <i>p-data-grid-filter</i> it takes that part's <i>display</i></td>
                        </tr>
                        <tr>
                            <td><i>otherFilters</i></td>
                            <td><i>true</i></td>
                            <td>Lists only the values of the rows the other columns' filters and the global filter keep; <i>false</i> lists the values of all rows</td>
                        </tr>
                        <tr>
                            <td><i>itemHeight</i></td>
                            <td><i>32</i></td>
                            <td>The height of an option in px</td>
                        </tr>
                        <tr>
                            <td><i>scrollHeight</i></td>
                            <td><i>240</i></td>
                            <td>The most the list grows to in px before it scrolls</td>
                        </tr>
                        <tr>
                            <td><i>values</i></td>
                            <td></td>
                            <td>The values to list instead of the rows' own: a list, or a callback that answers one (see below)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="set-filter-what-apply-writes">What Apply writes</h3>
            <p>
                Apply writes the <i>in</i> match mode with the checked values, <i>&#123; country: &#123; value: ['DE', 'TR'], matchMode: 'in' &#125; &#125;</i>. When the list started from everything checked, it writes the grid's <i>notIn</i> with the
                unchecked ones instead. Everything checked removes the filter.
            </p>
            <h3 id="set-filter-with-nothing-checked">With nothing checked</h3>
            <p>An empty <i>in</i> list does not filter, so with nothing checked Apply is disabled and the status line says "Check at least one value".</p>
            <h3 id="set-filter-search-in-the-list">Search in the list</h3>
            <p>The search narrows the list without filtering the grid. Select all then checks or unchecks only what the search found, and Enter in the search field keeps exactly what it found and applies it.</p>
            <h3 id="set-filter-a-custom-set-filter">A custom set filter</h3>
            <p>
                Put the controls in <i>p-data-grid-set-filter</i> and bind them through the part, exported as <i>pDataGridSetFilter</i>. Render only <i>items()</i>, the options in view, inside an element of <i>totalHeight()</i> moved by
                <i>offsetTransform()</i>, and give the listbox <i>[id]="sf.listId"</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The part exposes these members:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>enabled()</i></td>
                            <td>The part has a filterable column; it is hidden otherwise</td>
                        </tr>
                        <tr>
                            <td><i>items()</i></td>
                            <td>The options in view, each <i>&#123; id, position, entry, value, text, count, countText, selected, blank, active &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>visibleCount()</i>, <i>totalHeight()</i>, <i>offset()</i>, <i>offsetTransform()</i></td>
                            <td>The number of entries the list shows, the height of the whole list, and where the options in view start</td>
                        </tr>
                        <tr>
                            <td><i>listId</i>, <i>reasonId</i>, <i>activeId()</i>, <i>listLabel()</i></td>
                            <td>The ids of the listbox and of the reason Apply is disabled, the active option's id, and the listbox's name</td>
                        </tr>
                        <tr>
                            <td><i>allState()</i>, <i>canApply()</i>, <i>showApply()</i></td>
                            <td><i>all</i>, <i>some</i> or <i>none</i> checked, something is checked, and whether to show Apply (always in menu display)</td>
                        </tr>
                        <tr>
                            <td><i>query()</i>, <i>status()</i>, <i>loading()</i>, <i>failed()</i></td>
                            <td>The search, the count line or why the values are not there, and the state of a <i>values</i> request</td>
                        </tr>
                        <tr>
                            <td><i>column()</i>, <i>mode()</i>, <i>labels()</i>, <i>itemHeight()</i>, <i>scrollHeight()</i></td>
                            <td>The field, <i>menu</i> or <i>row</i>, the grid's texts, the height of an option and the most the list grows to</td>
                        </tr>
                        <tr>
                            <td><i>toggle(entry)</i>, <i>toggleAll()</i>, <i>apply()</i>, <i>clear()</i>, <i>setQuery(text)</i></td>
                            <td>Check one entry, check or uncheck what the list shows, write the filter, remove it, search</td>
                        </tr>
                        <tr>
                            <td><i>onSearch(event)</i>, <i>onSearchKey(event)</i>, <i>onScroll(event)</i>, <i>onListKey(event)</i>, <i>onOptionClick(item)</i></td>
                            <td>The events of the search field, the listbox and an option</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>There is no template slot for the option content. To draw options differently, build the list by hand as above: the template renders each entry of <i>items()</i>.</p>
            <h3 id="set-filter-values-from-a-server">Values from a server</h3>
            <p>
                A grid with <i>dataMode</i> <i>server</i> or <i>infinite</i> holds only the rows it loaded, so a list made from them would miss values. Give the part the values with <i>values</i>: a list, or a callback that receives
                <i>&#123; field, filters, globalFilter, signal &#125;</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>filters</i> holds the filters of the other columns, so the server can answer with only the values they leave. The callback runs again when they change, and a list from <i>values</i> has no counts.</p>
            <h3 id="set-filter-reading-the-values-by-hand">Reading the values by hand</h3>
            <p>
                <i>distinctValues(engine, field, &#123; otherFilters &#125;)</i>, exported by <i>&#64;primeui/angular-datagrid</i>, returns the list the filter shows. It has <i>length</i>, <i>value(i)</i>, <i>text(i)</i>, <i>count(i)</i>,
                <i>indexOf(value)</i>, <i>search(text)</i>, <i>blanks</i>, <i>rows</i> and <i>counted</i>. <i>distinctValuesSteps</i> runs the same work in slices, and <i>distinctValuesFrom(engine, field, values)</i> builds the list from the values
                passed to it.
            </p>
            <h3 id="set-filter-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                The list is a <i>listbox</i> with <i>aria-multiselectable</i>. Its options carry <i>aria-selected</i>, <i>aria-setsize</i> and <i>aria-posinset</i>, so a screen reader counts the whole list, not the options in view. The list is one
                tab stop with an active option (<i>aria-activedescendant</i>).
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Down in the search</td>
                            <td>Moves to the list</td>
                        </tr>
                        <tr>
                            <td>Enter in the search</td>
                            <td>Keeps exactly what the search found and applies it</td>
                        </tr>
                        <tr>
                            <td>Up, Down</td>
                            <td>Moves the active option</td>
                        </tr>
                        <tr>
                            <td>Home, End</td>
                            <td>First and last option</td>
                        </tr>
                        <tr>
                            <td>Page Up, Page Down</td>
                            <td>About a list height up or down</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Checks or unchecks the active option</td>
                        </tr>
                        <tr>
                            <td>Enter in the list</td>
                            <td>Applies (menu display)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="set-filter-labels">Labels</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Label</th>
                            <th>Default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>setFilterSearch</i></td>
                            <td><i>Search values</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterSelectAll</i></td>
                            <td><i>(Select all)</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterBlanks</i></td>
                            <td><i>(Blanks)</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterValues</i></td>
                            <td><i>Values of &#123;field&#125;</i>, the list name</td>
                        </tr>
                        <tr>
                            <td><i>setFilterLoading</i></td>
                            <td><i>Loading values</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterNoMatches</i></td>
                            <td><i>No matches</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterLoadError</i></td>
                            <td><i>The values could not be loaded</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterValueCount</i></td>
                            <td><i>1 value</i>, <i>&#123;count&#125; values</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="set-filter-details">Details</h3>
            <ul>
                <li>Text is in the collation order of the root's <i>locale</i> (or the column's <i>comparator</i>), and numbers and dates in numeric order. The blanks (null, undefined and an empty text) come last.</li>
                <li>The "(Blanks)" entry goes into the list as both <i>null</i> and <i>''</i>.</li>
                <li>
                    Values that show the same text, such as 1.2 and 1.4 in a column shown without decimals, are one entry that checks and unchecks them together. On a date column that shows days a checked day is written as a <i>dateIs</i> rule,
                    several as an <i>or</i> of them. A list of more than 100,000 distinct values is not merged.
                </li>
                <li>The part reads the column's filter back: an <i>in</i> or <i>notIn</i> list checks its values, any other filter reads as everything checked.</li>
                <li>
                    In row display Apply appears only while nothing is checked, so an empty selection does not look applied while the older filter is still in force. Checking a value applies it, and the button goes again. The button names the reason
                    with <i>aria-describedby</i>.
                </li>
            </ul>
            <h3 id="set-filter-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="accessibility" class="doc-link">Filter accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringSetFilterDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="country">
    <p-data-grid-thead-title>Country</p-data-grid-thead-title>
    <p-data-grid-column-menu>
        <ng-template pDataGridColumnMenuDef let-menu>
            <button type="button" [attr.popovertarget]="'filter-' + menu.field">Filter</button>
            <div [id]="'filter-' + menu.field" popover="auto" (toggle)="open.set($any($event).newState === 'open' ? menu.field : null)">
                @if (open() === menu.field) {
                <p-data-grid-set-filter-ui />
                }
            </div>
        </ng-template>
    </p-data-grid-column-menu>
</p-data-grid-thead-cell>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-set-filter field="country" #sf="pDataGridSetFilter">
    <input type="search" [attr.aria-label]="sf.labels().setFilterSearch" [attr.aria-controls]="sf.listId" [value]="sf.query()" (input)="sf.onSearch($event)" (keydown)="sf.onSearchKey($event)" />
    <div
        role="listbox"
        aria-multiselectable="true"
        tabindex="0"
        [style.overflow]="'auto'"
        [id]="sf.listId"
        [attr.aria-label]="sf.listLabel()"
        [attr.aria-activedescendant]="sf.activeId()"
        [style.max-height.px]="sf.scrollHeight()"
        (scroll)="sf.onScroll($event)"
        (keydown)="sf.onListKey($event)"
    >
        <div [style.height.px]="sf.totalHeight()">
            <div [style.transform]="sf.offsetTransform()">
                @for (item of sf.items(); track item.id) {
                <div role="option" [id]="item.id" [attr.aria-selected]="item.selected" [style.height.px]="sf.itemHeight()" (click)="sf.onOptionClick(item)">{{ item.text }} {{ item.countText }}</div>
                }
            </div>
        </div>
    </div>
    <div role="status">{{ sf.status() }}</div>
    @if (sf.showApply()) {
    <button type="button" [disabled]="!sf.canApply()" (click)="sf.apply()">Apply</button>
    }
    <button type="button" (click)="sf.clear()">Clear</button>
</p-data-grid-set-filter>`
    };
    readonly code3: Code = {
        typescript: `import type { DataGridSetFilterValuesParams } from '@primeui/angular-datagrid';

export const countries = ({ field, filters, signal }: DataGridSetFilterValuesParams): Promise<string[]> => fetch(\`/api/values?field=\${field}&filters=\${encodeURIComponent(JSON.stringify(filters))}\`, { signal }).then((response) => response.json());`
    };
    readonly code4: Code = { html: `<p-data-grid-set-filter-ui field="country" [values]="countries" />` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, signal } from '@angular/core';
import { DataGridParts, DataGridSetFilterUI, type DataGridSetFilterValuesParams } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-set-filter-demo',
    imports: [DataGridParts, DataGridSetFilterUI, ButtonDirective, Tag],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a values filter per column">
            <p-data-grid-toolbar ariaLabel="Status filter">
                <span>Status, applied on each check, counted over every row</span>
                <p-data-grid-set-filter #status="pDataGridSetFilter" class="flex flex-col gap-1 w-72 max-w-full" field="status" display="row" [values]="statuses" [otherFilters]="false" [itemHeight]="36" [scrollHeight]="120">
                    <div
                        role="listbox"
                        class="overflow-auto"
                        aria-multiselectable="true"
                        tabindex="0"
                        [id]="status.listId"
                        [attr.aria-label]="status.listLabel()"
                        [attr.aria-activedescendant]="status.activeId()"
                        [style.max-height.px]="status.scrollHeight()"
                        (scroll)="status.onScroll($event)"
                        (keydown)="status.onListKey($event)"
                    >
                        <div [style.height.px]="status.totalHeight()">
                            <div [style.transform]="status.offsetTransform()">
                                @for (item of status.items(); track item.id) {
                                    <div
                                        role="option"
                                        class="flex items-center gap-2"
                                        [id]="item.id"
                                        [attr.aria-selected]="item.selected"
                                        [attr.data-active]="item.active ? '' : null"
                                        [style.height.px]="status.itemHeight()"
                                        [style.background]="item.active ? 'var(--p-data-grid-row-hover-background)' : null"
                                        (click)="status.onOptionClick(item)"
                                    >
                                        <span class="inline-flex w-4 justify-center" aria-hidden="true">
                                            @if (item.selected) {
                                                <i class="pi pi-check" aria-hidden="true"></i>
                                            }
                                        </span>
                                        <p-tag class="badge" [value]="item.text" />
                                        <small class="ms-auto">{{ item.countText }}</small>
                                    </div>
                                }
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between gap-2">
                        <small role="status">{{ status.canApply() ? status.status() : 'Check at least one value' }}</small>
                        <button pButton type="button" severity="secondary" [text]="true" (click)="status.clear()">Clear</button>
                    </div>
                </p-data-grid-set-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-menu>
                                        <ng-template pDataGridColumnMenuDef let-menu>
                                            <button
                                                pButton
                                                type="button"
                                                severity="secondary"
                                                [text]="true"
                                                [rounded]="true"
                                                [iconOnly]="true"
                                                tabindex="-1"
                                                [attr.aria-label]="'Filter ' + menu.title"
                                                [attr.popovertarget]="'set-filter-' + menu.field"
                                            >
                                                <i class="pi pi-filter" aria-hidden="true"></i>
                                            </button>
                                            <div class="panel" [id]="'set-filter-' + menu.field" popover="auto" role="dialog" [attr.aria-label]="'Filter ' + menu.title" (beforetoggle)="opening($event, menu.field)" (toggle)="toggled($event)">
                                                @if (open() === menu.field) {
                                                    <p-data-grid-set-filter-ui [values]="menu.field === 'category' ? categories : undefined" [otherFilters]="menu.field !== 'country'" [itemHeight]="34" (keydown.enter)="close($event)" />
                                                }
                                            </div>
                                        </ng-template>
                                    </p-data-grid-column-menu>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        .panel {
            position: fixed;
            inset: auto;
            margin: 0;
            padding: 0.75rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SetFilterDemo {
    readonly statuses = ['In Stock', 'Low Stock', 'Out of Stock'];
    readonly rows = createProducts(50_000);

    readonly categories = ({ signal }: DataGridSetFilterValuesParams): Promise<readonly string[]> =>
        new Promise((resolve, reject) => {
            const timer = setTimeout(() => resolve([...new Set(this.rows.map((row) => row.category))]), 300);

            signal.addEventListener('abort', () => {
                clearTimeout(timer);
                reject(signal.reason);
            });
        });
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 220, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'country', title: 'Country', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'status', title: 'Status', flex: 1, minWidth: 150, dataType: undefined },
        { field: 'rating', title: 'Rating', flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'created', title: 'Created', flex: 1, minWidth: 150, dataType: 'date' as const }
    ];

    readonly open = signal<string | null>(null);
    private readonly changes = inject(ChangeDetectorRef);
    private follow: (() => void) | null = null;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.follow?.());
    }

    opening(event: Event, field: string): void {
        if ((event as ToggleEvent).newState !== 'open') return;

        this.open.set(field);
        this.changes.detectChanges();
    }

    toggled(event: Event): void {
        const panel = event.target as HTMLElement;

        this.follow?.();
        this.follow = null;

        if ((event as ToggleEvent).newState !== 'open') {
            if (this.open() === panel.id.slice('set-filter-'.length)) this.open.set(null);

            return;
        }

        this.place(panel);
        if (!panel.contains(panel.ownerDocument.activeElement)) panel.querySelector<HTMLInputElement>('input[type="search"]')?.focus();

        this.follow = this.anchor(panel);
    }

    private anchor(panel: HTMLElement): () => void {
        const view = panel.ownerDocument.defaultView!;
        let frame = 0;

        const update = () => {
            frame ||= view.requestAnimationFrame(() => {
                frame = 0;
                this.place(panel);
            });
        };

        const observer = new ResizeObserver(update);

        observer.observe(panel);
        view.addEventListener('scroll', update, { capture: true, passive: true });
        view.addEventListener('resize', update, { passive: true });

        return () => {
            view.cancelAnimationFrame(frame);
            observer.disconnect();
            view.removeEventListener('scroll', update, { capture: true });
            view.removeEventListener('resize', update);
        };
    }

    private place(panel: HTMLElement): void {
        const button = (panel.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>(\`[popovertarget="\${panel.id}"]\`);
        const box = button?.getBoundingClientRect();

        if (!box) return;

        const view = panel.ownerDocument.defaultView!;

        if (box.bottom < 0 || box.top > view.innerHeight) {
            panel.hidePopover();

            return;
        }

        const rtl = view.getComputedStyle(panel).direction === 'rtl';
        const start = rtl ? box.right - panel.offsetWidth : box.left;

        panel.style.left = \`\${Math.max(8, Math.min(start, view.innerWidth - panel.offsetWidth - 8))}px\`;
        const below = box.bottom + 4;
        const above = box.top - 4 - panel.offsetHeight;
        const top = below + panel.offsetHeight + 8 <= view.innerHeight || above < 8 ? below : above;

        panel.style.top = \`\${Math.max(8, Math.min(top, view.innerHeight - panel.offsetHeight - 8))}px\`;
    }

    close(event: Event): void {
        (event.target as HTMLElement).closest<HTMLElement>('[popover]')?.hidePopover();
    }
}`
    };
}
