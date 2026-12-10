import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesAssistantWhyHiddenDemo {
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
            this.lines.set([{ text: `No. ${id} is shown, row ${result.viewIndex + 1} of the filtered list.`, action: { label: 'Go to it', run: () => void grid.focusCell(Number(id), 'name') } }]);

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
                return { text: `No product has the number ${id}.` };

            case 'columnFilter': {
                const value = row ? (row as unknown as Record<string, unknown>)[reason.field] : undefined;

                return {
                    text: `The ${TITLES[reason.field] ?? reason.field} filter leaves it out: its ${(TITLES[reason.field] ?? reason.field).toLowerCase()} is ${String(value)}.`,
                    action: { label: `Clear the ${TITLES[reason.field] ?? reason.field} filter`, run: () => (this.clearFilter(reason.field), again()) }
                };
            }

            case 'globalFilter':
                return { text: `The search "${String(reason.value)}" matches none of its cells.`, action: { label: 'Clear the search', run: () => (this.searchFor(''), queueMicrotask(again)) } };
            case 'filterQuery':
                return { text: 'The filter query leaves it out.' };
            case 'collapsed':
                return { text: 'Every filter keeps it, but a closed group or tree node holds it.' };
            case 'removed':
                return { text: 'It was removed from the data.' };
        }
    }
}
