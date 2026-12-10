import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPluginsCommandsDemo } from '../../demos/features-plugins-commands-demo';

@Component({
    selector: 'dg-toolbar-commands-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPluginsCommandsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A command is one feature of the grid with a name and arguments: <i>sort.toggle</i> with <i>&#123; field: 'price' &#125;</i> does what a press on the Price header does. One function can drive a custom toolbar, a command palette, a
                keyboard map or a language model.
            </p>
            <h3 id="commands-usage">Usage</h3>
            <p>Type to narrow the list and press a command to run it. Turn on <strong>Refuse the sort commands</strong> and the sort commands stop before they run.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-commands-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="commands-add-the-plugin-and-run-a-command">Add the plugin and run a command</h3>
            <p>Add <i>commandsPlugin()</i> to <i>plugins</i>, then run a command through the root.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>executeCommand(id, args)</i> returns <i>true</i> when the command ran. It sorts, filters, announces and records history as the same action from a header, a menu or a key does.</p>
            <h3 id="commands-the-catalog">The catalog</h3>
            <p>A command is available when its plugin is in <i>plugins</i>; the column commands need none. The ids follow <i>&lt;plugin&gt;.&lt;name&gt;</i>:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin</th>
                            <th>Commands</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sort</i></td>
                            <td><i>sort.toggle</i>, <i>sort.set</i>, <i>sort.clear</i></td>
                        </tr>
                        <tr>
                            <td><i>filter</i></td>
                            <td><i>filter.set</i>, <i>filter.clearField</i>, <i>filter.global</i>, <i>filter.query</i>, <i>filter.clear</i></td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td><i>selection.selectAll</i>, <i>selection.clear</i>, <i>selection.select</i>, <i>selection.only</i></td>
                        </tr>
                        <tr>
                            <td><i>pagination</i></td>
                            <td><i>pagination.page</i>, <i>pagination.rows</i>, <i>pagination.first</i>, <i>pagination.previous</i>, <i>pagination.next</i>, <i>pagination.last</i></td>
                        </tr>
                        <tr>
                            <td><i>group</i></td>
                            <td><i>group.by</i>, <i>group.expandAll</i>, <i>group.collapseAll</i></td>
                        </tr>
                        <tr>
                            <td><i>tree</i></td>
                            <td><i>tree.expandAll</i>, <i>tree.collapseAll</i>, <i>tree.expandTo</i></td>
                        </tr>
                        <tr>
                            <td><i>detail</i></td>
                            <td><i>detail.toggle</i>, <i>detail.set</i></td>
                        </tr>
                        <tr>
                            <td>columns</td>
                            <td><i>columns.hide</i>, <i>columns.show</i>, <i>columns.move</i>, <i>columns.width</i>, <i>columns.freeze</i></td>
                        </tr>
                        <tr>
                            <td><i>editing</i></td>
                            <td><i>editing.start</i>, <i>editing.commit</i>, <i>editing.cancel</i>, <i>editing.setValue</i></td>
                        </tr>
                        <tr>
                            <td><i>changes</i></td>
                            <td><i>changes.revert</i>, <i>changes.accept</i></td>
                        </tr>
                        <tr>
                            <td><i>frozen</i></td>
                            <td><i>frozen.set</i></td>
                        </tr>
                        <tr>
                            <td><i>search</i></td>
                            <td><i>search.find</i>, <i>search.next</i>, <i>search.previous</i>, <i>search.clear</i></td>
                        </tr>
                        <tr>
                            <td><i>export</i></td>
                            <td><i>export.csv</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="commands-list-check-and-run">List, check and run</h3>
            <p>The plugin's API, <i>grid.engine.use('commands')</i>, has these methods:</p>
            <ul>
                <li><i>list()</i> returns <i>&#123; id, plugin, description, args &#125;</i> for each command this grid can run. A palette or a language model can take its entries from it.</li>
                <li><i>can(id)</i> is <i>true</i> when the command is in the catalog and its plugin is installed.</li>
                <li><i>run(id, args)</i> runs the command and returns what its plugin returned, or <i>undefined</i> if it did not run.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="commands-arguments-are-checked">Arguments are checked</h3>
            <p>A missing argument, an unknown name or a wrong type stops the command and leaves the grid as it was, so a wrong field from a language model cannot reach it. The reason goes to <i>refused</i>, or to the console once per command.</p>
            <h3 id="commands-hooks">Hooks</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>before</i></td>
                            <td>none</td>
                            <td>Called with the id and the arguments before every command; returning <i>false</i> stops it.</td>
                        </tr>
                        <tr>
                            <td><i>after</i></td>
                            <td>none</td>
                            <td>Called with the id, the arguments and what the command returned, after it ran.</td>
                        </tr>
                        <tr>
                            <td><i>refused</i></td>
                            <td>none</td>
                            <td>Called with the id, the arguments and the reason when the arguments did not fit.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>before</i> is the place for permissions, <i>after</i> for an audit log or analytics.</p>
            <h3 id="commands-commands-of-a-custom-plugin">Commands of a custom plugin</h3>
            <p>
                A plugin registers its own commands with <i>registerCommand</i>, and they run through <i>executeCommand</i>. A command with a catalog id replaces the catalog's. See
                <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a>.
            </p>
            <h3 id="commands-details">Details</h3>
            <ul>
                <li>A template that reads <i>use('commands')</i> above the grid runs before the grid has its plugins, so read it with <i>?.</i>.</li>
            </ul>
            <h3 id="commands-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="toolbar" class="doc-link">Toolbar</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a></li>
                <li>Ask the grid</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarCommandsDoc {
    readonly code1: Code = {
        typescript: `import { commandsPlugin, DataGridRoot } from '@primeui/angular-datagrid';

export class Orders {
    readonly plugins = [commandsPlugin()];

    showOpenOrders(grid: DataGridRoot): void {
        grid.executeCommand('filter.set', { field: 'status', value: 'Open' });
        grid.executeCommand('sort.set', { sort: [{ field: 'due', order: 1 }] });
    }
}`
    };
    readonly code2: Code = {
        typescript: `import { DataGridRoot } from '@primeui/angular-datagrid';

export class Palette {
    entries(grid: DataGridRoot) {
        return (
            grid.engine
                .use('commands')
                ?.list()
                .map((command) => ({ label: command.description, id: command.id })) ?? []
        );
    }

    csv(grid: DataGridRoot): unknown {
        return grid.engine.use('commands')?.run('export.csv');
    }
}`
    };
    readonly code3: Code = {
        typescript: `import { signal } from '@angular/core';
import { commandsPlugin } from '@primeui/angular-datagrid';

export class Orders {
    readonly readOnly = signal(true);
    readonly audit: { id: string; args: unknown; at: number }[] = [];
    readonly plugins = [
        commandsPlugin({
            before: (id) => !(this.readOnly() && id.startsWith('editing.')),
            after: (id, args) => this.audit.push({ id, args, at: Date.now() })
        })
    ];
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { commandsPlugin, type DataGridCommandDescription, type DataGridSelection, DataGridUI, type DataGridUIColumn, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const SAMPLES: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
    'sort.toggle': { field: 'price' },
    'sort.set': { sort: [{ field: 'category', order: 1 }] },
    'filter.set': { field: 'category', value: 'Clothing', matchMode: 'equals' },
    'filter.clearField': { field: 'category' },
    'filter.global': { value: 'blue' },
    'selection.select': { keys: [1, 2, 3] },
    'selection.only': { key: 5 },
    'pagination.page': { page: 3 },
    'pagination.rows': { rows: 50 },
    'columns.hide': { field: 'category' },
    'columns.show': { field: 'category' },
    'columns.move': { field: 'price', position: 0 },
    'columns.width': { field: 'name', width: 320 },
    'columns.freeze': { field: 'code', frozen: 'start' }
};

@Component({
    selector: 'data-grid-commands-demo',
    imports: [DataGridUI, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: \`
        <div class="flex flex-col gap-3">
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText type="search" class="w-72 max-w-full" placeholder="Find a command" aria-label="Find a command" [ngModel]="query()" (ngModelChange)="query.set($event)" />
                <label class="flex items-center gap-2 text-sm"><p-checkbox [binary]="true" [ngModel]="locked()" (ngModelChange)="locked.set($event)" /> Refuse the sort commands</label>
                <span class="basis-full min-h-6 text-sm text-muted-color tabular-nums" role="status">{{ log() }}</span>
                <span class="inline-block min-w-32 text-sm text-muted-color tabular-nums">{{ selection().all ? 'Every row' : selection().keys.size }} selected</span>
            </div>
            <ul class="m-0 flex h-40 list-none flex-wrap content-start gap-2 overflow-auto p-0" aria-label="Commands of this grid">
                @for (command of shown(); track command.id) {
                    <li>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [title]="command.description" (click)="run(command)">
                            <code>{{ command.id }}</code>
                        </button>
                    </li>
                }
            </ul>
            <p-data-grid-ui #ui [data]="rows" dataKey="id" [columns]="columns" [plugins]="plugins" height="20rem" ariaLabel="Products driven by commands" [paginator]="true" [(rows)]="pageRows" selectionMode="multiple" [(selection)]="selection" />
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommandsDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number', align: 'end' }];
    readonly pageRows = signal(20);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly query = signal('');
    readonly locked = signal(false);
    readonly log = signal('Press a command.');
    readonly plugins = [
        commandsPlugin({
            before: (id) => !(this.locked() && id.startsWith('sort.')),
            after: (id, args) => this.log.set(\`Ran \${id} \${Object.keys(args).length > 0 ? JSON.stringify(args) : ''}\`),
            refused: (id, _args, reason) => this.log.set(\`Did not run \${id}: \${reason}\`)
        })
    ];

    private readonly ui = viewChild.required<DataGridUI<Product>>('ui');
    private readonly commands = computed(() => this.ui().grid().engine.use('commands')?.list() ?? []);
    protected readonly shown = computed(() => {
        const query = this.query().trim().toLowerCase();

        return this.commands().filter((command) => (command.id in SAMPLES || Object.keys(command.args).length === 0) && (query === '' || command.id.toLowerCase().includes(query) || command.description.toLowerCase().includes(query)));
    });

    protected run(command: DataGridCommandDescription): void {
        const ran = this.ui().grid().executeCommand(command.id, SAMPLES[command.id]);

        if (!ran) this.log.set(\`\${command.id} did not run.\`);
    }
}`
    };
}
