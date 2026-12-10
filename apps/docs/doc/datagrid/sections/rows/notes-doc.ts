import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsCellNotesDemo } from '../../demos/features-rows-cell-notes-demo';

@Component({
    selector: 'dg-rows-notes-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowsCellNotesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A note is short text on one cell, such as why a price changed. The grid keeps none itself; a small plugin can, and the demo shows one.</p>
            <h3 id="notes-usage">Usage</h3>
            <p>Click the price in the third row to see its note. Click another cell, type a note and press Save; a dot marks the cell.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cell-notes-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="notes-the-plugin">The plugin</h3>
            <p><i>notesPlugin</i> keeps a text per cell in a state of its own, so the grid reads it as a signal and saves it with the rest of its state. It exposes <i>get</i> and <i>set</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The row template marks a cell that has a note: a dot for the eye, <i>title</i> for a pointer and a hidden span for a screen reader.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The form under the grid learns the active cell from <i>(activeCellChange)</i>, which emits its <i>key</i> and <i>field</i>.</p>
            <h3 id="notes-details">Details</h3>
            <ul>
                <li>Notes are saved to <i>stateKey</i> storage when <i>stateSections</i> lists <i>plugins</i>.</li>
            </ul>
            <h3 id="notes-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsNotesDoc {
    readonly code1: Code = {
        typescript: `import { type DataGridKey, dataGridSliceSignal, defineDataGridPlugin } from '@primeui/angular-datagrid';

const noteId = (key: DataGridKey, field: string) => \`\${String(key)}|\${field}\`;

export function notesPlugin() {
    return defineDataGridPlugin(
        'notes',
        (context) => {
            const cell = context.defineState<{ notes: ReadonlyMap<string, string> }>({ notes: new Map() });
            const notes = dataGridSliceSignal(context.grid, 'notes.notes', () => cell.notes);

            context.persistState({
                save: () => Object.fromEntries(cell.notes),
                restore: (value) => {
                    if (value && typeof value === 'object') cell.notes = new Map(Object.entries(value as Record<string, string>));
                }
            });

            return {
                notes,
                set(key: DataGridKey, field: string, text: string | null) {
                    const next = new Map(cell.notes);

                    if (text) next.set(noteId(key, field), text);
                    else next.delete(noteId(key, field));

                    cell.notes = next;
                    context.stateChanged();
                }
            };
        },
        { modes: ['client', 'server', 'infinite'] }
    );
}`
    };
    readonly code2: Code = {
        typescript: `@let note = notes().get(item.id + '|' + column.field);
<p-data-grid-cell [field]="column.field">
    <span [class.noted]="note" [attr.title]="note ?? null">
        {{ item[column.field] }} @if (note) {
        <span class="sr-only">, note: {{ note }}</span>
        }
    </span>
</p-data-grid-cell>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal, type Signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridActiveCell, type DataGridKey, DataGridParts, DataGridRoot, dataGridSliceSignal, defineDataGridPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

export interface NotesApi {
    readonly notes: Signal<ReadonlyMap<string, string>>;
    get(key: DataGridKey, field: string): string | undefined;
    set(key: DataGridKey, field: string, text: string | null): void;
}

const noteId = (key: DataGridKey, field: string) => \`\${String(key)}|\${field}\`;

export function notesPlugin(initial: Readonly<Record<string, string>> = {}) {
    return defineDataGridPlugin<undefined, NotesApi>(
        'notes',
        (context) => {
            const cell = context.defineState<{ notes: ReadonlyMap<string, string> }>({ notes: new Map(Object.entries(initial)) });
            const notes = dataGridSliceSignal(context.grid, 'notes.notes', () => cell.notes);

            const write = (next: ReadonlyMap<string, string>) => {
                cell.notes = next;
                context.stateChanged();
            };

            context.persistState({
                save: () => Object.fromEntries(cell.notes),
                restore: (value) => {
                    if (value && typeof value === 'object') write(new Map(Object.entries(value as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === 'string')));
                }
            });

            return {
                notes,
                get: (key, field) => cell.notes.get(noteId(key, field)),
                set(key, field, text) {
                    const next = new Map(cell.notes);

                    if (text) next.set(noteId(key, field), text);
                    else next.delete(noteId(key, field));

                    write(next);
                }
            };
        },
        { modes: ['client', 'server', 'infinite'] }
    );
}

@Component({
    selector: 'data-grid-cell-notes-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with notes on cells" (activeCellChange)="choose($event)">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.number ? 'number' : 'string'" [flex]="1">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            @for (column of columns; track column.field) {
                                @let note = notes().get(item.id + '|' + column.field);
                                <p-data-grid-cell [field]="column.field">
                                    <span [class.noted]="note" [attr.title]="note ?? null"
                                        >{{ item[column.field] }}
                                        @if (note) {
                                            <span class="sr-only">, note: {{ note }}</span>
                                        }
                                    </span>
                                </p-data-grid-cell>
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <form class="flex flex-wrap items-center gap-2 mt-3" (ngSubmit)="save()">
            <label for="cell-note" class="basis-full">{{ active() ? 'Note for ' + label() : 'Choose a cell to write a note on it' }}</label>
            <input pInputText id="cell-note" name="note" type="text" [ngModel]="draft()" (ngModelChange)="draft.set($event)" [disabled]="!active()" />
            <button pButton severity="contrast" type="submit" [disabled]="!active() || !draft().trim()">Save</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!current()" (click)="remove()">Remove</button>
            <span class="count" role="status">{{ notes().size }} notes</span>
        </form>
    \`,
    styles: \`
        .noted::before {
            display: inline-block;
            width: 0.4rem;
            height: 0.4rem;
            margin-inline-end: 0.375rem;
            vertical-align: middle;
            content: '';
            border-radius: 50%;
            background: var(--p-primary-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellNotesDemo {
    private readonly cellNotes = notesPlugin({ '3|price': 'The supplier raised this in March', '6|quantity': 'Recount on Friday' });
    readonly plugins = [this.cellNotes];
    readonly rows: Product[] = createProducts(100);
    readonly columns: { field: keyof Product; title: string; number: boolean }[] = [
        { field: 'name', title: 'Name', number: false },
        { field: 'price', title: 'Price', number: true },
        { field: 'quantity', title: 'Quantity', number: true }
    ];
    readonly active = signal<DataGridActiveCell | null>(null);
    readonly draft = signal('');
    private readonly root = viewChild.required(DataGridRoot);
    private readonly api = computed(() => this.root().engine.use(this.cellNotes)!);
    readonly notes = computed(() => this.api().notes());
    readonly current = computed(() => {
        const cell = this.active();

        return cell ? this.notes().get(noteId(cell.key, cell.field)) : undefined;
    });
    readonly label = computed(() => {
        const cell = this.active();
        const row = cell && this.rows.find((product) => product.id === cell.key);

        return cell && row ? \`\${this.columns.find((column) => column.field === cell.field)?.title ?? cell.field} of \${row.name}\` : '';
    });

    choose(cell: DataGridActiveCell | null): void {
        this.active.set(cell);
        this.draft.set(cell ? (this.api().get(cell.key, cell.field) ?? '') : '');
    }

    save(): void {
        const cell = this.active();

        if (cell && this.draft().trim()) this.api().set(cell.key, cell.field, this.draft().trim());
    }

    remove(): void {
        const cell = this.active();

        if (cell) {
            this.api().set(cell.key, cell.field, null);
            this.draft.set('');
        }
    }
}`
    };
}
