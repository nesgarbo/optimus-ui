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
                The writing area is exposed as an ARIA textbox, with <i>role="textbox"</i>, <i>aria-multiline="true"</i> and <i>aria-readonly</i> when the editor is read only. Name it with the <i>aria-label</i> property, <i>Editor</i> by default, or
                point a label at it so that the purpose of each editor on a page is announced.
            </p>
            <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>
            <p>
                While the slash menu is open, the textbox references it with <i>aria-controls</i> and <i>aria-activedescendant</i>, and the menu is a <i>listbox</i> of <i>option</i>s whose selected entry exposes <i>aria-selected</i>. Focus stays in
                the document, so typing keeps filtering the list. The menu of a block, which opens from its handle, is a <i>role="menu"</i> of <i>menuitem</i>s that takes focus while it is open and returns it to the document when it closes.
            </p>
            <p>
                The toolbar that opens over a selection is a <i>role="toolbar"</i> with an accessible name, and its formatting buttons announce their state with <i>aria-pressed</i>. The handles by a block are a <i>role="group"</i>: the add button and
                the handle that moves the block have accessible names, and the handle exposes <i>aria-haspopup="menu"</i> and <i>aria-expanded</i>. Every text of the interface can be replaced through <i>messages</i> to translate them.
            </p>
            <h3>Keyboard Support</h3>
            <p>Mod is <i>ctrl</i> on Windows and Linux and <i>cmd</i> on macOS.</p>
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
                        <td><i>/</i></td>
                        <td>At the start of a line, opens the slash menu to turn the line into another kind of block.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">up arrow</i>
                                <i>down arrow</i>
                            </span>
                        </td>
                        <td>Moves the highlight through the entries of the slash menu or of the menu of a block.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>tab</i>
                            </span>
                        </td>
                        <td>In the slash menu, inserts the highlighted block.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>space</i>
                            </span>
                        </td>
                        <td>On the handle of a block, opens its menu. In the menu of a block, runs the highlighted entry.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>Closes the slash menu or the menu of a block, and cancels the link field.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">alt + up arrow</i>
                                <i>alt + down arrow</i>
                            </span>
                        </td>
                        <td>Moves the block that holds the cursor, or the block of a focused handle, up or down.</td>
                    </tr>
                    <tr>
                        <td><i>enter</i></td>
                        <td>Splits the block. In the link field, applies the link.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">shift + enter</i>
                                <i>mod + enter</i>
                            </span>
                        </td>
                        <td>Inserts a line break, or leaves a code block.</td>
                    </tr>
                    <tr>
                        <td><i>backspace</i></td>
                        <td>At the start of a heading or a code block, makes it a paragraph. On an empty list item, lifts it out of the list.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">tab</i>
                                <i>shift + tab</i>
                            </span>
                        </td>
                        <td>Indents or outdents a list item.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">mod + b</i>
                                <i class="mb-1">mod + i</i>
                                <i class="mb-1">mod + u</i>
                                <i class="mb-1">mod + e</i>
                                <i>mod + shift + s</i>
                            </span>
                        </td>
                        <td>Toggles bold, italic, underline, code and strikethrough.</td>
                    </tr>
                    <tr>
                        <td><i>mod + k</i></td>
                        <td>Opens the link field for the selected text.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">mod + z</i>
                                <i class="mb-1">mod + shift + z</i>
                                <i>mod + y</i>
                            </span>
                        </td>
                        <td>Undoes and redoes changes.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">mod + alt + 0</i>
                                <i class="mb-1">mod + alt + 1, 2, 3</i>
                                <i class="mb-1">mod + shift + 7, 8, 9</i>
                                <i class="mb-1">mod + shift + b</i>
                                <i>mod + alt + c</i>
                            </span>
                        </td>
                        <td>Turns the block into a paragraph, a heading, a to-do, bulleted or numbered list, a quote or a code block.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-blockeditor [(value)]="value" aria-label="Release notes" />`
    };
}
