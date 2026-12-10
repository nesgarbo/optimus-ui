import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-editing-editor-components-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">Custom editors</a> puts one PrimeNG control in a cell. This page covers a custom component as the editor, editors for other kinds of value, and the two parts
                that write the display and the editor as elements. In every editor the cell shows <i>value</i> and calls <i>set</i> with the new value, and the grid handles Enter, Tab and Escape.
            </p>
            <h3 id="editor-components-a-custom-component">A custom component</h3>
            <p>
                The demo puts a star rating that the application wrote next to PrimeNG MultiSelect, AutoComplete and ToggleSwitch. The rating knows nothing of the grid: it takes <i>value</i> and emits the new one, and the template passes that to
                <i>set</i>.
            </p>
            <p>The rating is a <i>role="slider"</i>, so the arrows change it and Enter and Tab stay with the grid. The Tags editor is written with the two templates.</p>
            <p>Click a Rating or Tags cell to open its editor.</p>
            <h3 id="editor-components-editors-for-every-kind-of-value">Editors for every kind of value</h3>
            <p>Each editable column below has an editor of its own kind. The grid hands each one <i>value</i>, <i>set</i> and the row as <i>item</i>, and the change is written in <i>(cellEdit)</i>.</p>
            <ul>
                <li><strong>A date range.</strong> PrimeNG DatePicker with <i>selectionMode="range"</i> sets an array of two dates.</li>
                <li><strong>A radio group.</strong> Three RadioButtons named after the row, so each row's group is its own.</li>
                <li>
                    <strong>An upload to a server.</strong> FileUpload with <i>customUpload</i> sends the file and calls <i>set</i> with the name the server answers with. The demo waits instead of calling a server; post the file with
                    <i>HttpClient</i> there.
                </li>
                <li><strong>Dependent lists.</strong> The city editor reads the row's country from <i>item</i> and offers only that country's cities. When the country changes, <i>(cellEdit)</i> also moves the city to one of the new country.</li>
                <li><strong>Options from a server.</strong> Each keystroke in the assignee filter asks the server for matches, and Load more asks for the next page.</li>
                <li>
                    <strong>Rich text.</strong> The PrimeUI TextEditor edits the notes as HTML. Enter makes a new line there, so the template stops Enter from reaching the grid; Tab or a click outside commits. The display template shows the text
                    without its tags.
                </li>
            </ul>
            <p>Scroll the grid sideways to reach the later columns.</p>
            <h3 id="editor-components-display-and-content-as-elements">Display and content as elements</h3>
            <p>Place <i>p-data-grid-cell-editor-display</i> and <i>p-data-grid-cell-editor-content</i> inside the editor. The display part shows its content while the cell is not edited and the content part while it is.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Through a template reference, each part exposes:</p>
            <ul>
                <li>The content part: <i>value()</i>, <i>set(value)</i>, <i>commit()</i>, <i>cancel()</i>, <i>error()</i>, <i>checking()</i> and <i>errorId</i>.</li>
                <li>The display part: <i>value()</i> and <i>formatted()</i>.</li>
            </ul>
            <p>
                Angular creates projected content with the cell, whether or not the cell is ever edited. For a costly control, such as a Select with many options, keep <i>pDataGridCellEditorContentDef</i>, whose template exists only while the cell
                edits. The two ways mix: a display part with a content template works.
            </p>
            <h3 id="editor-components-popups-of-an-editor">Popups of an editor</h3>
            <p>
                A control with a popup, such as a date picker, a select or an autocomplete, often renders its list outside the cell. The grid counts a node as part of the editor when it is inside the editor, or inside the element that a control of
                the editor names with <i>aria-controls</i> or <i>aria-owns</i>. The header and filter field of a panel count too. Focus and clicks there keep the edit open.
            </p>
            <p>Check that the attribute holds the <i>id</i> of the popup; a custom control has to set it itself. Without it, a click in the popup commits the cell edit before the choice arrives.</p>
            <h3 id="editor-components-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="row" class="doc-link">Row edit</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingEditorComponentsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-cell field="name">
    <p-data-grid-cell-editor>
        <p-data-grid-cell-editor-display #display="pDataGridCellEditorDisplay">
            <strong>{{ display.formatted() }}</strong>
        </p-data-grid-cell-editor-display>
        <p-data-grid-cell-editor-content #content="pDataGridCellEditorContent">
            <input type="text" aria-label="Name" [value]="content.value()" (input)="content.set($any($event.target).value)" />
        </p-data-grid-cell-editor-content>
    </p-data-grid-cell-editor>
</p-data-grid-cell>`
    };
}
