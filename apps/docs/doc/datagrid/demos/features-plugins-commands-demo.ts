import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPluginsCommandsDemo {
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
            after: (id, args) => this.log.set(`Ran ${id} ${Object.keys(args).length > 0 ? JSON.stringify(args) : ''}`),
            refused: (id, _args, reason) => this.log.set(`Did not run ${id}: ${reason}`)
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

        if (!ran) this.log.set(`${command.id} did not run.`);
    }
}
