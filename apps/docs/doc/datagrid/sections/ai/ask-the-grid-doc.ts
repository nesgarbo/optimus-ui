import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesAssistantAssistantDemo } from '../../demos-live/features-assistant-assistant-demo';

@Component({
    selector: 'dg-ai-ask-the-grid-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesAssistantAssistantDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A model on the server turns the words into grid state, and the page applies only what it allows.</p>
            <h3 id="ask-the-grid-usage">Usage</h3>
            <p>Type a request or press one of the examples. "Hide the price column" is refused, because this page does not allow hiding columns.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-assistant-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The demo answers with a few rules that run in the page, in the same shape a model would.</p>
            <h3 id="ask-the-grid-how-the-pieces-fit">How the pieces fit</h3>
            <ul>
                <li><i>gridAssistantRequest(text, &#123; columns, allow, current &#125;)</i> builds the prompt and a JSON Schema for the answer.</li>
                <li><i>columns</i> names the fields a request may use. A column can list its <i>values</i>, so "electronics" becomes <i>Electronics</i>.</li>
                <li><i>allow</i> lists what a request may change: <i>sort</i>, <i>filters</i>, <i>globalFilter</i>, <i>pagination</i>, <i>grouping</i>, <i>columns</i> and <i>density</i>.</li>
                <li><i>current</i> is the view now, so a follow up such as "now only under 200" keeps the last filter.</li>
                <li><i>gridAssistantAnswer(answer, &#123; columns, allow, current &#125;)</i> checks the answer and returns <i>&#123; state, outcome, reply &#125;</i>, or null for an answer of another shape.</li>
                <li><i>applyState(state)</i> on the root applies the result as if the user had done it.</li>
            </ul>
            <h3 id="ask-the-grid-the-server-route">The server route</h3>
            <p>The server builds the request with its own allowlist and returns the checked state. This example uses the Anthropic SDK; any provider that returns JSON for a JSON Schema works.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ask-the-grid-in-the-browser">In the browser</h3>
            <p>Send the text and the current view, then check the answer again with the same allowlist before applying it.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ask-the-grid-what-the-request-holds">What the request holds</h3>
            <p><i>gridAssistantRequest</i> returns <i>&#123; system, prompt, schema &#125;</i>. This is everything in them.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>What it holds</th>
                            <th>Where it comes from</th>
                            <th>Can hold values from rows or typed by the user</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>system</i></td>
                            <td>Fixed instructions, today's date as YYYY-MM-DD and the name of a time zone</td>
                            <td><i>now</i> (the current time when left out) and <i>timeZone</i> (the time zone of the runtime that calls the function when left out)</td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>system</i></td>
                            <td>For each column: <i>field</i>, <i>title</i> when it differs from the field, <i>dataType</i> (<i>string</i> when not set) and the filters of that type</td>
                            <td><i>columns</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>sort</i>: the field and the order of each sort entry</td>
                            <td><i>current</i>, when <i>allow</i> has <i>sort</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>filters</i>: the field, match mode, value and operator of each filter condition on a column in <i>columns</i></td>
                            <td><i>current</i>, when <i>allow</i> has <i>filters</i></td>
                            <td>Yes. A value is what the user typed or picked; the list of an <i>in</i> or <i>notIn</i> filter, which a set filter writes, holds cell values</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>globalFilter</i>: the search text</td>
                            <td><i>current</i>, when <i>allow</i> has <i>globalFilter</i></td>
                            <td>Yes, what the user typed</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>page</i> and <i>rows</i></td>
                            <td><i>current</i>, when <i>allow</i> has <i>pagination</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>groupRowsBy</i>: the grouped fields</td>
                            <td><i>current</i>, when <i>allow</i> has <i>grouping</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>hiddenColumns</i>: the fields of hidden columns</td>
                            <td><i>current</i>, when <i>allow</i> has <i>columns</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, current view</td>
                            <td><i>density</i></td>
                            <td><i>current</i>, when <i>allow</i> has <i>density</i></td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, column values</td>
                            <td>Each column's <i>values</i>: all of them up to 40, otherwise the first 40 and the length of the list</td>
                            <td><i>columns[].values</i></td>
                            <td>Yes, when the application fills <i>values</i> from the data</td>
                        </tr>
                        <tr>
                            <td><i>prompt</i>, request</td>
                            <td>The text as typed</td>
                            <td><i>text</i></td>
                            <td>Yes</td>
                        </tr>
                        <tr>
                            <td><i>schema</i></td>
                            <td>The fields of <i>columns</i>, the match modes of their types, and the shape of each allowed section</td>
                            <td><i>columns</i> and <i>allow</i></td>
                            <td>No</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="ask-the-grid-details">Details</h3>
            <ul>
                <li>Pass the user's <i>timeZone</i>; without it the server's own is used.</li>
                <li>Hiding columns needs <i>current</i>, because the answer keeps the widths and places of the columns.</li>
                <li>Put the route behind sign-in and a rate limit. A caller can change the allowed sections and nothing else.</li>
                <li>Read the model id from configuration, such as <i>ASSISTANT_MODEL</i>, so a model change needs no code edit.</li>
                <li>What the prompt and the check do with values, filters and pages is under <a [routerLink]="'/datagrid/reference'" fragment="ai" class="doc-link">Ask the grid details</a>.</li>
            </ul>
            <h3 id="ask-the-grid-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>gridAssistantRequest(text, options)</i></td>
                            <td>Returns <i>&#123; system, prompt, schema &#125;</i>; the schema works with strict structured outputs as it is</td>
                        </tr>
                        <tr>
                            <td><i>gridAssistantAnswer(answer, options)</i></td>
                            <td>Returns <i>&#123; state, outcome, reply &#125;</i>, or <i>null</i> for an answer of another shape</td>
                        </tr>
                        <tr>
                            <td><i>outcome</i></td>
                            <td><i>changed</i>, <i>unsupported</i> or <i>unclear</i></td>
                        </tr>
                        <tr>
                            <td><i>columns[].values</i></td>
                            <td>The values a column holds; more than 40 sends the first 40 and the length</td>
                        </tr>
                        <tr>
                            <td><i>pageSizes</i></td>
                            <td>The page sizes an answer may set; without it any size from 1 to 1,000</td>
                        </tr>
                        <tr>
                            <td><i>gridStateSchema(&#123; columns, allow &#125;)</i></td>
                            <td>The stored grid state as a schema hint; it has numeric bounds, so check its output with <i>parseGridState</i> and <i>allowedState</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="ask-the-grid-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/ai'" fragment="overview" class="doc-link">AI overview</a></li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="model-connection" class="doc-link">Model connection</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgAiAskTheGridDoc {
    readonly code1: Code = {
        typescript: `import Anthropic from '@anthropic-ai/sdk';
import { type DataGridAssistantAnswer, gridAssistantAnswer, gridAssistantRequest, parseGridState } from '@primeui/angular-datagrid';
import type { DataGridStateSection, DataGridStateSnapshot } from '@primeui/datagrid-types';

const client = new Anthropic();
const model = process.env['ASSISTANT_MODEL'] ?? '';
const allow: DataGridStateSection[] = ['sort', 'filters'];
const columns = [
    { field: 'name', title: 'Name', dataType: 'string' as const },
    { field: 'category', title: 'Category', dataType: 'string' as const, values: ['Accessories', 'Clothing', 'Electronics', 'Fitness'] },
    { field: 'price', title: 'Price', dataType: 'number' as const }
];

export async function arrange(text: string, view: unknown, timeZone?: string): Promise<DataGridAssistantAnswer | null> {
    const current = parseGridState(JSON.stringify(view)) ?? ({ version: 2 } as DataGridStateSnapshot);

    if (typeof text !== 'string' || text.length > 300) return null;

    const request = gridAssistantRequest(text, { columns, allow, current, timeZone });
    const response = await client.beta.messages.create({
        model,
        max_tokens: 1024,
        system: request.system,
        messages: [{ role: 'user', content: request.prompt }],
        output_config: { format: { type: 'json_schema', schema: request.schema } }
    });

    if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') return null;

    let answer = '';

    for (const part of response.content) if (part.type === 'text') answer += part.text;

    const checked = gridAssistantAnswer(answer, { columns, allow, current });

    return checked && { ...checked, reply: checked.reply.slice(0, 200) };
}`
    };
    readonly code2: Code = {
        typescript: `import { allowedState, type DataGridRoot, type DataGridStateSection, parseGridState } from '@primeui/angular-datagrid';

const allow: DataGridStateSection[] = ['sort', 'filters'];
const fields = ['name', 'category', 'price'];

export async function ask(grid: DataGridRoot, text: string): Promise<void> {
    const current = grid.getState(allow);
    const response = await fetch('/api/arrange', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, current }) });
    const answer = response.ok ? ((await response.json()) as { state: unknown; outcome: string; reply: string } | null) : null;
    const state = answer?.outcome === 'changed' ? parseGridState(JSON.stringify(answer.state)) : null;

    if (state) grid.applyState(allowedState(state, allow, fields));
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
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
    const view = /Current view:\\n(.*)/.exec(request.prompt)?.[1] ?? '{}';
    const asked = /Request:\\n(.*)$/.exec(request.prompt)?.[1] ?? '""';
    const answer = { ...(JSON.parse(view) as Answer), outcome: 'changed', reply: '' } as Answer;
    const text = (JSON.parse(asked) as string).toLowerCase();
    const category = CATEGORIES.find((name) => text.includes(name.toLowerCase()));
    const under = /(?:under|below|less than) (\\d+)/.exec(text);
    const over = /(?:over|above|more than) (\\d+)/.exec(text);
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssistantDemo {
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
            this.answer.set(\`Nothing changed for "\${text}": \${result.reply}\`);

            return;
        }

        this.root().applyState(result.state);
        this.answer.set(leftOut.length > 0 ? \`Applied what the page allows for "\${text}". Left out: \${leftOut.join(', ')}.\` : \`Applied "\${text}".\`);
    }

    private ask(request: DataGridAssistantRequest): Promise<string> {
        return standInModel(request);
    }
}`
    };
}
