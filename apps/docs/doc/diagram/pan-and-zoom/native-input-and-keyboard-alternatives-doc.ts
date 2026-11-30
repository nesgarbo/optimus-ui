import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pan-and-zoom-native-input-and-keyboard-alternatives-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input on the canvas</th>
                            <th>Source behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Wheel or trackpad scroll</td>
                            <td>Pans by the event deltas. Line/page deltas are normalized to CSS pixels.</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Command plus wheel</td>
                            <td>Zooms around the pointer.</td>
                        </tr>
                        <tr>
                            <td>Pan tool or middle-button drag</td>
                            <td>Pans the view.</td>
                        </tr>
                        <tr>
                            <td>Touch on empty canvas</td>
                            <td>A moved press becomes pan; two captured pointers provide anchored pinch zoom.</td>
                        </tr>
                        <tr>
                            <td>Mouse/pen in Select</td>
                            <td>Picks/selects entities; empty-space dragging can marquee.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Dragging a node remains an editing gesture when permitted; a pen is not automatically treated as a touch pan. Native controls inside nodes keep their input. With canvas focus, +/− zoom, Home fits all, End fits selection and
                PageUp/PageDown pan vertically. Tool buttons provide a pointer alternative.
            </p>
            <p>Navigation remains available in a read-only editor. Test touch, pen and assistive technology on the platforms your application supports.</p>
        </app-docsectiontext>
    `
})
export class PanAndZoomNativeInputAndKeyboardAlternativesDoc {}
