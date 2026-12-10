import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-export-print-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>print()</i> on the root lays out every row of the view as one table and opens the browser's print dialog. In the dialog, "Save as PDF" writes a file with the header repeated on every page. Printing the page itself prints only the
                rows on screen.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>print()</i> needs <i>exportPlugin()</i>, as the other exports do.</p>
            <p>
                The demo has 500 products and a print limit of 200. <strong>Print or save as PDF</strong> prints all 500 rows. <strong>Print with the grid's limit</strong> calls <i>grid.print()</i>, which refuses, and the status line shows the
                request.
            </p>
            <h3 id="print-options">Options</h3>
            <p>
                <i>print()</i> takes the options of the other exports (<i>scope</i>, <i>selectionOnly</i>, <i>fields</i>, <i>headers</i>; see <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>) and three of
                its own:
            </p>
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
                            <td><i>title</i></td>
                            <td>printed above the table</td>
                        </tr>
                        <tr>
                            <td><i>landscape</i></td>
                            <td>prints the page across</td>
                        </tr>
                        <tr>
                            <td><i>dialog</i></td>
                            <td><i>false</i> lays the table out and returns without opening the dialog</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="print-the-print-limit">The print limit</h3>
            <p>
                <i>print()</i> has a limit, <i>printLimit</i>, 100,000 rows by default. Past it, nothing is laid out and the root emits <i>printRequest</i> with the <i>scope</i>, the number of <i>rows</i>, the <i>limit</i> and the number of
                <i>columns</i>. The application then offers what fits, such as an XLSX export or a filtered print.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="print-details">Details</h3>
            <ul>
                <li><i>landscape: true</i> prints the page across, for many columns.</li>
                <li>Prints of more than sixteen columns hold proportionally fewer rows: 160 columns leave a tenth of <i>printLimit</i>.</li>
                <li>A page with a strict <i>style-src</i> prints too, with the root's <i>nonce</i> input, or the nonce Angular was given through <i>CSP_NONCE</i>.</li>
                <li>The grid writes no PDF of its own; for a PDF built in code see <a [routerLink]="'/datagrid/export'" fragment="html-pdf" class="doc-link">the PDF plugin</a>.</li>
                <li>The returned handle and the frame are under <a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">Print details</a>.</li>
            </ul>
            <h3 id="print-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="html-pdf" class="doc-link">HTML and PDF</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportPrintDoc {
    readonly code1: Code = {
        typescript: `grid.print({ title: 'Products' });
grid.print({ scope: 'selection' });
grid.print({ title: 'Orders', landscape: true });`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [printLimit]="50000" (printRequest)="offerExcel($event)"> ... </p-data-grid-root>` };
}
