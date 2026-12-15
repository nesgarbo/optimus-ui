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
                ImageViewer renders a native <i>dialog</i> element and opens it as a modal, so the rest of the page is inert while the viewer is open, focus stays inside it and returns to the previous element when it closes. The dialog is named with
                the <i>aria-label</i> property, <i>Image viewer</i> by default; set it to describe the gallery.
            </p>
            <p>
                The tools are inside an element with <i>role="toolbar"</i> named by <i>labels.toolbar</i>. Every button is icon only and gets its accessible name and tooltip from <i>labels</i>, so translating the labels translates the screen reader
                text too. Buttons that cannot act, such as zoom out at the minimum zoom or next on the last image, are disabled. The image uses the <i>alt</i> of its item, then its <i>caption</i>, and an empty text when neither is set.
            </p>
            <p>
                The position of the image is announced through a polite live region, a failure to load the image is announced with <i>role="alert"</i>, and the thumbnail list is named by <i>labels.thumbnails</i> with <i>aria-current="true"</i> on the
                shown image. The image transition is disabled under <i>prefers-reduced-motion: reduce</i>.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

        <h3>Keyboard Support</h3>
        <p>Shortcuts are handled while focus is anywhere inside the dialog and are ignored when <i>ctrl</i>, <i>meta</i> or <i>alt</i> is held.</p>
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
                        <td>Moves focus to the next or previous button inside the viewer.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>space</i>
                            </span>
                        </td>
                        <td>Activates the focused button.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>Closes the viewer.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">left arrow</i>
                                <i>right arrow</i>
                            </span>
                        </td>
                        <td>Shows the previous or next image.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">home</i>
                                <i>end</i>
                            </span>
                        </td>
                        <td>Shows the first or last image.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">+</i>
                                <i class="mb-1">-</i>
                                <i>0</i>
                            </span>
                        </td>
                        <td>Zooms in, zooms out or resets the view.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">r</i>
                                <i>shift + r</i>
                            </span>
                        </td>
                        <td>Rotates the image to the right or to the left.</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <h3>Pointer and Touch</h3>
        <div class="doc-tablewrapper">
            <table class="doc-table">
                <thead>
                    <tr>
                        <th>Input</th>
                        <th>Function</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Mouse wheel</td>
                        <td>Zooms around the pointer.</td>
                    </tr>
                    <tr>
                        <td>Drag</td>
                        <td>Moves a zoomed image.</td>
                    </tr>
                    <tr>
                        <td>Two fingers</td>
                        <td>Pinch to zoom on touch screens.</td>
                    </tr>
                    <tr>
                        <td>Double click</td>
                        <td>Zooms in at the pointer, or resets when already zoomed.</td>
                    </tr>
                    <tr>
                        <td>Click on the empty area</td>
                        <td>Closes the viewer when <i>closeOnBackdrop</i> is enabled.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-imageviewer [(visible)]="visible" [images]="images" aria-label="Product photos" />`
    };
}
