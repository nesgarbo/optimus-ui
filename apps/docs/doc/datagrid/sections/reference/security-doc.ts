import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-security-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>This page lists what the grid defends against and where, and which of its behaviors a security review is likely to flag but which are safe on purpose.</p>
            <h3 id="security-cross-site-scripting">Cross-site scripting</h3>
            <p>The grid renders no markup from the data. Cells, headers and group labels are written as text nodes.</p>
            <p>
                The render path has no <i>innerHTML</i>, <i>outerHTML</i>, <i>insertAdjacentHTML</i>, <i>document.write</i>, <i>eval</i>, <i>new Function</i> or <i>bypassSecurityTrust*</i>. Search highlighting paints text ranges with the CSS Custom
                Highlight API, without inserting elements.
            </p>
            <p>The <i>pt</i> inputs pass attributes to the parts, with a few exceptions:</p>
            <ul>
                <li><i>role</i>, <i>tabindex</i>, <i>data-part</i> and <i>data-scope</i> stay the grid's, so a pass-through cannot break the structure.</li>
                <li>Event handlers given as text, such as <i>onclick</i>, are dropped, so a pass-through cannot add one.</li>
                <li><i>srcdoc</i>, URLs with an unsafe scheme (also in <i>srcset</i> and <i>background</i>) and unsafe style values are dropped.</li>
                <li>
                    The attributes that send a click to a form or a command are dropped: <i>form</i>, <i>formaction</i>, <i>formmethod</i>, <i>formenctype</i>, <i>formtarget</i>, <i>formnovalidate</i>, <i>popovertarget</i>,
                    <i>popovertargetaction</i>, <i>command</i> and <i>commandfor</i>.
                </li>
                <li><i>innerHTML</i>, <i>outerHTML</i>, <i>textContent</i>, <i>innerText</i>, <i>outerText</i> and names that are not valid attribute names are dropped.</li>
            </ul>
            <p>
                <i>class</i> and <i>style</i> are recognized in any letter case. These checks are not a sanitizer for every attribute, so do not build <i>pt</i> from untrusted data.
                <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass Through</a> lists the style values in detail.
            </p>
            <p>Two features do handle HTML. Neither puts markup from the data into the page:</p>
            <ul>
                <li>
                    <strong>Print and HTML export.</strong> Every cell text, title, group label and note goes through <i>escapeHtml</i>, which escapes <i>&amp;</i>, <i>&lt;</i>, <i>&gt;</i>, <i>"</i> and the single quote. A link in a cell is written
                    only when its address starts with <i>http:</i>, <i>https:</i> or <i>mailto:</i>; any other scheme, <i>javascript:</i> included, produces plain text. Print does not parse that table as HTML: it builds the table in the print frame
                    element by element, with <i>createElement</i> and text nodes, and refuses any tag or attribute the table does not use.
                </li>
                <li>
                    <strong>Pasted HTML.</strong> HTML on the clipboard is parsed by <i>DOMParser</i> into an inert document, where scripts do not run and nothing loads, and only the <i>textContent</i> of its table cells is read. The markup is never
                    inserted into the page.
                </li>
            </ul>
            <h3 id="security-pass-through-rules">Pass-through rules</h3>
            <ul>
                <li>A function entry receives the part as <i>instance</i>.</li>
                <li><i>mergeProps</i> as a function receives the root's entry and the part's own as attribute objects and returns the attributes to write. It runs only for parts with their own <i>pt</i>, and its result is screened the same way.</li>
                <li>The <i>ptOptions</i> defaults differ from the other PrimeUI components, where <i>mergeProps</i> is false, so the Tailwind presets' classes and the added ones are both kept.</li>
                <li>Text under an <i>on</i> name and unsafe values are dropped under every option.</li>
                <li><i>data-slot</i> and <i>data-extend</i> are plain attributes here and change nothing else.</li>
                <li>A change to <i>pt</i> or <i>ptOptions</i> is applied. <i>unstyled</i>, <i>classes</i> and <i>classPrefix</i> are read once, so a later change is not applied.</li>
                <li>The buttons of the row editor actions all take <i>rowEditorButton</i>.</li>
            </ul>
            <h3 id="security-formula-injection">Formula injection</h3>
            <p>
                A cell that starts with <i>=</i>, <i>+</i>, <i>-</i> or <i>&#64;</i>, a tab, a carriage return or a line feed, or the full width forms <i>＝</i>, <i>＋</i>, <i>－</i> and <i>＠</i>, can run as a formula in a spreadsheet. The grid
                prefixes such a cell with a single quote, as the OWASP guidance on CSV injection describes.
            </p>
            <p>
                The guard is on by default for clipboard copies (text and HTML), CSV export and HTML export. Only CSV export can change it, with <i>formulaGuard: false</i> or a function <i>(text, field) =&gt; string</i>; see
                <a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV</a>. Turn it off only for a file no spreadsheet opens.
            </p>
            <p>Printing does not apply it. Excel export writes text as string cells, and its only formulas are the <i>SUBTOTAL</i> cells the grid generates.</p>
            <p>A plain signed number such as <i>-5</i> or <i>+3.5</i> is not prefixed, so numeric columns stay numbers; <i>=1+1</i> and <i>-5+cmd</i> still are. The quote is removed again when the text is pasted back into a cell.</p>
            <h3 id="security-prototype-pollution">Prototype pollution</h3>
            <p>
                A field name from outside input is checked against <i>__proto__</i>, <i>constructor</i> and <i>prototype</i>, alone or inside a dotted path such as <i>a.__proto__.b</i>. The grid refuses such a field when it applies row changes, reads
                a row, or restores state with <i>parseGridState</i>.
            </p>
            <p><i>parseGridState</i> also drops a filter condition whose match mode is not a plain name. Merges copy own keys, so a <i>__proto__</i> key from <i>JSON.parse</i> stays an ordinary property. No regular expression is built from data.</p>
            <h3 id="security-content-security-policy">Content security policy</h3>
            <p>
                In the browser the grid sets no <i>style</i> attribute on its parts. It writes row heights and offsets through the CSSOM, which <i>style-src</i> and <i>style-src-attr</i> accept. The demos give the grid container its height with a
                <i>[style.height.px]</i> binding, which also goes through the CSSOM; a class works as well.
            </p>
            <p>
                A server render with a nonce, from the root's <i>nonce</i> input or <i>CSP_NONCE</i>, puts the layout of the grid's parts in a <i>&lt;style&gt;</i> element with that nonce. The first paint then keeps its layout under a policy that
                blocks style attributes; see <a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">Server-side rendering</a>.
            </p>
            <p>The print frame needs no inline style. Its stylesheet carries the nonce the application gives Angular through <i>CSP_NONCE</i> and indents up to 16 group levels.</p>
            <p>What a strict policy needs, in one place:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Needs</th>
                            <th>Why</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>style-src</i></td>
                            <td>The nonce the application gives Angular through <i>CSP_NONCE</i></td>
                            <td>
                                The print frame inherits the page's policy, and its stylesheet is a <i>&lt;style&gt;</i> element carrying that nonce. Without it the frame prints unstyled. A server render also carries its layout in a
                                <i>&lt;style&gt;</i> element with that nonce, which the grid removes once it mounts.
                            </td>
                        </tr>
                        <tr>
                            <td><i>style-src</i></td>
                            <td>The same nonce in <i>providePrimeNG(&#123; csp: &#123; nonce &#125; &#125;)</i></td>
                            <td>
                                The PrimeNG theme adds its own <i>&lt;style&gt;</i> elements for the design tokens and does not read <i>CSP_NONCE</i>. Without this option they are blocked, and the grid falls back to the colors of its own stylesheet.
                            </td>
                        </tr>
                        <tr>
                            <td><i>style-src-attr</i></td>
                            <td>Nothing from the grid</td>
                            <td>
                                The grid writes no <i>style</i> attribute. Angular itself writes a static <i>style="..."</i> of a template with <i>setAttribute</i> (<i>writeDirectStyle</i>, Angular 22.2), which this directive blocks; use a class, or
                                a <i>[style.x]</i> binding, which goes through the CSSOM. With a nonce on the server render the grid copies each <i>style</i> of its parts into a nonce <i>&lt;style&gt;</i> element. The first paint then keeps its
                                layout.
                            </td>
                        </tr>
                        <tr>
                            <td><i>worker-src</i></td>
                            <td><i>blob:</i>, or <i>'self'</i> with <i>workerUrl</i></td>
                            <td>Only for sorting and filtering above <i>workerThreshold</i> rows.</td>
                        </tr>
                        <tr>
                            <td><i>trusted-types</i></td>
                            <td>The names in the table below</td>
                            <td>Only where <i>require-trusted-types-for 'script'</i> is set.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The HTML file the export downloads is a standalone document with its own <i>&lt;style&gt;</i>; it is opened outside the page, so the page's policy does not apply to it.</p>
            <p>
                The compute worker for very large data starts from a blob URL by default, which needs <i>worker-src blob:</i>. Under a stricter policy, host <i>datagrid-worker.mjs</i> of <i>&#64;primeui/datagrid-core</i> at a path the application
                serves and name it:
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without a worker the grid sorts and filters in slices on the main thread, and says why once in the console. See Large data.</p>
            <h3 id="security-trusted-types">Trusted Types</h3>
            <p>
                Where a page sets <i>require-trusted-types-for 'script'</i>, the grid creates up to two policies, each when it first needs it and only if <i>trustedTypes</i> exists. List the names in <i>trusted-types</i>, or define a
                <i>default</i> policy:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Policy</th>
                            <th>Used for</th>
                            <th>Accepts</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>primeui-datagrid-paste</i></td>
                            <td>The clipboard HTML given to <i>DOMParser</i> (<i>createHTML</i>).</td>
                            <td>Only the clipboard HTML the grid passes in the same call while it reads a paste. Any other call throws.</td>
                        </tr>
                        <tr>
                            <td><i>primeui-datagrid-worker</i></td>
                            <td>The address of the worker (<i>createScriptURL</i>).</td>
                            <td>Only the address the grid starts a worker from in the same call: the blob URL it has just made from its own bundle, or the <i>workerUrl</i> option. Any other call throws.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Each policy stays inside the module that uses it; it is not stored on <i>globalThis</i> or under a <i>Symbol.for</i> key, so another script on the page cannot fetch it and make trusted values with it. The pasted HTML goes to an inert
                <i>DOMParser</i> document, and only text is read from it. Printing needs no policy: the grid assigns nothing to <i>innerHTML</i>.
            </p>
            <p>
                If the page refuses a policy, the grid says so once in the console with <i>console.error</i>, naming the policy, passes the plain string, and the browser decides. Under enforcement a paste then reads only the <i>text/plain</i> of the
                clipboard, so an HTML table that comes without text is not read, and sorting and filtering run in slices on the main thread instead of the worker.
            </p>
            <p>
                A page that loads two copies of the grid, such as two bundles that each include it, creates each name twice. The second creation fails unless the directive has <i>'allow-duplicates'</i>, and that copy falls back as above. To keep HTML
                paste and the worker in both copies under enforcement, write <i>trusted-types primeui-datagrid-paste primeui-datagrid-worker 'allow-duplicates'</i>.
            </p>
            <h3 id="security-saved-state">Saved state</h3>
            <p>
                With <i>stateKey</i> and <i>statePlugin()</i>, the grid writes the filter values to <i>localStorage</i> by default, and the search text and the keys of selected rows when those sections are on; they stay on the device after sign-out.
                <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">Personal data in saved state</a> lists what is written and how to keep it off the device.
            </p>
            <h3 id="security-limits-on-files-read">Limits on files read</h3>
            <p>A file from a user is untrusted input. Both readers refuse what a file claims before they allocate for it.</p>
            <p>
                <strong>Arrow.</strong> <i>readArrowIpc(bytes, &#123; maxRows &#125;)</i> refuses data that declares more than <i>maxRows</i> rows over all record batches, before any column is read. The default is 134,217,728 (2^27), and the error is
                <i>DataGrid error 28</i>, naming the option to raise for a trusted file.
            </p>
            <ul>
                <li>A buffer shorter than its rows, or empty under a column that claims rows, is refused.</li>
                <li>A compressed buffer is bounded by the rows of its column, so <i>maxRows</i> is the limit there too.</li>
                <li>A null type column is not expanded into per-row text.</li>
                <li>A decimal column must be 32, 64, 128 or 256 bits wide.</li>
                <li>Decoded decimals, text and every column count against <i>maxBytes</i>, shared buffers included.</li>
                <li>A file with rows but no column to read, or none that <i>columns</i> matches, is refused.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <strong>Excel.</strong> <i>readXlsx(file, &#123; maxBytes, maxCells, maxRows, signal &#125;)</i> limits what a workbook unpacks to. A crafted or damaged file throws a <i>DataGridImportError</i>; catch it and show a custom message. An
                aborted <i>signal</i> stops the import with the same error.
            </p>
            <ul>
                <li><i>maxBytes</i> is the total the archive may unpack to: 256 times the file size, at least 32 MB and at most 256 MB. A file that declares more is refused before it is inflated.</li>
                <li>A large trusted workbook can unpack past 256 MB; raise <i>maxBytes</i> for it.</li>
                <li>Parts other than the sheet and its shared strings hold 16 MB at most. The styles hold at most 65,490 cell formats and 500 number formats.</li>
                <li><i>maxCells</i> bounds the cells that hold a value and the shared strings: four per packed byte of the sheet and shared strings, from 2,000,000 to 20,000,000. A file of a few kilobytes cannot open into gigabytes of rows.</li>
                <li>Cells are counted while the sheet is read, and the error names the option to raise.</li>
                <li>Columns with no value in any row are left out.</li>
                <li><i>maxRows</i> (1,048,575 by default) leaves out the rows past it and reports them in <i>skipped</i>.</li>
                <li>A cell longer than 32,767 characters is refused before its text is decoded.</li>
                <li>Each archive entry is checked against its recorded size and CRC-32, so a damaged workbook is refused, not imported with changed values.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Reading still runs in the browser and costs time in proportion to the size of the file, so check the size of an upload before reading it if the page must stay quick.</p>
        </app-docsectiontext>
    `
})
export class DgReferenceSecurityDoc {
    readonly code1: Code = { typescript: `dataGridWorker({ workerUrl: '/assets/datagrid-worker.mjs' });` };
    readonly code2: Code = {
        typescript: `import { readArrowIpc } from '@primeui/angular-datagrid';

try {
    const { source } = readArrowIpc(await file.arrayBuffer(), { maxRows: 10_000_000 });
} catch (error) {
    console.warn(error instanceof Error ? error.message : error);
}`
    };
    readonly code3: Code = {
        typescript: `import { DataGridImportError, readXlsx } from '@primeui/angular-datagrid/io';

try {
    const { columns, rows } = await readXlsx(file, { maxBytes: 512 * 1024 * 1024, maxCells: 30_000_000 });
} catch (error) {
    if (!(error instanceof DataGridImportError)) throw error;
}`
    };
}
