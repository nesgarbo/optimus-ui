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
                The map canvas is a focusable element named <i>Map</i> by MapLibre GL. Each <i>p-map-marker</i> is a <i>button</i> that takes focus with <i>tabindex="0"</i>. Its <i>aria-label</i> comes from <i>label</i>, then from <i>popupText</i>,
                then from <i>defaultLabel</i> (<i>Marker</i> by default), so give every pin a <i>label</i> that names the place. The built-in controls (zoom in, zoom out, reset north, fullscreen, find my location) are buttons with an
                <i>aria-label</i>, and the close button of a popup is named <i>Close popup</i>.
            </p>
            <p>
                A map cannot be read by a screen reader the way a list can. Always show the same information in text next to the map, for example a list of the places the markers show. A <i>p-map-layer</i> reacts to pointer events only, so a feature
                that can be clicked must also be available through another control.
            </p>
            <app-code [code]="code" [hideToggleCode]="true"></app-code>
            <p>When the map cannot load, the host gets a <i>data-message</i> attribute with the message and <i>failedToLoad</i> emits it. Show that message in the page so that the failure is not silent.</p>
            <h3>Keyboard Support</h3>
            <p>The keys below work while the canvas has focus. With <i>[interactive]="false"</i> the canvas is removed from the tab order and these keys do nothing.</p>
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
                            <td>Moves focus to the map canvas, then to each marker, control and popup button.</td>
                        </tr>
                        <tr>
                            <td>
                                <span class="inline-flex flex-col">
                                    <i class="mb-1">left arrow</i>
                                    <i class="mb-1">right arrow</i>
                                    <i class="mb-1">up arrow</i>
                                    <i>down arrow</i>
                                </span>
                            </td>
                            <td>Pans the map by 100 pixels.</td>
                        </tr>
                        <tr>
                            <td>
                                <span class="inline-flex flex-col">
                                    <i class="mb-1">+</i>
                                    <i>=</i>
                                </span>
                            </td>
                            <td>Zooms in by one level. Hold <i>shift</i> to zoom by two levels.</td>
                        </tr>
                        <tr>
                            <td><i>-</i></td>
                            <td>Zooms out by one level. Hold <i>shift</i> to zoom by two levels.</td>
                        </tr>
                        <tr>
                            <td>
                                <span class="inline-flex flex-col"> <i class="mb-1">shift</i> + <i>left arrow</i> <i>shift</i> + <i>right arrow</i> </span>
                            </td>
                            <td>Rotates the map by 15 degrees, counter-clockwise or clockwise.</td>
                        </tr>
                        <tr>
                            <td>
                                <span class="inline-flex flex-col"> <i class="mb-1">shift</i> + <i>up arrow</i> <i>shift</i> + <i>down arrow</i> </span>
                            </td>
                            <td>Increases or decreases the pitch by 10 degrees.</td>
                        </tr>
                        <tr>
                            <td>
                                <span class="inline-flex flex-col">
                                    <i class="mb-1">enter</i>
                                    <i>space</i>
                                </span>
                            </td>
                            <td>On a marker, does what a click does: emits <i>pinClick</i> and toggles its popup. On a control or the popup close button, activates it.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    </div>`
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-map [center]="[2.35, 48.85]" [zoom]="4">
    <p-map-marker [lngLat]="[2.3522, 48.8566]" label="Paris" popupText="Paris" />
    <p-map-marker [lngLat]="[-3.7038, 40.4168]" label="Madrid" popupText="Madrid" />
</p-map>`
    };
}
