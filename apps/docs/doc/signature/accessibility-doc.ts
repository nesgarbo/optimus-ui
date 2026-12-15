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
                Signature draws on a <i>canvas</i> with <i>role="img"</i>. Its name is the <i>aria-label</i> prop, if not present the <i>padLabel</i> prop is used, <i>Signature pad</i> by default. <i>aria-description</i> tells whether the pad is
                empty or signed, from the <i>emptyLabel</i> and <i>signedLabel</i> props, and <i>aria-readonly</i> is set while the pad is read only. The canvas is a tab stop, and <i>tabindex</i> is <i>-1</i> when the pad is disabled.
            </p>
            <p>
                A signature is drawn with a mouse, a pen or a finger, and there is no way to draw it with the keyboard. When a typed signature is acceptable, offer an input and call the <i>draw</i> method with its text, as the Typed and Loaded
                section shows.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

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
                        <td>Moves focus to the pad. The pad is also focused when a stroke starts.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">ctrl + z</i>
                                <i>cmd + z</i>
                            </span>
                        </td>
                        <td>Takes the last stroke back. Right after a clear, it brings the cleared signature back.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">ctrl + shift + z</i>
                                <i class="mb-1">cmd + shift + z</i>
                                <i class="mb-1">ctrl + y</i>
                                <i>cmd + y</i>
                            </span>
                        </td>
                        <td>Puts back the stroke that was taken back.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">delete</i>
                                <i>backspace</i>
                            </span>
                        </td>
                        <td>Clears the pad.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-signature aria-label="Signature of the customer" emptyLabel="Not signed yet" signedLabel="Signed" />`
    };
}
