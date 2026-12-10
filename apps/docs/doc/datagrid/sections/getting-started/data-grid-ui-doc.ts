import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedFirstGridFirstGridDemo } from '../../demos-live/getting-started-first-grid-first-grid-demo';
import { DgGettingStartedFirstGridGridInputsDemo } from '../../demos-live/getting-started-first-grid-grid-inputs-demo';
import { DgGettingStartedOneTagServerDataDemo } from '../../demos-live/getting-started-one-tag-server-data-demo';
import { DgGettingStartedOneTagOneTagDemo } from '../../demos-live/getting-started-one-tag-one-tag-demo';
import { DgGettingStartedOneTagCustomCellDemo } from '../../demos-live/getting-started-one-tag-custom-cell-demo';

@Component({
    selector: 'dg-getting-started-data-grid-ui-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedFirstGridFirstGridDemo, DgGettingStartedFirstGridGridInputsDemo, DgGettingStartedOneTagServerDataDemo, DgGettingStartedOneTagOneTagDemo, DgGettingStartedOneTagCustomCellDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>p-data-grid-ui</i> is a ready-made grid in one tag. It takes the rows and a <i>columns</i> array and writes the parts that <a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a> writes by hand.
                Filtering, editing, the column menu and pagination are inputs.
            </p>
            <p><i>DataGridUI</i> is the quickest start: one tag gives a working grid. The parts give full control over every element, and moving from <i>DataGridUI</i> to the parts is possible when more is needed.</p>
            <p>It covers sorting, filtering, selection, editing, pages, the column menu and server data. Grouping, tree data, row detail and export are built from the parts.</p>
            <p>It is one of the <a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">UI parts</a> and comes in PrimeOne and Tailwind presets with the same inputs.</p>
            <h3 id="data-grid-ui-copy-the-parts">Copy the parts</h3>
            <p>
                <i>p-data-grid-ui</i> is not in the <i>&#64;primeui/angular-datagrid</i> package. It is one of the UI parts, prebuilt controls such as the paginator, toolbar, column menu and sort icons (<i>DataGridUIModule</i>), each for PrimeOne and
                Tailwind. The PrimeUI CLI copies their source into the project. The grid works without them.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use <i>--ui tailwind</i> in a Tailwind app. Import the module or single parts from the output folder:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The parts bring a stylesheet. Load it after the grid styles, in <i>styles.css</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>The &#64;ui/datagrid alias</h4>
            <p>The examples import the parts as <i>&#64;ui/datagrid</i>. Point that name at the folder with a path in <i>tsconfig.json</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI Parts</a> for every part.</p>
            <h3 id="data-grid-ui-the-shortest-grid">The shortest grid</h3>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid reads each column's type from its values, so <i>price</i> sorts as a number and <i>active</i> is a boolean.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-first-grid-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Click a cell to edit it, open a header menu, or use the paginator. Remove an attribute and that feature is gone.</p>
            <h3 id="data-grid-ui-what-each-input-turns-on">What each input turns on</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>paginator</i></td>
                            <td>Pages of <i>rows</i> rows, with page buttons, a rows per page choice and a page report.</td>
                        </tr>
                        <tr>
                            <td><i>filterable</i></td>
                            <td>A filter button in every header, with match modes for the column's type.</td>
                        </tr>
                        <tr>
                            <td><i>columnMenu</i></td>
                            <td>A menu button in every header: sort, freeze, hide, resize and reset.</td>
                        </tr>
                        <tr>
                            <td><i>editable</i></td>
                            <td>Click, Enter or F2 opens an editor for the column's type. Enter saves, Escape cancels.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="data-grid-ui-editing-and-the-data">Editing and the data</h3>
            <p>With <i>editable</i>, the tag writes each edit into a new array and puts it in <i>data</i>; see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>. Bind <i>[(data)]</i> to receive it:</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With a one-way <i>[data]</i> the tag keeps the edited rows until other rows are set. <i>(cellEdit)</i> reports each change with its key, field, old value, new value and origin, so a handler can save to a server. The origin is one of:
            </p>
            <ul>
                <li><i>edit</i>: typed in a cell</li>
                <li><i>paste</i>: from the clipboard</li>
                <li><i>fill</i>: the fill handle</li>
                <li><i>replace</i>: find and replace</li>
                <li><i>undo</i> and <i>redo</i>: the history</li>
                <li><i>revert</i>: <i>revertChanges</i></li>
                <li><i>api</i>: a method call such as <i>setCellValue</i></li>
            </ul>
            <p>A save handler:</p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The demo pages by five and shows the last change from <i>(cellEdit)</i> under the grid.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-grid-inputs-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Every column is editable except the <i>dataKey</i> field and columns with <i>editable: false</i>. Editing the key column is possible with <i>editable: true</i>, but a changed key breaks selection and edits that follow the row.</p>
            <p>To change a <i>ColumnarSource</i> in place, see <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a>.</p>
            <h3 id="data-grid-ui-server-data">Server data</h3>
            <p>Give the tag a <i>dataSource</i> instead of <i>data</i> to load rows from a server. <i>getRows(request)</i> gets the row bounds, sort and filters, and returns <i>&#123; rows, rowCount &#125;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The tag installs <i>serverPlugin()</i> and draws the loading and error parts. With <i>paginator</i>, one request loads one page. See
                <a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">Server-side Data</a> for what a request carries.
            </p>
            <ul>
                <li>Keep the source in a field of the component; a new object reloads the rows.</li>
                <li>Column types are read from the first rows, so give <i>dataType</i> to set one from the start.</li>
                <li>The tag does not keep edits for server rows. Save them in <i>(cellEdit)</i>.</li>
                <li>
                    With select all, <i>selection</i> is <i>&#123; all: true, keys &#125;</i> and <i>keys</i> holds the deselected rows; see <a [routerLink]="'/datagrid/server-side'" fragment="with-features" class="doc-link">With other features</a>.
                </li>
            </ul>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-data-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="data-grid-ui-inputs">Inputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Type</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data</i></td>
                            <td>rows, <i>ColumnarSource</i>, <i>null</i></td>
                            <td>none</td>
                            <td>The rows. A two-way binding: with <i>editable</i> it receives the edited array. Leave it out with <i>dataSource</i>.</td>
                        </tr>
                        <tr>
                            <td><i>dataSource</i></td>
                            <td><i>DataGridDataSource</i></td>
                            <td>none</td>
                            <td>Loads the rows from a server through <i>getRows(request)</i>. See Server data.</td>
                        </tr>
                        <tr>
                            <td><i>dataKey</i></td>
                            <td><i>string</i> or a function</td>
                            <td>required</td>
                            <td>The field that identifies a row, or a function that makes the key for a composite one. A <i>ColumnarSource</i> needs a field name.</td>
                        </tr>
                        <tr>
                            <td><i>columns</i></td>
                            <td><i>DataGridUIColumn[]</i></td>
                            <td>required</td>
                            <td>Field names or column definitions, in the order they show. See Columns.</td>
                        </tr>
                        <tr>
                            <td><i>ariaLabel</i></td>
                            <td><i>string</i></td>
                            <td>none</td>
                            <td>The accessible name of the grid. Give it.</td>
                        </tr>
                        <tr>
                            <td><i>height</i></td>
                            <td>CSS length</td>
                            <td><i>24rem</i></td>
                            <td>The height of the scroll element; with <i>paginator</i> and no <i>height</i>, the height of the page.</td>
                        </tr>
                        <tr>
                            <td><i>paginator</i></td>
                            <td><i>boolean</i></td>
                            <td><i>false</i></td>
                            <td>Splits the rows into pages and draws the paginator. Read once, at creation.</td>
                        </tr>
                        <tr>
                            <td><i>rows</i></td>
                            <td><i>number</i></td>
                            <td><i>10</i></td>
                            <td>Rows per page. A two-way binding.</td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPageOptions</i></td>
                            <td><i>number[]</i></td>
                            <td>none</td>
                            <td>The choices the paginator offers for rows per page, for example <i>[10, 25, 50]</i>.</td>
                        </tr>
                        <tr>
                            <td><i>filterable</i></td>
                            <td><i>boolean</i></td>
                            <td><i>false</i></td>
                            <td>A filter menu in every header whose column is not <i>filterable: false</i>.</td>
                        </tr>
                        <tr>
                            <td><i>columnMenu</i></td>
                            <td><i>boolean</i></td>
                            <td><i>false</i></td>
                            <td>A menu button in every header.</td>
                        </tr>
                        <tr>
                            <td><i>editable</i></td>
                            <td><i>boolean</i></td>
                            <td><i>false</i></td>
                            <td>Cell editing, as above. Read once, at creation.</td>
                        </tr>
                        <tr>
                            <td><i>selectionMode</i></td>
                            <td><i>single</i>, <i>multiple</i>, <i>null</i></td>
                            <td><i>null</i></td>
                            <td>How a press selects rows. See <a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a>.</td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td><i>DataGridSelection</i></td>
                            <td>empty</td>
                            <td>The selected rows. A two-way binding.</td>
                        </tr>
                        <tr>
                            <td><i>checkboxSelection</i></td>
                            <td><i>boolean</i></td>
                            <td><i>false</i></td>
                            <td>A narrow first column with a checkbox in every row, and a select all checkbox in its header under <i>multiple</i>. Needs <i>selectionMode</i>. See Custom cells and a checkbox column.</td>
                        </tr>
                        <tr>
                            <td><i>plugins</i></td>
                            <td><i>DataGridPluginEntry[]</i></td>
                            <td>none</td>
                            <td>Plugins added to the defaults (sort, filter, selection) and to those <i>paginator</i> and <i>editable</i> install. Read once, at creation. Do not repeat <i>paginationPlugin()</i> or <i>editingPlugin()</i> here.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>paginator</i> and <i>editable</i> are read once, at creation. To turn one on later, recreate the tag, for example under an <i>&#64;if</i>.</p>
            <h3 id="data-grid-ui-outputs">Outputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>Emitted when</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>cellEdit</i></td>
                            <td><i>DataGridCellEditEvent&lt;Row&gt;</i></td>
                            <td>Cells changed by an edit, a paste, a fill, an undo or a redo. The tag has already written them into <i>data</i>.</td>
                        </tr>
                        <tr>
                            <td><i>dataChange</i></td>
                            <td>the new rows</td>
                            <td><i>data</i> was replaced by an edit. This is the output behind <i>[(data)]</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowsChange</i></td>
                            <td><i>number</i></td>
                            <td>The user chose another page size. This is the output behind <i>[(rows)]</i>.</td>
                        </tr>
                        <tr>
                            <td><i>selectionChange</i></td>
                            <td><i>DataGridSelection</i></td>
                            <td>The selection changed. This is the output behind <i>[(selection)]</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="data-grid-ui-columns">Columns</h3>
            <p>A column is a field name, or an object with these options. A field name alone is the same as <i>&#123; field: 'name' &#125;</i>.</p>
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
                            <td><i>field</i></td>
                            <td>The row field, or a dot path such as <i>address.city</i>.</td>
                        </tr>
                        <tr>
                            <td><i>header</i></td>
                            <td>The title. Without it, the field name in words: <i>unitPrice</i> shows as "Unit price".</td>
                        </tr>
                        <tr>
                            <td><i>dataType</i></td>
                            <td>
                                <i>string</i>, <i>number</i>, <i>date</i>, <i>boolean</i> or <i>bigint</i>. Without it, the type of the first values in the first twenty rows: a number, a boolean, a <i>Date</i> or a <i>bigint</i>; any other value is
                                text. A number column with no <i>align</i> aligns to the end.
                            </td>
                        </tr>
                        <tr>
                            <td><i>width</i>, <i>minWidth</i>, <i>maxWidth</i></td>
                            <td>Sizes in px. A column with neither <i>width</i> nor <i>flex</i> takes an equal share of the width, at least 128 px, more with the header buttons.</td>
                        </tr>
                        <tr>
                            <td><i>flex</i></td>
                            <td>A share of the free width.</td>
                        </tr>
                        <tr>
                            <td><i>sortable</i></td>
                            <td><i>false</i> removes the sort button. Every column sorts by default.</td>
                        </tr>
                        <tr>
                            <td><i>filterable</i></td>
                            <td><i>false</i> removes the filter menu while <i>filterable</i> is on.</td>
                        </tr>
                        <tr>
                            <td><i>editable</i></td>
                            <td><i>false</i> keeps the column read only while <i>editable</i> is on; <i>true</i> opens it, the key column included.</td>
                        </tr>
                        <tr>
                            <td><i>format</i></td>
                            <td>
                                How values show, through <i>Intl</i>: <i>&#123; style: 'currency', currency: 'USD' &#125;</i>, <i>&#123; style: 'percent' &#125;</i>, <i>&#123; dateStyle: 'medium' &#125;</i>. Keep one object; a new one makes a new
                                formatter.
                            </td>
                        </tr>
                        <tr>
                            <td><i>align</i></td>
                            <td><i>start</i>, <i>center</i> or <i>end</i>.</td>
                        </tr>
                        <tr>
                            <td>
                                <i>frozen</i>, <i>hidden</i>, <i>resizable</i>, <i>reorderable</i>, <i>valueGetter</i>, <i>valueFormatter</i>, <i>valueParser</i>, <i>comparator</i>, <i>aggregate</i>, <i>exportable</i>, <i>exportHeader</i>,
                                <i>exportFormat</i>
                            </td>
                            <td>As on <a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">column definitions</a>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A column that needs a header, a format or a width is an object; the rest stay field names.</p>
        </app-docsectiontext>
        <app-code [code]="code9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-one-tag-demo />
        </div>
        <app-code [code]="demo3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="data-grid-ui-custom-cells-and-a-checkbox-column">Custom cells and a checkbox column</h3>
            <p>A column can draw its cells with a template. Put an <i>ng-template</i> with <i>pDataGridUICellDef</i> inside the tag and give it the column's field. The other columns keep their text.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Input</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDataGridUICellDef</i></td>
                            <td><i>string</i></td>
                            <td>The field of the column the template draws. Import <i>DataGridUICellDef</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDataGridUICellDefOf</i></td>
                            <td>the rows</td>
                            <td>Optional. The rows of the grid, so the template checker knows the type of <i>item</i>.</td>
                        </tr>
                        <tr>
                            <td>context (<i>let-cell</i>)</td>
                            <td><i>DataGridCellTemplateContext</i></td>
                            <td><i>value</i>, the raw value; <i>formatted</i>, the grid's text for it; <i>item</i>, the row; <i>index</i>, the view index; <i>field</i>, the field.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>checkboxSelection</i> adds a first column with a checkbox per row, frozen to the start. It needs <i>selectionMode</i>. <i>multiple</i> adds a select all checkbox in the header. The column is not in <i>columns</i>; it does not sort,
                filter, resize or export and has no column menu.
            </p>
        </app-docsectiontext>
        <app-code [code]="code11" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-custom-cell-demo />
        </div>
        <app-code [code]="demo4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="data-grid-ui-what-the-tag-holds">What the tag holds</h3>
            <p><i>grid()</i> is the root, so every root method is there. Content inside the tag draws after the table, in the root.</p>
        </app-docsectiontext>
        <app-code [code]="code12" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The tag uses only public parts, so it is also where a custom grid starts: copy its template and change it. See <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI Parts</a>. Inputs it does not list,
                such as grouping, pivot or tree data, belong to the parts.
            </p>
            <h3 id="data-grid-ui-choosing-between-the-tag-and-the-parts">Choosing between the tag and the parts</h3>
            <p>
                Use the tag for rows that sort, filter, edit, select and page, with a template for any cell that needs its own markup. Start from the parts for a custom header or row, groups, trees or row detail. Moving later is a matter of copying
                the template.
            </p>
            <h3 id="data-grid-ui-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedDataGridUiDoc {
    readonly code1: Code = { command: `npx -y @primeui/cli add datagrid --framework angular --ui primeone --output-dir ./src/app/components/primeui` };
    readonly code2: Code = { typescript: `import { DataGridUI, DataGridUIModule } from './components/primeui/datagrid';` };
    readonly code3: Code = {
        typescript: `@import '@primeui/datagrid-style/themes/primeone.css';
@import '@primeui/datagrid-style/style.css';
@import './app/components/primeui/datagrid/assets/style/components.css';`
    };
    readonly code4: Code = {
        typescript: `{
    "compilerOptions": {
        "paths": {
            "@ui/datagrid": ["./src/app/components/primeui/datagrid/index.ts"]
        }
    }
}`
    };
    readonly code5: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridUI } from '@ui/datagrid';

@Component({
    selector: 'app-products',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" paginator filterable columnMenu editable />\`
})
export class Products {
    readonly products = [
        { id: 1, name: 'Bamboo Watch', price: 65, active: true },
        { id: 2, name: 'Black Watch', price: 72, active: false }
    ];
    readonly columns = ['name', 'price', 'active'];
}`
    };
    readonly code6: Code = { html: `<p-data-grid-ui [(data)]="products" dataKey="id" [columns]="columns" editable />` };
    readonly code7: Code = {
        typescript: `import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { type DataGridCellEditEvent } from '@primeui/angular-datagrid';
import { DataGridUI } from '@ui/datagrid';

interface Product {
    id: number;
    name: string;
}

@Component({
    selector: 'app-products',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [(data)]="products" dataKey="id" [columns]="columns" ariaLabel="Products" editable (cellEdit)="saveEdit($event)" />\`
})
export class Products {
    private readonly http = inject(HttpClient);
    products: readonly Product[] = [];
    readonly columns = ['name'];

    saveEdit(event: DataGridCellEditEvent<Product>): void {
        this.http.patch('/api/products', event.changes).subscribe();
    }
}`
    };
    readonly code8: Code = {
        typescript: `import { Component } from '@angular/core';
import type { DataGridDataSource } from '@primeui/angular-datagrid';
import { DataGridUI } from '@ui/datagrid';

@Component({
    selector: 'app-products',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="columns" ariaLabel="Products" paginator filterable />\`
})
export class Products {
    readonly columns = ['name', 'category', 'price'];
    readonly source: DataGridDataSource<Product> = {
        async getRows(request) {
            const response = await fetch(\`/api/products?start=\${request.start}&end=\${request.end}\`, { signal: request.signal });

            return response.json();
        }
    };
}`
    };
    readonly code9: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@ui/datagrid';

@Component({
    selector: 'app-priced',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" />\`
})
export class Priced {
    readonly products = [{ id: 1, code: 'A1', name: 'Bamboo Watch', price: 65 }];
    readonly columns: DataGridUIColumn[] = ['code', 'name', { field: 'price', header: 'Unit price', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } }];
}`
    };
    readonly code10: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridUI, DataGridUICellDef } from '@ui/datagrid';
import { Tag } from 'primeng/tag';

interface Product {
    id: number;
    name: string;
    status: string;
}

@Component({
    selector: 'app-stock',
    imports: [DataGridUI, DataGridUICellDef, Tag],
    template: \`
        <p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products">
            <ng-template pDataGridUICellDef="status" [pDataGridUICellDefOf]="products" let-cell>
                <p-tag [value]="cell.formatted" [severity]="cell.formatted === 'In stock' ? 'success' : 'warn'" />
            </ng-template>
        </p-data-grid-ui>
    \`
})
export class Stock {
    readonly products: Product[] = [
        { id: 1, name: 'Bamboo Watch', status: 'In stock' },
        { id: 2, name: 'Black Watch', status: 'Low stock' }
    ];
    readonly columns = ['name', 'status'];
}`
    };
    readonly code11: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { type DataGridSelection, EMPTY_SELECTION } from '@primeui/angular-datagrid';
import { DataGridUI } from '@ui/datagrid';

@Component({
    selector: 'app-picker',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" selectionMode="multiple" checkboxSelection [(selection)]="selection" />\`
})
export class Picker {
    readonly products = [
        { id: 1, name: 'Bamboo Watch', price: 65 },
        { id: 2, name: 'Black Watch', price: 72 }
    ];
    readonly columns = ['name', 'price'];
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}`
    };
    readonly code12: Code = {
        html: `<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" paginator>
    <p-data-grid-status-bar-ui />
</p-data-grid-ui>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI } from '@openng/optimus-ui/datagrid';

@Component({
    selector: 'data-grid-first-grid-demo',
    imports: [DataGridUI],
    template: \`<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" paginator filterable columnMenu editable />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FirstGridDemo {
    readonly products = [
        { id: 1, name: 'Bamboo Watch', category: 'Accessories', price: 65, active: true },
        { id: 2, name: 'Black Watch', category: 'Accessories', price: 72, active: true },
        { id: 3, name: 'Blue Band', category: 'Fitness', price: 79, active: false },
        { id: 4, name: 'Blue T-Shirt', category: 'Clothing', price: 29, active: true },
        { id: 5, name: 'Bracelet', category: 'Accessories', price: 15, active: true },
        { id: 6, name: 'Brown Purse', category: 'Accessories', price: 120, active: false },
        { id: 7, name: 'Chakra Bracelet', category: 'Accessories', price: 32, active: true },
        { id: 8, name: 'Galaxy Earrings', category: 'Accessories', price: 34, active: true },
        { id: 9, name: 'Game Controller', category: 'Electronics', price: 99, active: true },
        { id: 10, name: 'Gaming Set', category: 'Electronics', price: 299, active: false },
        { id: 11, name: 'Gold Phone Case', category: 'Accessories', price: 24, active: true },
        { id: 12, name: 'Green Earbuds', category: 'Electronics', price: 89, active: true }
    ];
    readonly columns = ['name', 'price', 'active'];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridCellEditEvent, DataGridUI } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-grid-inputs-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`
        <p-data-grid-ui [(data)]="rows" dataKey="id" [columns]="columns" ariaLabel="Products, five a page" height="15rem" paginator [rows]="5" [rowsPerPageOptions]="[5, 10, 25]" filterable columnMenu editable (cellEdit)="saved($event)" />
        <p aria-live="polite">{{ last() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridInputsDemo {
    rows: readonly Product[] = createProducts(60);
    readonly columns = ['name', { field: 'price', header: 'Unit price', format: { style: 'currency' as const, currency: 'USD', currencyDisplay: 'narrowSymbol' as const } }, 'quantity'];
    readonly last = signal('Edit a cell to see the change reported here.');

    saved(event: DataGridCellEditEvent<Product>): void {
        const change = event.changes[0];

        this.last.set(\`Saved \${change.field} of row \${change.key}: \${String(change.oldValue)} to \${String(change.value)}.\`);
    }
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { DataGridDataSource } from '@openng/optimus-ui/datagrid';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-data-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="columns" ariaLabel="Products loaded from a server" paginator [rows]="20" [rowsPerPageOptions]="[20, 50]" filterable />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerDataDemo {
    readonly source: DataGridDataSource<Product> = createMockServer<Product>(createProducts(1000)).dataSource;
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
    readonly demo3: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-one-tag-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products in one tag" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OneTagDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
    readonly demo4: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, DataGridUICellDef, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts, STOCK_SEVERITY, type Product } from '../data/products';

@Component({
    selector: 'data-grid-custom-cell-demo',
    imports: [DataGridUI, DataGridUICellDef, Tag],
    standalone: true,
    template: \`
        <p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with a status tag and a checkbox column" height="380px" selectionMode="multiple" checkboxSelection>
            <ng-template pDataGridUICellDef="status" [pDataGridUICellDefOf]="rows" let-cell>
                <p-tag [value]="cell.formatted" [severity]="severity[cell.formatted]" />
            </ng-template>
        </p-data-grid-ui>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomCellDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } }, { field: 'status', header: 'Stock status' }];
    readonly severity = STOCK_SEVERITY;
}`
    };
}
