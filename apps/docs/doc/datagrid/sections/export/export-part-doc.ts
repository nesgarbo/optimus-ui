import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-export-export-part-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>p-data-grid-export</i> is a button that writes the grid's rows to a file and saves it. Its content is the label. It needs <i>exportPlugin()</i> in the root's <i>plugins</i>; see
                <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The first button saves <i>products.csv</i>, the second <i>products.xlsx</i> with a worksheet named Products and a bold totals row.</p>
            <h3 id="export-part-inputs">Inputs</h3>
            <p>
                The button takes the export options of <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a> as inputs: <i>scope</i>, <i>selectionOnly</i>, <i>fields</i>, <i>headers</i>, <i>headerText</i>,
                <i>formatted</i>, <i>fileName</i> and <i>separator</i> (CSV only). On top of those it has:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>format</i></td>
                            <td><i>csv</i></td>
                            <td><i>csv</i> or <i>xlsx</i></td>
                        </tr>
                        <tr>
                            <td><i>sheetName</i></td>
                            <td>none</td>
                            <td>the worksheet's name in an XLSX file</td>
                        </tr>
                        <tr>
                            <td><i>totals</i></td>
                            <td><i>false</i></td>
                            <td>a bold totals row in the workbook; see <a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a></td>
                        </tr>
                        <tr>
                            <td><i>download</i></td>
                            <td><i>true</i></td>
                            <td><i>false</i> saves nothing and only hands the file over</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="export-part-keep-the-file-instead-of-saving-it">Keep the file instead of saving it</h3>
            <p>
                <i>(exported)</i> emits the same result an export method resolves with: <i>&#123; blob, fileName, rows, format &#125;</i>. With <i>[download]="false"</i> the browser saves nothing, which turns the button into a way to produce a file
                for an upload or a preview.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="export-part-ready-made-buttons">Ready-made buttons</h3>
            <p>
                <i>DataGridExportUI</i> (<i>p-data-grid-export-ui</i>) in the PrimeOne and Tailwind presets draws a CSV button and an Excel button. It takes <i>scope</i> (<i>view</i> by default), <i>fileName</i> (<i>export</i> by default) and
                <i>totals</i>, a totals row in the workbook that is on by default. See <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>.
            </p>
            <h3 id="export-part-a-custom-element">A custom element</h3>
            <p>If the markup must be a custom element, put the <i>pDataGridExport</i> directive from <i>&#64;primeui/angular-datagrid/primitive</i> on it. The directive takes the same inputs and output, and a click on the host runs the export.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="export-part-details">Details</h3>
            <ul>
                <li>While a file is being written the button has <i>aria-busy</i>, <i>aria-disabled</i> and <i>data-busy</i>, and a second press does nothing.</li>
                <li>The grid announces the finished file with the <i>exportReady</i> label.</li>
                <li>Past the root's <i>exportLimit</i> nothing is written and the root emits <i>exportRequest</i>.</li>
                <li>
                    Style the button with <i>pt</i>: a <i>root</i> entry for the host and a <i>button</i> entry for the <i>button</i> inside it; see
                    <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a>.
                </li>
                <li>For a button the part does not draw, call <i>exportCSV</i> or <i>exportXLSX</i> on the root.</li>
            </ul>
            <h3 id="export-part-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportExportPartDoc {
    readonly code1: Code = { html: `<p-data-grid-export format="csv" fileName="products">Export CSV</p-data-grid-export> <p-data-grid-export format="xlsx" fileName="products" sheetName="Products" [totals]="true">Export Excel</p-data-grid-export>` };
    readonly code2: Code = { html: `<p-data-grid-export format="csv" [fields]="['name', 'category', 'price']" [download]="false" (exported)="preview($event)">Preview the CSV</p-data-grid-export>` };
    readonly code3: Code = {
        typescript: `export class CsvPreview {
    readonly text = signal('');

    async preview(result: DataGridExportResult): Promise<void> {
        this.text.set(await result.blob.text());
    }
}`
    };
    readonly code4: Code = { html: `<button pDataGridExport format="csv" fileName="products" class="my-button">Export CSV</button>` };
}
