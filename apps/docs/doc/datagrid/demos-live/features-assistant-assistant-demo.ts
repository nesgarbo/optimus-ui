import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridAssistantRequest, DataGridParts, DataGridRoot, DataGridSortIconsUI, type DataGridStateSection, gridAssistantAnswer, gridAssistantRequest, statePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const ALLOW: DataGridStateSection[] = ['sort', 'filters'];
const CATEGORIES = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];
const COLUMNS = [
    { field: 'name', title: 'Name', dataType: 'string' as const },
    { field: 'category', title: 'Category', dataType: 'string' as const, values: CATEGORIES },
    { field: 'price', title: 'Price', dataType: 'number' as const }
];

interface Answer {
    outcome: 'changed' | 'unsupported' | 'unclear';
    reply: string;
    sort: { field: string; order: 1 | -1 }[];
    filters: { field: string; matchMode: string; value: unknown; operator: 'and' | 'or' }[];
    hiddenColumns?: string[];
}

function standInModel(request: DataGridAssistantRequest): Promise<string> {
    const view = /Current view:\n(.*)/.exec(request.prompt)?.[1] ?? '{}';
    const asked = /Request:\n(.*)$/.exec(request.prompt)?.[1] ?? '""';
    const answer = { ...(JSON.parse(view) as Answer), outcome: 'changed', reply: '' } as Answer;
    const text = (JSON.parse(asked) as string).toLowerCase();
    const category = CATEGORIES.find((name) => text.includes(name.toLowerCase()));
    const under = /(?:under|below|less than) (\d+)/.exec(text);
    const over = /(?:over|above|more than) (\d+)/.exec(text);
    const filter = (field: string, matchMode: string, value: unknown) => (answer.filters = [...answer.filters.filter((entry) => entry.field !== field), { field, matchMode, value, operator: 'and' }]);

    if (/everything|reset|clear/.test(text)) Object.assign(answer, { sort: [], filters: [] });

    if (/expensive|highest/.test(text)) answer.sort = [{ field: 'price', order: -1 }];
    else if (/cheap|lowest/.test(text)) answer.sort = [{ field: 'price', order: 1 }];
    else if (/by name|alphabet/.test(text)) answer.sort = [{ field: 'name', order: 1 }];

    if (category) filter('category', 'equals', category);

    if (under) filter('price', 'lt', Number(under[1]));
    else if (over) filter('price', 'gt', Number(over[1]));

    if (/hide|remove/.test(text) && text.includes('price')) answer.hiddenColumns = [...new Set([...(answer.hiddenColumns ?? []), 'price'])];

    const changed = JSON.stringify({ sort: answer.sort, filters: answer.filters }) !== JSON.stringify({ sort: (JSON.parse(view) as Answer).sort, filters: (JSON.parse(view) as Answer).filters });

    if (!changed && !answer.hiddenColumns) Object.assign(answer, { outcome: 'unclear', reply: 'No sort or filter found in that.' });

    return new Promise((resolve) => setTimeout(() => resolve(JSON.stringify(answer)), 250));
}

@Component({
    selector: 'data-grid-assistant-demo',
    imports: [DataGridSortIconsUI, DataGridParts, FormsModule, ButtonDirective, InputText],
    standalone: true,
    template: `
        <form class="flex gap-3" (ngSubmit)="run(text())">
            <label class="sr-only" for="assistant-request">Ask for a view of the products</label>
            <input
                pInputText
                class="flex-1"
                id="assistant-request"
                name="request"
                type="text"
                placeholder="for example: the most expensive first, only electronics"
                [ngModel]="text()"
                (ngModelChange)="text.set($event)"
                [attr.aria-busy]="busy() ? 'true' : null"
            />
            <button pButton severity="contrast" type="submit" [attr.aria-disabled]="busy() || !text().trim() ? 'true' : null">Ask</button>
        </form>
        <div class="flex flex-wrap gap-3 my-3">
            @for (example of examples; track example) {
                <button pButton type="button" severity="secondary" [outlined]="true" size="small" [attr.aria-disabled]="busy() ? 'true' : null" (click)="run(example)">{{ example }}</button>
            }
        </div>
        <p class="answer m-0 mb-3" role="status">{{ answer() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products, arranged by request" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="1" [minWidth]="130">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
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
export class DgFeaturesAssistantAssistantDemo {
    readonly plugins = [statePlugin()];
    readonly rows: Product[] = createProducts(2_000);
    readonly columns = COLUMNS;
    readonly examples = ['The most expensive first', 'Only electronics', 'Now only under 200', 'Hide the price column', 'Show everything'];
    readonly text = signal('');
    readonly busy = signal(false);
    readonly answer = signal('Nothing asked yet.');
    private readonly root = viewChild.required(DataGridRoot);

    async run(text: string): Promise<void> {
        if (this.busy() || !text.trim()) return;

        this.busy.set(true);
        this.text.set(text);

        const current = this.root().getState(ALLOW);
        const request = gridAssistantRequest(text, { columns: COLUMNS, allow: ALLOW, current });
        const reply = await this.ask(request);
        const result = gridAssistantAnswer(reply, { columns: COLUMNS, allow: ALLOW, current });

        this.busy.set(false);

        if (!result) {
            this.answer.set('The answer did not follow the schema, so nothing changed.');

            return;
        }

        const fields = Object.keys(JSON.parse(reply) as object);
        const leftOut = fields.filter((key) => !(key in (request.schema['properties'] as object)));

        if (result.outcome !== 'changed') {
            this.answer.set(`Nothing changed for "${text}": ${result.reply}`);

            return;
        }

        this.root().applyState(result.state);
        this.answer.set(leftOut.length > 0 ? `Applied what the page allows for "${text}". Left out: ${leftOut.join(', ')}.` : `Applied "${text}".`);
    }

    private ask(request: DataGridAssistantRequest): Promise<string> {
        return standInModel(request);
    }
}
