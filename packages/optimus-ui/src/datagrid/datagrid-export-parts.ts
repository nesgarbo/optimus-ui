import { ChangeDetectionStrategy, Component, Directive, booleanAttribute, computed, forwardRef, inject, input, output, signal, type Signal } from '@angular/core';
import type { DataGridCsvOptions, DataGridExportApi, DataGridExportOptions, DataGridExportResult, DataGridExportScope, DataGridHtmlOptions, DataGridKey, DataGridXlsxOptions } from '@openng/optimus-ui/types/datagrid';
import { downloadDataGridExport } from './core';
import { DATA_GRID_CELL_CONTEXT, DATA_GRID_CONTEXT, type DataGridRootContext } from './datagrid-context';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The export button and the print function.
 *
 * @module datagrid-export-parts
 */

/** The root of the grid a custom part sits in, to call its methods (`exportCSV`, `print`, `clearSelection`...). Call it in an injection context. */
export function injectDataGrid(): DataGridRootContext {
    const context = inject(DATA_GRID_CONTEXT, { optional: true });
    if (!context) throw new Error('injectDataGrid() works only inside p-data-grid-root.');
    return context;
}

/** The cell a component sits in, as signals that follow the row the cell shows now, even while the user scrolls. */
export interface DataGridInjectedCell<T = unknown> {
    /** The field of the cell. */
    readonly field: Signal<string>;
    /** The text the grid shows, copies and exports for the cell, through the format of the column. */
    readonly formatted: Signal<string>;
    /** The position of the row in the view. */
    readonly index: Signal<number>;
    /** The row object; `undefined` for a columnar source without row objects. */
    readonly item: Signal<T>;
    /** The key of the row the cell shows now. */
    readonly key: Signal<DataGridKey>;
    /** The value of the cell, through the `valueGetter` of the column. */
    readonly value: Signal<unknown>;
}

/** The cell a custom component inside `p-data-grid-cell` sits in. Call it in an injection context. */
export function injectDataGridCell<T = unknown>(): DataGridInjectedCell<T> {
    const context = inject(DATA_GRID_CELL_CONTEXT, { optional: true });
    if (!context) throw new Error('injectDataGridCell() works only inside p-data-grid-root, in a p-data-grid-cell.');
    return context as unknown as DataGridInjectedCell<T>;
}

/** Printable table laid out in a hidden frame. */
export interface DataGridPrintHandle {
    /** Closes and removes the frame. */
    close(): void;
    /** The frame's document, laid out. */
    readonly document: Document;
    /** Rows the table holds, group rows included. */
    readonly rows: number;
}

/** Options `print` takes on top of the options of the other exports. */
export interface DataGridPrintCallOptions extends DataGridExportOptions {
    /** `false` lays the table out and returns without opening the dialog. */
    dialog?: boolean;
    /** Prints the page across. */
    landscape?: boolean;
    /** Printed above the table. */
    title?: string;
}

/**
 * Prints the rows of the scope as one table from a hidden frame, with the header repeated on every page. Past `printLimit` nothing is laid out and the
 * root emits `printRequest`; the function then returns null.
 *
 * @internal
 */
export function dataGridPrint(root: DataGridRootContext, api: DataGridExportApi, options?: DataGridPrintCallOptions): DataGridPrintHandle | null {
    const { dialog = true, landscape = false, title, ...rest } = options ?? {};
    const printed = api.printable({ ...rest, ...(title !== undefined ? { title } : {}) } as DataGridExportOptions);
    if (!printed.html) return null;
    const host = root.el.nativeElement as HTMLElement;
    const doc = host.ownerDocument;
    const frame = doc.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.title = title ?? 'Print';
    frame.style.cssText = 'position: fixed; width: 0; height: 0; border: 0; inset-inline-start: -9999px; top: 0;';
    doc.body.appendChild(frame);
    const target = frame.contentDocument as Document;
    const nonce = root.nonce() ?? doc.querySelector<HTMLElement>('style[nonce], script[nonce]')?.getAttribute('nonce') ?? undefined;
    let html = printed.html;
    if (landscape) {
        const style = `<style${nonce ? ` nonce="${nonce}"` : ''}>@page{size:landscape}</style>`;
        html = html.includes('</head>') ? html.replace('</head>', `${style}</head>`) : style + html;
    }
    target.open();
    target.write(html);
    target.close();
    let returnTo: HTMLElement | null = dialog ? (doc.activeElement as HTMLElement | null) : null;
    while (returnTo?.shadowRoot?.activeElement) returnTo = returnTo.shadowRoot.activeElement as HTMLElement;
    let closed = false;
    const close = (): void => {
        if (closed) return;
        closed = true;
        doc.defaultView?.removeEventListener('focus', close);
        const frameFocused = doc.activeElement === frame;
        frame.remove();
        if (returnTo?.isConnected && (frameFocused || doc.activeElement === doc.body)) returnTo.focus({ preventScroll: true });
    };
    const handle: DataGridPrintHandle = { close, document: target, rows: printed.rows };
    if (dialog) {
        const view = frame.contentWindow;
        view?.addEventListener('afterprint', close, { once: true });
        view?.focus();
        view?.print();
        // The dialog of a browser that never fires `afterprint` closes the frame when the window takes the focus back.
        setTimeout(() => !closed && doc.defaultView?.addEventListener('focus', close, { once: true }));
    }
    return handle;
}

/** The shared code of `p-data-grid-export` and `[pDataGridExport]`: a button that exports the grid and saves the file. */
@Directive({
    selector: '[pDataGridExport]',
    standalone: true,
    exportAs: 'pDataGridExport',
    host: {
        '[attr.data-format]': 'format()',
        '[attr.data-busy]': 'busy() ? "" : null',
        '[attr.aria-busy]': 'busy() ? "true" : null',
        '[attr.aria-disabled]': 'busy() ? "true" : null',
        '(click)': 'onHostClick($event)'
    }
})
export class DataGridExportDirective extends DataGridPartBase {
    readonly partName = 'export';

    /** Fields to export, in this order; the visible columns when unset. @group Props */
    readonly fields = input<readonly string[] | undefined>(undefined);
    /** File name without an extension, `download` when unset. @group Props */
    readonly fileName = input<string | undefined>(undefined);
    /** File format, `csv` by default. @group Props */
    readonly format = input<'csv' | 'xlsx'>('csv');
    /** Whether to write the cell text as the grid shows it. @group Props */
    readonly formatted = input(false, { transform: booleanAttribute });
    /** Header text by field, in place of the column titles. @group Props */
    readonly headers = input<Readonly<Record<string, string>> | undefined>(undefined);
    /** The header row holds the column titles (`title`, the default) or the field names (`field`). @group Props */
    readonly headerText = input<'title' | 'field' | undefined>(undefined);
    /** Which rows to export, `view` by default. @group Props */
    readonly scope = input<DataGridExportScope | undefined>(undefined);
    /** Alias of `scope="selection"`. @group Props */
    readonly selectionOnly = input(false, { transform: booleanAttribute });
    /** Separator between the values of a CSV row, a comma by default. @group Props */
    readonly separator = input<string | undefined>(undefined);
    /** Name of the worksheet in an XLSX file. @group Props */
    readonly sheetName = input<string | undefined>(undefined);
    /** A bold totals row in the workbook. @group Props */
    readonly totals = input(false, { transform: booleanAttribute });
    /** Whether the browser downloads the file when it is ready. @group Props */
    readonly download = input(true, { transform: booleanAttribute });
    /** The file is ready. @group Emits */
    readonly exported = output<DataGridExportResult>();

    /** True while the file is being written. */
    readonly busy = signal(false);

    /** The export options of the inputs. */
    protected readonly options = computed<DataGridCsvOptions & DataGridXlsxOptions>(() => {
        const options: DataGridCsvOptions & DataGridXlsxOptions = {};
        if (this.fields()) options.fields = this.fields() as readonly string[];
        if (this.fileName() !== undefined) options.fileName = this.fileName() as string;
        if (this.formatted()) options.formatted = true;
        if (this.headers()) options.headers = this.headers() as Readonly<Record<string, string>>;
        if (this.headerText()) options.headerText = this.headerText() as 'title' | 'field';
        if (this.scope()) options.scope = this.scope() as DataGridExportScope;
        if (this.selectionOnly()) options.selectionOnly = true;
        if (this.format() === 'csv' && this.separator() !== undefined) options.separator = this.separator() as string;
        if (this.format() === 'xlsx') {
            if (this.sheetName() !== undefined) options.sheetName = this.sheetName() as string;
            if (this.totals()) options.totals = true;
        }
        return options;
    });

    /** Writes the file, hands it to `(exported)` and saves it unless `download` is false. An empty scope resolves with null. */
    async run(_event?: Event): Promise<DataGridExportResult | null> {
        if (this.busy()) return null;
        this.busy.set(true);
        try {
            const options = this.options();
            const result = await (this.format() === 'xlsx' ? this.grid.exportXLSX(options as DataGridXlsxOptions) : this.grid.exportCSV(options as DataGridCsvOptions));
            if (result) {
                this.exported.emit(result);
                if (this.download()) downloadDataGridExport(result);
            }
            return result;
        } finally {
            this.busy.set(false);
        }
    }

    /** A click on a host that is not the tag runs the export; the tag runs it from its button. @internal */
    protected onHostClick(event: Event): void {
        if (this.host.nativeElement.tagName.toLowerCase() === 'p-data-grid-export') return;
        void this.run(event);
    }
}

/**
 * A button that writes the rows of the grid to a CSV or Excel file and saves it. Its content is the label. It needs `exportPlugin()`.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-export',
    standalone: true,
    exportAs: 'pDataGridExport',
    template: `<button
        type="button"
        data-scope="datagrid"
        data-part="export-button"
        [class]="grid.partClassOf('export-button')"
        [attr.aria-busy]="busy() ? 'true' : null"
        [attr.aria-disabled]="busy() ? 'true' : null"
        [attr.data-busy]="busy() ? '' : null"
        (click)="run($event)"
    >
        <ng-content />
    </button>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridExportDirective, useExisting: forwardRef(() => DataGridExport) }]
})
export class DataGridExport extends DataGridExportDirective {}

/** Options an HTML export takes, as the root's `exportHTML`. */
export type { DataGridHtmlOptions };
