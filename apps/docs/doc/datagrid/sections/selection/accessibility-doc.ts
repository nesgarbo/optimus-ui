import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-selection-accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="accessibility-what-is-built-in">What is built in</h3>
            <ul>
                <li><strong>State.</strong> A selected row has <i>aria-selected="true"</i> and <i>data-selected</i>, and so does a selected cell in cell and range mode. The table has <i>aria-multiselectable="true"</i> in multiple mode.</li>
                <li>
                    <strong>Keyboard.</strong> The grid is one tab stop and arrow keys move the active cell. Space selects the row, Shift with an arrow extends the selection, Ctrl or Cmd with A selects all, and Ctrl or Cmd with Space selects a column
                    in a range grid.
                </li>
                <li>
                    <strong>Controls.</strong> A checkbox or radio from <i>p-data-grid-selection-checkbox-ui</i> is named for its row, "Select row Bamboo Watch", from the first data column, and "Select all rows" in the header. A row that
                    <i>rowSelectable</i> refuses has a disabled control with <i>aria-disabled</i>.
                </li>
                <li><strong>Announcements.</strong> After the selection changes and rests for a moment, the live region announces the count: "3 selected", or "Selection cleared". For cells and ranges the count is of cells.</li>
            </ul>
            <p>A selection written from code, written to the model, is not announced.</p>
            <h3 id="accessibility-translating-the-texts">Translating the texts</h3>
            <p>The texts are keys of the <i>localeText</i> input of the root:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Default</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>selectedCount</i></td>
                            <td><i>&#123;count&#125; selected</i></td>
                            <td>The announcement; a plural label with a text per plural form</td>
                        </tr>
                        <tr>
                            <td><i>selectedNone</i></td>
                            <td><i>Selection cleared</i></td>
                            <td>The announcement for an empty selection</td>
                        </tr>
                        <tr>
                            <td><i>selectRow</i></td>
                            <td><i>Select row</i></td>
                            <td>The name of a row's control when the row has no text</td>
                        </tr>
                        <tr>
                            <td><i>selectNamedRow</i></td>
                            <td><i>Select row &#123;value&#125;</i></td>
                            <td>The name of a row's control; <i>&#123;value&#125;</i> is the first data column</td>
                        </tr>
                        <tr>
                            <td><i>selectAll</i></td>
                            <td><i>Select all rows</i></td>
                            <td>The name of the select all control in the header</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-custom-controls">Custom controls</h3>
            <p>
                A control built inside <i>p-data-grid-selection</i> needs a name. Use the <i>label()</i> the part provides, as <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a> does, and put
                <i>tabindex="-1"</i> on it. If a custom selected look replaces the default, keep a contrast of 3:1 against the row background and do not rely on color alone.
            </p>
            <h3 id="accessibility-details">Details</h3>
            <ul>
                <li>The controls are out of the tab order because Space on the active row does the same.</li>
                <li>A burst of changes, such as a drag across a range, is announced once.</li>
            </ul>
            <h3 id="accessibility-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keyboard</a></li>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionAccessibilityDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Produkte" selectionMode="multiple" [localeText]="{ selectAll: 'Alle Zeilen auswählen', selectedNone: 'Auswahl aufgehoben' }"> </p-data-grid-root>` };
}
