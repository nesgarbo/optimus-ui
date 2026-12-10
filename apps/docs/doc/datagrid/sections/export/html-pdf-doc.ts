import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-export-html-pdf-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                HTML is a document that can be mailed, archived or embedded. A PDF is not built into the grid: the browser's print dialog saves one, see <a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a>, and a small
                plugin writes one from a button.
            </p>
            <h3 id="html-pdf-html">HTML</h3>
            <p>
                <i>exportHTML(options)</i> resolves with an HTML document of the scope: a title, a small style sheet and one table with the text the cells show. It needs <i>exportPlugin()</i> and follows
                <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Save the result with <i>downloadDataGridExport(result)</i>. <i>title</i> is the heading and the page title of the document. <i>cell</i> is called for every data cell with its <i>field</i>, its <i>value</i> and its <i>text</i>, and may
                return:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>class</i></td>
                            <td>a class on the cell, for the document's own style sheet</td>
                        </tr>
                        <tr>
                            <td><i>href</i></td>
                            <td>a link that wraps the text</td>
                        </tr>
                        <tr>
                            <td><i>note</i></td>
                            <td>the cell's <i>title</i>, shown as a tooltip</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Only <i>http</i>, <i>https</i> and <i>mailto</i> addresses become links. The grid escapes every text, so a value such as <i>&lt;script&gt;</i> shows as text and does not run.</p>
            <h3 id="html-pdf-pdf">PDF</h3>
            <p>A plugin gets the grid, so it can read the visible columns, the rows of the view and the text each cell shows. This one collects the rows as text and hands them to a supplied writer:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Rows come from the view, so the sort and the filters are already applied. A button then calls the plugin's <i>pdf()</i>.</p>
            <p>Sort by Price, then press Write the PDF and open the file. Tick Landscape and write it again.</p>
            <p>
                For a PDF without code, use <a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a> and choose "Save as PDF". See <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a> for how
                a plugin is defined.
            </p>
            <h3 id="html-pdf-details">Details</h3>
            <ul>
                <li>Without <i>title</i>, the document takes the <i>fileName</i>, then <i>Export</i>.</li>
                <li>A link is written only for <i>http</i>, <i>https</i> and <i>mailto</i> addresses.</li>
                <li>The demo's PDF plugin writes Helvetica, which covers Western European text; for other alphabets hand its rows to a PDF library that embeds a font.</li>
                <li>Layout details are under <a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">HTML and PDF details</a>.</li>
            </ul>
            <h3 id="html-pdf-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportHtmlPdfDoc {
    readonly code1: Code = {
        typescript: `import type { DataGridRoot } from '@primeui/angular-datagrid';

function html(grid: DataGridRoot) {
    return grid.exportHTML({
        title: 'Products',
        cell: ({ field, value }) => (field === 'price' && (value as number) > 500 ? { class: 'high', note: 'Above 500' } : null)
    });
}`
    };
    readonly code2: Code = {
        typescript: `import { defineDataGridPlugin } from '@primeui/angular-datagrid';

export function pdfPlugin(write: (rows: string[][]) => Blob) {
    return defineDataGridPlugin<undefined, { pdf(): Blob }>('pdf', ({ grid }) => ({
        pdf() {
            const fields = grid.columns.visible();
            const rows: string[][] = [];

            for (let i = 0; i < grid.getRowCount(); i++) if (grid.getRowKind(i) === 'data') rows.push(fields.map((field) => grid.getFormatted(i, field)));

            return write(rows);
        }
    }));
}`
    };
}
