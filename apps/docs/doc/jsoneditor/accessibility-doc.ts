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
                The component has no single role of its own, so give it an accessible name with the <i>aria-label</i> property, <i>JSON</i> by default. The name is applied to the view switch, which is a <i>role="group"</i>, to the code and text
                editing area, and to the tree and form region (<i>role="region"</i>). The editing area also exposes <i>aria-readonly</i>, <i>aria-required</i>, <i>aria-disabled</i> and, while the document is not valid JSON, <i>aria-invalid</i>.
            </p>
            <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>
            <p>
                The view buttons announce the active view through <i>aria-pressed</i>. Icon only actions, such as format, undo or copy, take their accessible name and tooltip from the <i>labels</i> option. In the tree, the toggle of a branch exposes
                <i>aria-expanded</i>, and every key, value and row action has a name built from its label and the key of the row. The status bar is a <i>role="status"</i> live region that announces copy results and validation, and the error message
                is a button that moves the cursor to the problem.
            </p>
            <h3>Keyboard Support</h3>
            <p>Buttons, inputs and the tree are in the standard tab order. The code and text views do not capture <i>tab</i>, so the keyboard is never trapped inside the editing area.</p>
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
                        <td>Moves focus to the next or previous focusable element.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>space</i>
                            </span>
                        </td>
                        <td>Activates the focused button, such as a view, an action or the toggle of a branch.</td>
                    </tr>
                    <tr>
                        <td><i>enter</i></td>
                        <td>In a key or value input of the tree and form views, commits the edit.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>In a key or value input, discards the edit. Anywhere else, leaves full screen.</td>
                    </tr>
                    <tr>
                        <td><i>ctrl/cmd + z</i></td>
                        <td>Undoes the last change in the code and text views.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">ctrl/cmd + shift + z</i>
                                <i>ctrl + y</i>
                            </span>
                        </td>
                        <td>Redoes the last undone change in the code and text views.</td>
                    </tr>
                    <tr>
                        <td><i>ctrl/cmd + f</i></td>
                        <td>Opens the search panel in the code and text views.</td>
                    </tr>
                    <tr>
                        <td><i>ctrl/cmd + shift + f</i></td>
                        <td>Formats the document in the code and text views.</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <p class="mt-4">While the editor is in full screen, focus stays inside it until it leaves full screen.</p>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-jsoneditor [(ngModel)]="data" aria-label="Permission conditions" />`
    };
}
