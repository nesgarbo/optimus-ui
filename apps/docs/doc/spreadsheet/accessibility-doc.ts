import { AppCodeModule } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { Component } from '@angular/core';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCodeModule],
    template: ` <div>
        <app-docsectiontext label="Accessibility">
            <h3>Screen Reader</h3>
            <p>
                The sheet is a <i>grid</i> that takes one tab stop and is named by <i>aria-label</i>, or by the <i>grid</i> message (<i>Sheet</i>) when there is none. It reports <i>aria-rowcount</i>, <i>aria-colcount</i> and <i>aria-readonly</i>, and
                points to the active cell with <i>aria-activedescendant</i>, so focus stays on the grid while the arrow keys move between cells. Each cell is a <i>gridcell</i> with <i>aria-rowindex</i>, <i>aria-colindex</i> and <i>aria-selected</i>.
                Only the cells in view are in the page.
            </p>
            <p>
                The toolbar has the <i>toolbar</i> role and a label, its buttons carry an <i>aria-label</i>, and the toggle buttons (bold, italic, alignment, merge, filter) report <i>aria-pressed</i>. The formula bar is a text field named by the
                <i>formula</i> message, and the cell address is labelled too. A column filter opens in a <i>dialog</i>, each chart is a <i>figure</i>, an invalid entry is read out through a <i>role="alert"</i> message, and the sheets are tabs.
            </p>
            <p>Every label is a key of the <i>messages</i> input, so the sheet can be translated.</p>
            <app-code [code]="code" [hideToggleCode]="true"></app-code>
            <h3>Keyboard Support</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Function</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>tab</i></td>
                            <td>Moves focus to the grid. Inside the grid it moves the active cell one column to the right, and <i>shift + tab</i> moves it left.</td>
                        </tr>
                        <tr>
                            <td><i>arrow keys</i></td>
                            <td>Move the active cell. With <i>shift</i> they extend the selected range, and with <i>ctrl</i> or <i>cmd</i> they jump to the first or last row or column of the sheet.</td>
                        </tr>
                        <tr>
                            <td><i>page up</i>, <i>page down</i></td>
                            <td>Move the active cell one screen up or down.</td>
                        </tr>
                        <tr>
                            <td><i>home</i>, <i>end</i></td>
                            <td>Move to the first or last column of the row. With <i>ctrl</i> or <i>cmd</i> they also go to the first or last row.</td>
                        </tr>
                        <tr>
                            <td><i>enter</i>, <i>f2</i></td>
                            <td>Starts editing the active cell.</td>
                        </tr>
                        <tr>
                            <td>Any character</td>
                            <td>Starts editing the active cell with that character as the new content.</td>
                        </tr>
                        <tr>
                            <td><i>enter</i> while editing</td>
                            <td>Saves the cell and moves down. <i>shift + enter</i> moves up, and <i>ctrl + enter</i> or <i>cmd + enter</i> writes the content in every selected cell.</td>
                        </tr>
                        <tr>
                            <td><i>tab</i> while editing</td>
                            <td>Saves the cell and moves right, or left with <i>shift</i>.</td>
                        </tr>
                        <tr>
                            <td><i>escape</i></td>
                            <td>Cancels the edit, a fill drag or an open column filter.</td>
                        </tr>
                        <tr>
                            <td><i>f4</i> while editing a formula</td>
                            <td>Cycles the reference at the caret between relative and absolute.</td>
                        </tr>
                        <tr>
                            <td><i>delete</i>, <i>backspace</i></td>
                            <td>Clears the selected cells.</td>
                        </tr>
                        <tr>
                            <td><i>ctrl + a</i></td>
                            <td>Selects every cell.</td>
                        </tr>
                        <tr>
                            <td><i>ctrl + z</i>, <i>ctrl + y</i></td>
                            <td>Undoes and redoes. <i>ctrl + shift + z</i> redoes too.</td>
                        </tr>
                        <tr>
                            <td><i>ctrl + b</i>, <i>ctrl + i</i></td>
                            <td>Toggles bold and italic on the selection.</td>
                        </tr>
                        <tr>
                            <td><i>ctrl + d</i>, <i>ctrl + r</i></td>
                            <td>Fills the selection down from its first row, or right from its first column.</td>
                        </tr>
                        <tr>
                            <td><i>alt + =</i></td>
                            <td>Inserts a sum of the numbers above the active cell, or to its left when there are none above.</td>
                        </tr>
                        <tr>
                            <td><i>ctrl + c</i>, <i>ctrl + x</i>, <i>ctrl + v</i></td>
                            <td>Copy, cut and paste the selection as tab separated text.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>With <i>readonly</i> or a disabled control the keys that change cells do nothing and <i>aria-readonly</i> is set. <i>cmd</i> replaces <i>ctrl</i> on macOS.</p>
        </app-docsectiontext>
    </div>`
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-spreadsheet
    [(value)]="book"
    aria-label="Quarterly budget"
    [messages]="{ grid: 'Hoja', toolbar: 'Barra de herramientas', undo: 'Deshacer', redo: 'Rehacer' }"
/>`
    };
}
