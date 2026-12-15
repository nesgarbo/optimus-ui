import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The viewer opens as a modal dialog. Focus stays inside it and returns to the previous element when it closes.</p>
        </app-docsectiontext>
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
                        <td><i>Escape</i></td>
                        <td>Closes the viewer.</td>
                    </tr>
                    <tr>
                        <td><i>ArrowLeft</i>, <i>ArrowRight</i></td>
                        <td>Shows the previous or next image.</td>
                    </tr>
                    <tr>
                        <td><i>Home</i>, <i>End</i></td>
                        <td>Shows the first or last image.</td>
                    </tr>
                    <tr>
                        <td><i>+</i>, <i>-</i>, <i>0</i></td>
                        <td>Zooms in, zooms out or resets the view.</td>
                    </tr>
                    <tr>
                        <td><i>R</i>, <i>Shift+R</i></td>
                        <td>Rotates the image to the right or to the left.</td>
                    </tr>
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
                </tbody>
            </table>
        </div>
    `
})
export class KeyboardDoc {}
