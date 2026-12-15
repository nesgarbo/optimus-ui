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
                Cropper renders its stage as an element with <i>role="group"</i>. The name is the <i>alt</i> prop, if not present the <i>Image to crop</i> text is used, which the <i>messages</i> prop can replace. The crop box, its handles and the
                image are drawn by Cropper.js and have no text alternative, so a screen reader user cannot judge the crop by them. Offer buttons that call <i>rotate</i>, <i>zoom</i>, <i>selectAll</i> and <i>reset</i>, as the Basic section does, and
                show the result next to the cropper with a meaningful <i>alt</i>.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

        <h3>Keyboard Support</h3>
        <p>
            While the <i>keyboard</i> prop is on, which it is by default, and the cropper is neither read only nor disabled, Cropper.js listens for these keys on the whole document, not only when the cropper has the focus. They are ignored while a
            text field has the focus, and a page with several croppers moves them all.
        </p>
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
                        <td><i>left arrow</i></td>
                        <td>Moves the crop box one pixel to the left.</td>
                    </tr>
                    <tr>
                        <td><i>right arrow</i></td>
                        <td>Moves the crop box one pixel to the right.</td>
                    </tr>
                    <tr>
                        <td><i>up arrow</i></td>
                        <td>Moves the crop box one pixel up.</td>
                    </tr>
                    <tr>
                        <td><i>down arrow</i></td>
                        <td>Moves the crop box one pixel down.</td>
                    </tr>
                    <tr>
                        <td><i>+</i></td>
                        <td>Zooms the crop box in by 10%.</td>
                    </tr>
                    <tr>
                        <td><i>-</i></td>
                        <td>Zooms the crop box out by 10%.</td>
                    </tr>
                    <tr>
                        <td><i>delete</i></td>
                        <td>Removes the crop box.</td>
                    </tr>
                    <tr>
                        <td><i>cmd + backspace</i></td>
                        <td>Removes the crop box.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-cropper #cropper src="/images/portrait.jpg" alt="Portrait to crop" />
<p-button label="Rotate" (onClick)="cropper.rotate(90)" />
<p-button label="Zoom in" (onClick)="cropper.zoom(0.1)" />`
    };
}
