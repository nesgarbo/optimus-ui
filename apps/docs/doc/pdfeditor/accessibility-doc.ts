import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { Component } from '@angular/core';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <h3>Screen Reader</h3>
            <p>
                The editor is a focusable region in the tab order. Its toolbar is a <i>role="toolbar"</i> with an accessible name, the page counter is a polite live region, the thumbnail strip is a <i>nav</i> landmark whose current page is marked
                with <i>aria-current="page"</i>, and the toggle that shows or hides the thumbnails exposes <i>aria-pressed</i>. All the buttons, the zoom and font controls and the tool switch take their accessible names from the
                <i>messages</i> input, which is also how the texts are translated.
            </p>
            <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>
            <p>
                Each rendered page is a canvas with <i>role="img"</i> and the label <i>Page n of m</i>, and the annotations of the page are a <i>role="group"</i> over it. The text of the PDF itself is drawn on the canvas, so it is not exposed to
                assistive technology by the editor. The fields of a form are native inputs, selects, checkboxes and radio buttons named by the name of the field, with <i>aria-required</i> when the PDF marks it as required. Read only fields and a
                <i>readonly</i> editor disable them, and a <i>readonly</i> editor also hides the editing tools.
            </p>
            <p>Placing and drawing annotations needs a pointer. Once an annotation is selected, the keyboard can move, duplicate and remove it, and undo and redo any change.</p>
            <h3>Keyboard Support</h3>
            <p>
                Shortcuts apply while focus is in the editor, and are ignored while typing in a field or editing a text annotation. The toolbar and the thumbnails have keys of their own. Mod is <i>ctrl</i> on Windows and Linux and <i>cmd</i> on
                macOS.
            </p>
        </app-docsectiontext>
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
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">tab</i>
                                <i>shift + tab</i>
                            </span>
                        </td>
                        <td>Moves focus through the editor, the toolbar controls, the thumbnails and the fields of the form.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>space</i>
                            </span>
                        </td>
                        <td>Activates the focused toolbar button or thumbnail.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">page down</i>
                                <i class="mb-1">page up</i>
                                <i class="mb-1">home</i>
                                <i>end</i>
                            </span>
                        </td>
                        <td>Goes to the next page, the previous page, the first page or the last page.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">arrow keys</i>
                                <i>home</i>
                                <i>end</i>
                            </span>
                        </td>
                        <td>In the thumbnails, moves to the neighbouring, first or last page and focuses its thumbnail.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">arrow keys</i>
                                <i>shift + arrow keys</i>
                            </span>
                        </td>
                        <td>Moves the selected annotation by one point, or by ten points with shift.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">delete</i>
                                <i>backspace</i>
                            </span>
                        </td>
                        <td>Removes the selected annotation.</td>
                    </tr>
                    <tr>
                        <td><i>mod + d</i></td>
                        <td>Duplicates the selected annotation.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">mod + z</i>
                                <i class="mb-1">mod + shift + z</i>
                                <i>mod + y</i>
                            </span>
                        </td>
                        <td>Undoes and redoes the changes to the annotations and the pages.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>Clears the selection and goes back to the select tool. In a text annotation being edited, finishes the edit.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-pdfeditor [src]="pdf" [messages]="{ toolbar: 'Barra de herramientas del PDF' }" />`
    };
}
