import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { contributions, DataGridParts, DataGridUIModule, defineDataGridPlugin, type DataGridInstance } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

interface CsvCopy {
    /** The column that was copied; empty for the whole view. */
    field: string;
    rows: number;
}

const COPY = 'M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z';

/** One CSV cell: a text with a comma, a quote or a line break is quoted. */
function csvCell(value: unknown): string {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The plugin of this page: it adds "Copy column as CSV" to every column menu and "Copy view as CSV" to the toolbar. */
function csvToolsPlugin(onCopy: (copy: CsvCopy) => void) {
    const copy = (grid: DataGridInstance, fields: string[], field: string): boolean => {
        const rows = grid.getRowCount();
        const lines: string[] = [];
        for (let i = 0; i < rows; i++) lines.push(fields.map((name) => csvCell(grid.getValue(i, name))).join(','));
        void navigator.clipboard?.writeText([fields.map((name) => csvCell(name)).join(','), ...lines].join('\n')).catch(() => undefined);
        onCopy({ field, rows });
        return true;
    };
    return defineDataGridPlugin('csvTools', ({ grid, registerCommand }) => {
        registerCommand('csvTools.copyColumn', ({ args }) => copy(grid, [String(args?.['field'])], String(args?.['field'])), { description: 'Copies one column as CSV text.', args: { field: 'string' } });
        registerCommand('csvTools.copyView', () => copy(grid, grid.columns.visible() as string[], ''), { description: 'Copies the visible columns of the view as CSV text.' });
        const ui = contributions(grid, 'csvTools');
        ui.locale({
            en: { copyColumn: 'Copy column as CSV', copyView: 'Copy view as CSV' },
            de: { copyColumn: 'Spalte als CSV kopieren', copyView: 'Ansicht als CSV kopieren' }
        });
        ui.add('columnMenu', { id: 'copyColumn', command: 'csvTools.copyColumn', labelKey: 'csvTools.copyColumn', icon: COPY });
        ui.add('toolbar', { id: 'copyView', command: 'csvTools.copyView', labelKey: 'csvTools.copyView', icon: COPY });
        return {};
    });
}

@Component({
    selector: 'dg-features-plugins-contributions-demo',
    imports: [DataGridParts, DataGridUIModule, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="locale() !== 'en'" [attr.aria-pressed]="locale() === 'en'" (click)="locale.set('en')">English</button>
            <button pButton type="button" severity="secondary" [outlined]="locale() !== 'de'" [attr.aria-pressed]="locale() === 'de'" (click)="locale.set('de')">Deutsch</button>
            <span class="text-sm text-muted-color" aria-live="polite">{{
                copied() ? 'Copied ' + (copied()!.field ? 'the column ' + copied()!.field : 'the view') + ': ' + copied()!.rows + ' rows' : 'Open the menu of a column or use the toolbar button.'
            }}</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [locale]="locale()" ariaLabel="Products with a plugin that adds menu items">
            <p-data-grid-toolbar-ui fileName="products" />
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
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
export class DgFeaturesPluginsContributionsDemo {
    protected readonly locale = signal('en');
    protected readonly copied = signal<CsvCopy | null>(null);
    protected readonly plugins = [csvToolsPlugin((copy) => this.copied.set(copy))];
    protected readonly rows: Product[] = createProducts(2000);
    protected readonly columns = [
        { field: 'code', title: 'Code', width: 150, dataType: undefined },
        { field: 'name', title: 'Name', width: 240, dataType: undefined },
        { field: 'category', title: 'Category', width: 160, dataType: undefined },
        { field: 'price', title: 'Price', width: 130, dataType: 'number' as const }
    ];
}
