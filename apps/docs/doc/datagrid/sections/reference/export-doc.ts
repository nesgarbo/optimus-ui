import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-export-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The rules the export writers follow in cases the feature pages leave out. Start with <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a>; come here when a file does not look as expected.</p>
            <h3 id="export-excel">Excel</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel Export</a>.</p>
            <h4>Values</h4>
            <ul>
                <li>The writer stores whole numbers past 2^53, <i>bigint</i> values and long digit strings as text, keeping every digit.</li>
                <li>Dates are serial days with a <i>yyyy-mm-dd</i> format. A spreadsheet date has no time zone, so the cell holds the wall clock time.</li>
                <li>A unit or compact number <i>format</i> has no Excel counterpart and falls back to Excel's General format.</li>
                <li>Percent columns have their own column type in the writer.</li>
            </ul>
            <h4>Totals</h4>
            <ul>
                <li>The totals label goes in the first column that has no aggregate. The totals row is bold and stores the shown value with its formula.</li>
                <li>A group footer is a <i>SUBTOTAL</i> over its own group only, and a group row does not cover its footer, so no total counts a row twice.</li>
                <li>A collapsed group has no rows below it, so its row stores its aggregate as a number and the totals row counts it once.</li>
                <li>A parent of collapsed groups uses a formula for <i>sum</i>, <i>min</i> and <i>max</i>. For <i>avg</i> and <i>count</i> it stores its aggregate as a number, and so does the totals row.</li>
                <li>
                    With <i>scope: 'page'</i>, a group cut by the page subtotals the rows on the page. A footer or group row with none of its rows on the page stores its aggregate as a number. CSV and the screen still show the aggregate of the whole
                    group.
                </li>
                <li>
                    In a tree, a parent is a <i>SUBTOTAL</i> over its descendants, so the totals row counts each leaf once and matches the grid footer and the CSV. A column without an aggregate keeps the parent's own value, and the totals leave it
                    out.
                </li>
                <li>A pivot value column follows its aggregation: <i>sum</i> and <i>count</i> use <i>SUBTOTAL</i> 9, <i>min</i> and <i>max</i> use 5 and 4, and <i>avg</i>, <i>first</i>, <i>last</i> and a custom aggregation store the value.</li>
            </ul>
            <h4>Sheets and files</h4>
            <ul>
                <li>A worksheet holds 1,048,575 rows below its header. Each extra sheet repeats the header row. A group across a sheet break keeps one subtotal over both sheets, and the totals row of the last sheet counts every row once.</li>
                <li>A sheet name used twice in one workbook becomes <i>Name (2)</i>.</li>
                <li><i>xlsxSheet</i> reads its grid at that moment, so read each sheet right before writing. Strings and number formats are shared across the sheets of a workbook.</li>
                <li>
                    <i>writeXlsx</i> and <i>writeXlsxWorkbook</i> touch no DOM and take a <i>compress</i> function, so they can run in a worker. The grid deflates the archive with <i>CompressionStream</i> where the browser has it, and stores it
                    uncompressed otherwise.
                </li>
                <li>Large workbooks give the thread back between chunks of rows and while packing the archive.</li>
                <li>The limits of the grid's own writer do not apply to a custom <i>writer</i>, and whether it stores a text cell as a formula is up to it.</li>
            </ul>
            <h3 id="export-scope">Scope</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and Columns</a>.</p>
            <ul>
                <li>With no columns declared, the export takes the keys of the first row.</li>
                <li><i>exportFunction</i> is not called for an empty scope.</li>
                <li>CSV and XLSX share one header row, and XLSX numbers stay numbers with or without <i>formatted</i>.</li>
                <li>Several selected ranges go side by side when they share rows and one below the other when they share columns. Ranges that share neither are refused with an error.</li>
                <li>A footer row starts with <i>Total</i> and the group label. <i>totalLabel</i> changes it, and the export buttons use the locale's <i>total</i> label.</li>
                <li>In a tree, a selected parent writes the rolled up value its cell shows.</li>
                <li>
                    In a pivot, <i>all</i> writes what <i>view</i> writes, and a row selection is refused with an error. A failed pivot mode refuses every export with a
                    <a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">numbered error</a>.
                </li>
                <li>Open detail rows are not counted in the number of rows.</li>
                <li>Server exports use the grid's column definitions, so rows the grid has not loaded are not blank. A grouped server export has flat rows.</li>
                <li>In infinite mode <i>exportLimit</i> counts rows as they arrive; in server mode it uses <i>rowCount</i>. <i>all</i> ignores the filters.</li>
            </ul>
            <h3 id="export-csv">CSV</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV Export</a>.</p>
            <ul>
                <li>The header row is quoted the same way as the cells.</li>
                <li>Data row values go out as they are; only totals the grid computes are rounded.</li>
                <li>The formula guard also catches <i>=</i>, <i>+</i>, <i>-</i> or <i>&#64;</i> behind leading spaces, a control character or a zero width character, and a cell that starts with a tab or a line break.</li>
                <li>The grid builds the text in chunks that become the parts of the <i>Blob</i>, so a million rows do not pass through one string.</li>
                <li><i>parseCsv</i> skips a leading byte order mark and reads quoted or bare cells, doubled quotes, and <i> </i> or <i> </i> line ends.</li>
                <li><i>csvLines(input)</i> is the writer itself, a generator of chunks of text for a custom source of rows.</li>
            </ul>
            <h3 id="export-export-button">Export button</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="export-part" class="doc-link">The Export Button</a>.</p>
            <ul>
                <li>The button can be a plain label, an icon with text, or a PrimeNG button. The part draws a <i>button</i> and puts its content in it.</li>
                <li>Past <i>exportLimit</i>, <i>exported</i> does not fire.</li>
                <li><i>[download]="false"</i> builds the file without saving it, as the Preview the CSV button does.</li>
            </ul>
            <h3 id="export-html-and-pdf">HTML and PDF</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="html-pdf" class="doc-link">HTML and PDF Export</a>.</p>
            <ul>
                <li><i>exportHTML</i> resolves with <i>&#123; blob, fileName, rows, format &#125;</i> and a <i>.html</i> file name.</li>
                <li>Group rows are indented by level, and number columns are aligned to the end.</li>
                <li>Any address other than <i>http</i>, <i>https</i> and <i>mailto</i>, <i>javascript:</i> included, stays text.</li>
                <li>The demo's PDF plugin has no dependency. It lays the columns out by their widths, repeats the header on every page, aligns numbers to the end, cuts text that does not fit and numbers the pages.</li>
                <li>A letter outside Helvetica becomes its base letter or a question mark. For another alphabet, images or links, hand the plugin's rows to a library such as pdf-lib or jsPDF.</li>
            </ul>
            <h3 id="export-import">Import</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Excel Import</a>.</p>
            <ul>
                <li>The archive is unpacked with the browser's <i>DecompressionStream</i>.</li>
                <li>A date cell comes back as the day and time the sheet shows.</li>
                <li>The reader parses a run of rows at a time and gives the thread back every few milliseconds, so a full sheet does not freeze the page or sit in memory as one text.</li>
                <li><i>maxBytes</i> and <i>maxCells</i> cover the sheet itself, so a crafted file cannot keep the page busy.</li>
                <li>An entry whose size or CRC-32 does not match the archive's directory stops the import.</li>
            </ul>
            <h3 id="export-print">Print</h3>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a>.</p>
            <ul>
                <li>The table is laid out in a hidden frame, sorted, filtered and grouped, with the text the cells show.</li>
                <li><i>print()</i> returns a handle with the frame's <i>document</i>, the number of <i>rows</i> and <i>close()</i>, which removes the frame. With <i>dialog: false</i> the document can be inspected first.</li>
                <li>It returns <i>null</i> without the export plugin, outside a browser, for an empty scope, and past <i>printLimit</i>.</li>
                <li><i>printLimit</i> exists because a browser lays out a printed table in time that grows faster than its rows. The <i>limit</i> in the request is the one that applied.</li>
                <li>A <i>printLimit</i> or <i>exportLimit</i> that is not a number of zero or more, such as a bare attribute, keeps the default.</li>
                <li>The frame takes the grid's <i>locale</i>, or the page's language, as its <i>lang</i>.</li>
                <li>Printing needs no Trusted Types policy, because the grid builds the table with <i>createElement</i> and text nodes.</li>
                <li>The demo's <i>printTable</i> is about forty lines to copy for a custom layout: <i>exportCSV(&#123; formatted: true &#125;)</i> gives the rows and <i>parseCsv</i> turns them back into cells.</li>
            </ul>
            <h3 id="export-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Security</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceExportDoc {}
