import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesAssistantWhyHiddenDemo } from '../../demos-live/features-assistant-why-hidden-demo';

@Component({
    selector: 'dg-ai-why-hidden-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesAssistantWhyHiddenDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="why-hidden-usage">Usage</h3>
            <p>The grid starts filtered. Press an example or type a product number; each reason has a button that clears that filter.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-why-hidden-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>explainRow(grid.engine, key)</i> reads the filter results the grid already holds, so the answer is exact. Turn each reason into the action that undoes it: clear that column filter, call <i>setGlobalFilter('')</i>, or open the
                group.
            </p>
            <h3 id="why-hidden-where-to-offer-it">Where to offer it</h3>
            <ul>
                <li>Next to the empty state when a search for a record finds nothing.</li>
                <li>When a link opens the grid on a record that is filtered out.</li>
            </ul>
            <h3 id="why-hidden-details">Details</h3>
            <ul>
                <li>With a server source the server applies the filters, so ask the server.</li>
                <li>A filter rule that runs a function registered with the filter plugin is never named as a reason.</li>
                <li><i>collapsed</i> does not name the group, and is not listed beside a filter that also hides the row.</li>
            </ul>
            <h3 id="why-hidden-api">API</h3>
            <p><i>explainRow(engine, key)</i> returns:</p>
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
                            <td><i>shown</i></td>
                            <td>The row is in the view</td>
                        </tr>
                        <tr>
                            <td><i>viewIndex</i></td>
                            <td>Where it is; with pagination the page is <i>Math.floor(viewIndex / rows)</i></td>
                        </tr>
                        <tr>
                            <td><i>reasons</i></td>
                            <td>Every reason: <i>columnFilter</i> with its <i>field</i>, <i>filterQuery</i>, <i>globalFilter</i> with its <i>value</i>, or <i>collapsed</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A key the data does not hold, or one not loaded from a server, gives <i>notFound</i>; a removed row gives <i>removed</i>. Each comes alone.</p>
            <h3 id="why-hidden-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/ai'" fragment="overview" class="doc-link">AI overview</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="empty" class="doc-link">Empty state</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgAiWhyHiddenDoc {
    readonly code1: Code = {
        typescript: `import { type DataGridRoot, explainRow } from '@primeui/angular-datagrid';

export function whyHidden(grid: DataGridRoot, key: number): string[] {
    const result = explainRow(grid.engine, key);

    if (result.shown) return [\`Shown at row \${result.viewIndex + 1}.\`];

    return result.reasons.map((reason) => {
        switch (reason.kind) {
            case 'columnFilter':
                return \`The \${reason.field} filter leaves it out.\`;
            case 'globalFilter':
                return \`The search "\${String(reason.value)}" matches none of its cells.\`;
            case 'filterQuery':
                return 'The filter query leaves it out.';
            case 'collapsed':
                return 'A closed group or tree node holds it.';
            case 'removed':
                return 'It was removed from the data.';
            case 'notFound':
                return 'No row has this key.';
        }
    });
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, type DataGridHiddenReason, DataGridParts, DataGridRoot, explainRow } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const COLUMNS = [
    { field: 'id', title: 'No.', dataType: 'number' as const },
    { field: 'name', title: 'Name', dataType: 'string' as const },
    { field: 'category', title: 'Category', dataType: 'string' as const },
    { field: 'price', title: 'Price', dataType: 'number' as const }
];
const TITLES: Record<string, string> = Object.fromEntries(COLUMNS.map((column) => [column.field, column.title]));
const START: DataGridFilterMeta = { category: { value: 'Electronics', matchMode: 'equals' }, price: { value: 300, matchMode: 'lt' } };

interface Line {
    text: string;
    action?: { label: string; run: () => void };
}

@Component({
    selector: 'data-grid-why-hidden-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, InputText],
    standalone: true,
    template: \`
        <p class="m-0 mb-3">Filters on now: Category is Electronics, Price under 300{{ search() ? ', and the search "' + search() + '"' : '' }}.</p>
        <div class="flex items-center gap-3 mb-3">
            <label for="why-hidden-search">Search</label>
            <input pInputText id="why-hidden-search" type="search" placeholder="for example: watch" [ngModel]="search()" (ngModelChange)="searchFor($event)" />
        </div>
        <form class="flex items-center gap-3" (ngSubmit)="explain(number())">
            <label for="why-hidden-number">Product number</label>
            <input pInputText id="why-hidden-number" name="number" type="number" min="1" [ngModel]="number()" (ngModelChange)="number.set($event)" />
            <button pButton severity="contrast" type="submit">Why is it not shown?</button>
        </form>
        <div class="flex flex-wrap gap-3 my-3">
            @for (example of examples; track example.id) {
                <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="number.set(example.id); explain(example.id)">No. {{ example.id }}, {{ example.hint }}</button>
            }
        </div>
        <div class="mb-3" role="status">
            @for (line of lines(); track $index) {
                <p class="m-0">
                    {{ line.text }}
                    @if (line.action; as action) {
                        <button pButton type="button" [text]="true" severity="secondary" size="small" (click)="action.run()">{{ action.label }}</button>
                    }
                </p>
            }
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with filters" [(filters)]="filters" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="1" [minWidth]="110">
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
export class WhyHiddenDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly columns = COLUMNS;
    readonly filters = signal<DataGridFilterMeta>(START);
    readonly search = signal('');
    readonly number = signal<number | null>(null);
    readonly lines = signal<Line[]>([{ text: 'Type a product number, or press one of the examples.' }]);
    readonly examples = [
        { id: this.rows.find((row) => row.category === 'Electronics' && row.price < 300)?.id ?? 1, hint: 'shown' },
        { id: this.rows.find((row) => row.category === 'Electronics' && row.price >= 300)?.id ?? 2, hint: 'too expensive' },
        { id: this.rows.find((row) => row.category !== 'Electronics' && row.price >= 300)?.id ?? 3, hint: 'two reasons' }
    ];
    private readonly root = viewChild.required(DataGridRoot);

    explain(id: number | null): void {
        if (id === null || !Number.isInteger(Number(id))) return;

        const grid = this.root();
        const result = explainRow(grid.engine, Number(id));
        const row = grid.getRowData(Number(id)) as Product | undefined;

        if (result.shown) {
            this.lines.set([{ text: \`No. \${id} is shown, row \${result.viewIndex + 1} of the filtered list.\`, action: { label: 'Go to it', run: () => void grid.focusCell(Number(id), 'name') } }]);

            return;
        }

        this.lines.set(result.reasons.map((reason) => this.lineOf(reason, row, Number(id))));
    }

    searchFor(text: string): void {
        this.search.set(text);
        this.root().setGlobalFilter(text);
    }

    private clearFilter(field: string): void {
        const next = { ...this.filters() };

        delete next[field];
        this.filters.set(next);
        this.root().engine.setFilters(next);
    }

    private lineOf(reason: DataGridHiddenReason, row: Product | undefined, id: number): Line {
        const again = () => this.explain(id);

        switch (reason.kind) {
            case 'notFound':
                return { text: \`No product has the number \${id}.\` };

            case 'columnFilter': {
                const value = row ? (row as unknown as Record<string, unknown>)[reason.field] : undefined;

                return {
                    text: \`The \${TITLES[reason.field] ?? reason.field} filter leaves it out: its \${(TITLES[reason.field] ?? reason.field).toLowerCase()} is \${String(value)}.\`,
                    action: { label: \`Clear the \${TITLES[reason.field] ?? reason.field} filter\`, run: () => (this.clearFilter(reason.field), again()) }
                };
            }

            case 'globalFilter':
                return { text: \`The search "\${String(reason.value)}" matches none of its cells.\`, action: { label: 'Clear the search', run: () => (this.searchFor(''), queueMicrotask(again)) } };
            case 'filterQuery':
                return { text: 'The filter query leaves it out.' };
            case 'collapsed':
                return { text: 'Every filter keeps it, but a closed group or tree node holds it.' };
            case 'removed':
                return { text: 'It was removed from the data.' };
        }
    }
}`
    };
}
