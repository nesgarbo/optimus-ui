import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-export-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>readXlsx(file)</i> turns one sheet of an Excel workbook into <i>columns</i> and <i>rows</i> for the grid. Use it to preview an uploaded spreadsheet before importing it. The file never leaves the page and no library is needed.</p>
            <p>Switch sheets with the Sheet buttons, or press Open an Excel file to read another file.</p>
            <h3 id="import-read-a-file-into-a-grid">Read a file into a grid</h3>
            <p>
                <i>readXlsx</i> accepts a <i>File</i>, a <i>Blob</i>, an <i>ArrayBuffer</i> or a <i>Uint8Array</i>. It resolves with <i>columns</i> (grid column definitions) and <i>rows</i> (objects keyed by field), to bind to <i>[columns]</i> and
                <i>[data]</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Imported rows rarely carry a key of their own, so <i>dataKey</i> takes a function that answers the row's position in the sheet.</p>
            <h3 id="import-how-cells-are-read">How cells are read</h3>
            <ul>
                <li>The first row with a value names the columns. <i>Product name</i> becomes the field <i>product_name</i>, and a repeated name gets <i>_2</i>.</li>
                <li>Numbers, booleans and dates keep their type.</li>
                <li>A formula gives the value Excel stored with it. An error cell and an empty cell are <i>null</i>.</li>
                <li>A column whose cells hold one type gets that <i>dataType</i>. A column of mixed types becomes text.</li>
            </ul>
            <h3 id="import-options">Options</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sheet</i></td>
                            <td>the sheet to read, by name or by position from 0; the first sheet by default</td>
                        </tr>
                        <tr>
                            <td><i>header</i></td>
                            <td><i>false</i> names the columns by their letters instead of the first row</td>
                        </tr>
                        <tr>
                            <td><i>maxRows</i></td>
                            <td>stops reading early; <i>skipped</i> in the result counts what was left out. 1,048,575 by default</td>
                        </tr>
                        <tr>
                            <td><i>maxBytes</i></td>
                            <td>refuses a file that would unpack past it. By default 256 times the size of the file, at least 32 MB and at most 256 MB</td>
                        </tr>
                        <tr>
                            <td><i>maxCells</i></td>
                            <td>refuses a sheet whose rows times its columns with a value pass it. By default four cells for each packed byte of the parts that are read, the sheet and the shared strings, at least 2 million and at most 20 million</td>
                        </tr>
                        <tr>
                            <td><i>signal</i></td>
                            <td>an <i>AbortSignal</i>; the import stops with a <i>DataGridImportError</i> once it aborts</td>
                        </tr>
                        <tr>
                            <td><i>yield</i></td>
                            <td>how the reader gives the thread back; a zero timeout by default</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The result also has <i>sheet</i>, the name of the sheet that was read, and <i>sheets</i>, the names of every sheet in order, for a sheet picker like the one in the demo.</p>
            <h3 id="import-bad-files">Bad files</h3>
            <p>A file the reader cannot use, such as one that is not a workbook, is damaged, or passes a limit, throws <i>DataGridImportError</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Its <i>code</i> is the DataGrid error code, such as 134 for a file that is not a ZIP archive, which allows a custom message for each case; the
                <a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">error table</a> lists the codes. Validate the rows before sending them to a server.
            </p>
            <h3 id="import-details">Details</h3>
            <ul>
                <li>With <i>header: false</i>, the columns are named by their letters.</li>
                <li>A cell is a date when its number format is one, in both the 1900 and 1904 date systems.</li>
                <li>Empty rows between rows with values count against <i>maxCells</i>.</li>
                <li>A damaged file stops with a <i>DataGridImportError</i> that says so.</li>
                <li>The fixed size limits are under <a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Limits on files read</a>.</li>
            </ul>
            <h3 id="import-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportImportDoc {
    readonly code1: Code = {
        typescript: `import { signal } from '@angular/core';
import { type DataGridColumnDef } from '@primeui/angular-datagrid';
import { readXlsx } from '@primeui/angular-datagrid/io';

export class ImportPage {
    readonly columns = signal<DataGridColumnDef[]>([]);
    readonly rows = signal<Record<string, unknown>[]>([]);
    private keys = new WeakMap<object, number>();
    readonly keyOf = (row: unknown) => this.keys.get(row as object) ?? -1;

    async open(file: File): Promise<void> {
        const { columns, rows } = await readXlsx(file);

        this.keys = new WeakMap(rows.map((row, index) => [row, index]));
        this.columns.set(columns);
        this.rows.set(rows);
    }
}`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="rows()" [dataKey]="keyOf" ariaLabel="Imported sheet">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    @for (column of columns(); track column.field) {
                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType">
                        <p-data-grid-thead-title>{{ column.header }}</p-data-grid-thead-title>
                    </p-data-grid-thead-cell>
                    }
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            ...</p-data-grid-table
        ></p-data-grid-table-container
    ></p-data-grid-root
>`
    };
    readonly code3: Code = {
        typescript: `import { DataGridImportError, readXlsx } from '@primeui/angular-datagrid/io';

async function load(file: File) {
    try {
        return await readXlsx(file);
    } catch (error) {
        if (error instanceof DataGridImportError) return null;

        throw error;
    }
}`
    };
}
